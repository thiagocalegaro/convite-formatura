function isMapsUrl(value: unknown) {
  if (typeof value !== 'string' || value.length > 4096) return false
  try {
    const u = new URL(value)
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return false
    return u.hostname === 'maps.app.goo.gl' && u.pathname.length > 1 ||
      u.hostname === 'goo.gl' && u.pathname.startsWith('/maps/') ||
      /^maps\.google\.com(\.br)?$/.test(u.hostname) ||
      /^(www\.)?google\.com(\.br)?$/.test(u.hostname) && /^\/maps(\/|$)/.test(u.pathname)
  } catch { return false }
}

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers });
}

const months = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
const weekdays = ["domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado"];
function date(s: string) {
  if (!s) return null;
  const d = new Date(s + "T00:00:00Z");
  if (!/^20\d\d-\d\d-\d\d$/.test(s) || d.toISOString().slice(0,10) !== s) throw Error();
  return d;
}
function clean(s: unknown) {
  if (typeof s !== "string" || /[\p{Cc}\p{Cs}]/u.test(s) || s.length > 100) throw Error();
  return s.trim();
}
function parse(action: string, input: Record<string,unknown>) {
  if (action === "list" || action === "logout") return {};
  if (action === "event") {
    const when = date(clean(input.date));
    const deadline = date(clean(input.deadline));
    if (when && deadline && deadline > when) throw Error();
    const time = clean(input.time);
    const mapsUrl = input.mapsUrl ?? "";
    const embedUrl = input.embedUrl ?? "";
    if (typeof embedUrl !== "string" || embedUrl.length > 6000 ||
        (embedUrl && !embedUrl.startsWith("https://www.google.com/maps/embed?pb=!"))) throw Error();
    if (mapsUrl !== "" && !isMapsUrl(mapsUrl)) throw Error();
    if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw Error();
    return {
      deadline: deadline?.toISOString().slice(0,10) ?? null,
      details: {
        ...(mapsUrl ? { mapsUrl } : {}),
        ...(embedUrl ? { embedUrl } : {}),
        name: clean(input.name) || "Convite", course: "Sistemas para Internet",
        day: when ? String(when.getUTCDate()) : "-",
        month: when ? months[when.getUTCMonth()] : "-",
        year: when ? String(when.getUTCFullYear()) : "-",
        weekday: when ? weekdays[when.getUTCDay()] : "-",
        time: time || "-", place: clean(input.place) || "-", city: clean(input.city) || "-",
        deadline: deadline ? `${deadline.getUTCDate()} de ${months[deadline.getUTCMonth()]} de ${deadline.getUTCFullYear()}` : "-"
      }
    };
  }
  if (!["add","rename","link","revoke"].includes(action)) throw Error();
  const id = action === "add" ? undefined : clean(input.id);
  if (id !== undefined && !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)) throw Error();
  const reply = action === "rename" && input.reply !== undefined ? clean(input.reply) : undefined;
  if (reply !== undefined && !["pending","solo","pair","no"].includes(reply)) throw Error();
  const companionCount = reply === "pair" ? (input.companionCount === undefined ? 1 : input.companionCount) : undefined;
  if (reply === "pair" && (typeof companionCount !== "number" || !Number.isInteger(companionCount) ||
      companionCount < 1 || companionCount > 2147483647)) throw Error();
  return { id, companionCount, name: ["add","rename"].includes(action) ? clean(input.name) : undefined, reply };
}

async function readBody(request: Request) {
  const limit = 16384;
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


function serverHeaders(): Record<string, string> {
  const key = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}")?.default;
  if (typeof key === "string" && key) {
    return { apikey: key, "Content-Type": "application/json" };
  }
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!legacy) throw new Error("Missing server credentials");
  return { apikey: legacy, Authorization: `Bearer ${legacy}`, "Content-Type": "application/json" };
}


Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null,{headers,status:204});
  if (req.method !== "POST") return reply({error:"method"},405);
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return reply({error:"invalid"},415);
  const body = await readBody(req).catch(() => null);
  const credential = body?.session ?? body?.key;
  if (typeof credential !== "string" || !/^[0-9a-f]{64}$/.test(credential)) return reply({error:"unauthorized"},401);
  let input;
  try { input = parse(body.action, body.input); }
  catch { return reply({error:"invalid"},400); }
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body.key));
  const digest = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,"0")).join("");
  try {
    const res = await fetch(Deno.env.get("SUPABASE_URL") + "/rest/v1/rpc/admin_request", {
      method:"POST", headers:serverHeaders(), signal:AbortSignal.timeout(10000), redirect:"error",
      body:JSON.stringify({p_digest:body.session ? null : digest,p_session:body.session ?? null,
        p_action:body.action,p_input:input,p_active:body.active === true})
    });
    if (!res.ok) throw Error();
    const data = await res.json();
    if (data.error === "unauthorized") return reply(data,401);
    if (data.error) return reply(data,400);
    return reply(data);
  } catch { return reply({error:"unavailable"},503); }
});
