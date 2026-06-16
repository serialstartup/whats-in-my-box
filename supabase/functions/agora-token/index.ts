import { RtcTokenBuilder, RtcRole } from "npm:agora-token@2.0.4";

const appId = Deno.env.get("AGORA_APP_ID")!;
const appCertificate = Deno.env.get("AGORA_APP_CERTIFICATE")!;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "authorization, content-type",
      },
    });
  }

  const { channelName, uid } = await req.json();

  if (!channelName || uid === undefined) {
    return new Response(JSON.stringify({ error: "channelName ve uid gerekli" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const expiresInSeconds = 3600;
  const currentTs = Math.floor(Date.now() / 1000);
  const privilegeExpiredTs = currentTs + expiresInSeconds;

  const token = RtcTokenBuilder.buildTokenWithUid(
    appId,
    appCertificate,
    channelName,
    uid,
    RtcRole.PUBLISHER,
    expiresInSeconds,
    privilegeExpiredTs
  );

  return new Response(JSON.stringify({ token }), {
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    },
  });
});
