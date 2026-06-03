import {
  createAgoraRtcEngine,
  IRtcEngine,
  ChannelProfileType,
  ClientRoleType,
} from "react-native-agora";

let engine: IRtcEngine | null = null;

export function getAgoraEngine(): IRtcEngine {
  if (!engine) {
    engine = createAgoraRtcEngine();
    engine.initialize({
      appId: process.env.EXPO_PUBLIC_AGORA_APP_ID!,
      channelProfile: ChannelProfileType.ChannelProfileCommunication,
    });
  }
  return engine;
}

export async function joinVoiceChannel(channelName: string, uid: number) {
  const rtcEngine = getAgoraEngine();
  await rtcEngine.enableAudio();
  rtcEngine.joinChannel("", channelName, uid, {
    clientRoleType: ClientRoleType.ClientRoleBroadcaster,
  });
}

export async function leaveVoiceChannel() {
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
