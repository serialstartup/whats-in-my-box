// react-native-agora requires a native development build — not available in Expo Go.
// All functions degrade gracefully when the native module is absent.

type AgoraEngine = {
  initialize: (config: object) => void;
  enableAudio: () => Promise<void>;
  enableVideo: () => Promise<void>;
  startPreview: () => void;
  muteLocalAudioStream: (muted: boolean) => void;
  muteLocalVideoStream: (muted: boolean) => void;
  joinChannel: (token: string, channelName: string, uid: number, options: object) => void;
  leaveChannel: () => void;
  release: () => void;
};

let engine: AgoraEngine | null = null;
let agoraModule: any = null;

function loadAgora() {
  if (agoraModule) return agoraModule;
  const prev = console.error;
  console.error = () => {};
  try {
    agoraModule = require('react-native-agora');
    return agoraModule;
  } catch {
    return null;
  } finally {
    console.error = prev;
  }
}

function getAgoraEngine(): AgoraEngine | null {
  if (engine) return engine;
  const agora = loadAgora();
  if (!agora) return null;
  try {
    const instance = agora.createAgoraRtcEngine();
    instance.initialize({
      appId: process.env.EXPO_PUBLIC_AGORA_APP_ID,
      channelProfile: agora.ChannelProfileType.ChannelProfileCommunication,
    });
    engine = instance;
    return engine;
  } catch {
    return null;
  }
}

export function isAgoraAvailable(): boolean {
  return loadAgora() !== null;
}

/** Audio + video channel — use in game screen (EAS build only) */
export async function joinVideoChannel(channelName: string, uid: number): Promise<boolean> {
  const agora = loadAgora();
  const rtcEngine = getAgoraEngine();
  if (!rtcEngine || !agora) return false;
  await rtcEngine.enableAudio();
  await rtcEngine.enableVideo();
  rtcEngine.startPreview();
  rtcEngine.joinChannel('', channelName, uid, {
    clientRoleType: agora.ClientRoleType.ClientRoleBroadcaster,
  });
  return true;
}

/** Audio-only channel — used by lobby */
export async function joinVoiceChannel(channelName: string, uid: number) {
  const agora = loadAgora();
  const rtcEngine = getAgoraEngine();
  if (!rtcEngine || !agora) throw new Error('Agora native modülü yüklü değil');
  await rtcEngine.enableAudio();
  rtcEngine.joinChannel('', channelName, uid, {
    clientRoleType: agora.ClientRoleType.ClientRoleBroadcaster,
  });
}

export function muteLocalAudio(muted: boolean) {
  engine?.muteLocalAudioStream(muted);
}

export function muteLocalVideo(muted: boolean) {
  engine?.muteLocalVideoStream(muted);
}

export function leaveVoiceChannel() {
  engine?.leaveChannel();
}

export function destroyAgoraEngine() {
  if (engine) {
    engine.release();
    engine = null;
  }
}
