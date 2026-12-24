// Mission IDs come from client reports. Never relay arbitrary user text to Slack.
const missions = new Set([
  "memory-trace", "memory-predict", "memory-review", "memory-swap",
  "types-trace", "types-predict", "types-review", "types-checkout",
  "math-trace", "math-predict", "math-probe", "math-bill",
  "compare-equal", "compare-order", "compare-edge", "compare-stock",
  "logic-both", "logic-either", "logic-probe", "logic-default", "logic-access"
]);

export async function notify(request, env, send) {
  const response = status => new Response(null, {status});
  if (request.method !== "POST") return response(405);
  const secret = env("SOS_WEBHOOK_SECRET");
  if (!secret || secret.length < 32 || request.headers.get("x-sos-secret") !== secret) return response(401);
  const event = await request.json().catch(() => null);
  if (event?.schema !== "public" || event.table !== "qa_sos_alerts" || event.type !== "INSERT") return response(400);
  const {mission, kind, callsign} = event.record ?? {};
  if (!missions.has(mission) || !["personal", "team"].includes(kind)) return response(204);

  const webhook = env("SLACK_WEBHOOK_URL");
  const site = env("SOS_SITE_URL");
  if (!/^https:\/\/hooks\.slack\.com\/services\/[\w/-]+$/.test(webhook) ||
      !/^https:\/\/[\w.-]+(?:\/[\w./-]*)?$/.test(site)) return response(500);
  const link = `${site}#mission=${encodeURIComponent(mission)}`;
  const pilot = typeof callsign==="string" && /^[\p{L}\p{N} ._-]{1,40}$/u.test(callsign) && callsign.trim() ?
    callsign.trim() : "Pilot";
  try {
    const result = await send(webhook, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(5000),
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({
        text: `SOS · ${kind} · ${pilot} · <${link}|${mission}>`,
        unfurl_links: false, unfurl_media: false
      })
    });
    return response(result.ok ? 204 : 502);
  } catch {
    return response(502);
  }
}
