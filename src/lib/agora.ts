// react-native-agora requires a native development build — not available in Expo Go.
// All functions degrade gracefully when the native module is absent.

import { Platform, PermissionsAndroid } from 'react-native';
import { supabase } from './supabase';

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
  setDefaultAudioRouteToSpeakerphone: (defaultToSpeaker: boolean) => void;
  registerEventHandler: (handler: object) => void;
  unregisterEventHandler: (handler: object) => void;
};

let engine: AgoraEngine | null = null;
let agoraModule: any = null;
let videoRemoteJoinedCallback: ((uid: number) => void) | null = null;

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
    const appId = process.env.EXPO_PUBLIC_AGORA_APP_ID;
    console.log('[Agora] App ID:', appId ? appId.slice(0, 8) + '...' : 'YOK');
    if (!appId) {
      console.warn('[Agora] EXPO_PUBLIC_AGORA_APP_ID tanımlı değil');
      return null;
    }
    const instance = agora.createAgoraRtcEngine();
    instance.initialize({
      appId,
      channelProfile: agora.ChannelProfileType.ChannelProfileCommunication,
    });
    engine = instance;
    return engine;
  } catch (e) {
    console.warn('[Agora] Engine başlatılamadı:', e);
    return null;
  }
}

async function requestMicPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      {
        title: 'Mikrofon İzni',
        message: 'Sesli iletişim için mikrofon erişimi gereklidir.',
        buttonPositive: 'İzin Ver',
      }
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  } catch (e) {
    console.warn('[Agora] Mikrofon izni isteği başarısız:', e);
    return false;
  }
}

async function requestCameraPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CAMERA,
      {
        title: 'Kamera İzni',
        message: 'Görüntülü görüşme için kamera erişimi gereklidir.',
        buttonPositive: 'İzin Ver',
      }
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  } catch (e) {
    console.warn('[Agora] Kamera izni isteği başarısız:', e);
    return false;
  }
}

export function isAgoraAvailable(): boolean {
  return loadAgora() !== null;
}

/** Audio + video channel — use in game screen (EAS build only) */
export async function joinVideoChannel(
  channelName: string,
  uid: number,
  onRemoteJoined?: (remoteUid: number) => void
): Promise<boolean> {
  const hasMic = await requestMicPermission();
  if (!hasMic) return false;
  const hasCam = await requestCameraPermission();
  if (!hasCam) return false;

  const agora = loadAgora();
  const rtcEngine = getAgoraEngine();
  if (!rtcEngine || !agora) return false;

  videoRemoteJoinedCallback = onRemoteJoined ?? null;

  const token = await fetchAgoraToken(channelName, uid);
  console.log('[Agora] Video token alındı');

  rtcEngine.registerEventHandler(videoEventHandler);
  await rtcEngine.enableAudio();
  await rtcEngine.enableVideo();
  rtcEngine.setDefaultAudioRouteToSpeakerphone(true);
  rtcEngine.startPreview();
  rtcEngine.joinChannel(token, channelName, uid, {
    clientRoleType: agora.ClientRoleType.ClientRoleBroadcaster,
    publishMicrophoneTrack: true,
    publishCameraTrack: true,
    autoSubscribeAudio: true,
    autoSubscribeVideo: true,
  });
  return true;
}

const videoEventHandler = {
  onJoinChannelSuccess: (connection: any) => {
    console.log('[Agora] Video kanala katıldı — channel:', connection?.channelId, 'uid:', connection?.localUid);
  },
  onError: (err: number, msg: string) => {
    console.warn('[Agora] Video hata:', err, msg);
  },
  onUserJoined: (_: any, remoteUid: number) => {
    console.log('[Agora] Uzak kullanıcı video kanalına katıldı:', remoteUid);
    videoRemoteJoinedCallback?.(remoteUid);
  },
  onUserOffline: (_: any, remoteUid: number) => {
    console.log('[Agora] Uzak kullanıcı video kanalından ayrıldı:', remoteUid);
  },
};

const voiceEventHandler = {
  onJoinChannelSuccess: (connection: any) => {
    console.log('[Agora] Kanala katıldı — channel:', connection?.channelId, 'uid:', connection?.localUid);
  },
  onError: (err: number, msg: string) => {
    console.warn('[Agora] Hata kodu:', err, msg);
  },
  onUserJoined: (_: any, remoteUid: number) => {
    console.log('[Agora] Uzak kullanıcı katıldı:', remoteUid);
  },
  onUserOffline: (_: any, remoteUid: number) => {
    console.log('[Agora] Uzak kullanıcı ayrıldı:', remoteUid);
  },
};

async function fetchAgoraToken(channelName: string, uid: number): Promise<string> {
  const { data, error } = await supabase.functions.invoke('agora-token', {
    body: { channelName, uid },
  });
  if (error) throw new Error(`Token alınamadı: ${error.message}`);
  return data.token as string;
}

/** Audio-only channel — used by lobby */
export async function joinVoiceChannel(channelName: string, uid: number) {
  const hasPermission = await requestMicPermission();
  if (!hasPermission) throw new Error('Mikrofon izni reddedildi');

  const agora = loadAgora();
  const rtcEngine = getAgoraEngine();
  if (!rtcEngine || !agora) throw new Error('Agora native modülü yüklü değil');

  const token = await fetchAgoraToken(channelName, uid);
  console.log('[Agora] Token alındı');

  rtcEngine.registerEventHandler(voiceEventHandler);
  await rtcEngine.enableAudio();
  rtcEngine.setDefaultAudioRouteToSpeakerphone(true);
  rtcEngine.joinChannel(token, channelName, uid, {
    clientRoleType: agora.ClientRoleType.ClientRoleBroadcaster,
    publishMicrophoneTrack: true,
    autoSubscribeAudio: true,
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
    engine.unregisterEventHandler(voiceEventHandler);
    engine.unregisterEventHandler(videoEventHandler);
    engine.release();
    engine = null;
    videoRemoteJoinedCallback = null;
  }
}
