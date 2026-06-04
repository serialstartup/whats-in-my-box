// react-native-agora requires a native development build — not available in Expo Go.
// All functions degrade gracefully when the native module is absent.

type AgoraEngine = {
  initialize: (config: object) => void;
  enableAudio: () => Promise<void>;
  joinChannel: (token: string, channelName: string, uid: number, options: object) => void;
  leaveChannel: () => void;
  release: () => void;
};

let engine: AgoraEngine | null = null;

function loadAgora() {
  // react-native-agora calls console.error internally when the native module
  // is not linked; suppress it since we handle this case gracefully below.
  const prev = console.error;
  console.error = () => {};
  try {
    return require("react-native-agora");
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

export async function joinVoiceChannel(channelName: string, uid: number) {
  const agora = loadAgora();
  const rtcEngine = getAgoraEngine();
  if (!rtcEngine || !agora) throw new Error("Agora native modülü yüklü değil");
  await rtcEngine.enableAudio();
  rtcEngine.joinChannel("", channelName, uid, {
    clientRoleType: agora.ClientRoleType.ClientRoleBroadcaster,
  });
}

export function leaveVoiceChannel() {
  if (engine) {
    engine.leaveChannel();
  }
}

export function destroyAgoraEngine() {
  if (engine) {
    engine.release();
    engine = null;
  }
}
