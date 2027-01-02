const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers });
}

// Enforce the limit even when a client omits Content-Length.
async function readBody(request: Request) {
  const limit = 2048;
  if (!request.body || Number(request.headers.get("content-length")) > limit) return null;
  const bytes = new Uint8Array(limit);
  let used = 0;
  for await (const chunk of request.body) {
    if (used + chunk.length > limit) return null;
    bytes.set(chunk, used);
    used += chunk.length;
  }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, used)));
}

function parameters(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const { token, attending, withPartner, companionCount } = input as Record<string, unknown>;
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return null;
  if (Object.keys(input).some((k) => !["token", "attending", "withPartner", "companionCount"].includes(k))) return null;

  if (attending === undefined && withPartner === undefined && companionCount === undefined) return { p_token: token };
  if (typeof attending !== "boolean" || typeof withPartner !== "boolean") return null;
  const count = companionCount === undefined ? Number(withPartner) : companionCount;
  if (typeof count !== "number" || !Number.isInteger(count) || count < 0 || count > 2147483647 ||
      withPartner !== (count > 0) || (!attending && withPartner)) return null;
  return { p_token: token, p_attending: attending, p_companion_count: count };
}

function serverHeaders(): Record<string, string> {
  const key = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}")?.default;
  if (typeof key === "string" && key) {
    return { apikey: key, "Content-Type": "application/json" };
  }
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!legacy) throw new Error("Missing server credentials");
  return { apikey: legacy, Authorization: `Bearer ${legacy}`, "Content-Type": "application/json" };
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return reply({ error: "method" }, 405);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return reply({ error: "invalid" }, 415);
  }

  const input = await readBody(request).catch(() => null);

  try {
    const base = Deno.env.get("SUPABASE_URL");
    if (input?.preview === true && Object.keys(input).length === 1) {
      const res = await fetch(`${base}/rest/v1/graduation_event?id=eq.1&select=details`, {
        headers: serverHeaders(),
        signal: AbortSignal.timeout(8000),
        redirect: "error",
      });
      if (!res.ok) return reply({ error: "unavailable" }, 503);
      const details = (await res.json())[0]?.details;
      if (!details) return reply({ error: "unavailable" }, 503);
      const { name, course, day, month, year, weekday, time, place, city, deadline, mapsUrl, embedUrl } = details;
      return reply({ event: { name, course, day, month, year, weekday, time, place, city, deadline, mapsUrl, embedUrl } });
    }
    const args = parameters(input);
    if (!args) return reply({ error: "invalid" }, 400);
    const response = await fetch(`${base}/rest/v1/rpc/invitation_rsvp_gift`, {
      method: "POST",
      headers: serverHeaders(),
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    if (!response.ok) return reply({ error: "unavailable" }, 503);
    const result = await response.json();
    if (result === null) return reply({ error: "not_found" }, 404);
    if (result.error === "closed") return reply({ error: "closed" }, 409);
    if (result.error === "invalid") return reply({ error: "invalid" }, 400);
    const { guestName, attending, withPartner, companionCount, closed, theme, event } = result;
    if (typeof guestName !== "string" || typeof withPartner !== "boolean" || !event) return reply({ error: "unavailable" }, 503);
    const pix = attending === true ? result.pix : undefined;
    return reply({ guestName, attending, withPartner, companionCount, closed, theme, event, pix });
  } catch {
    return reply({ error: "unavailable" }, 503);
  }
});
