// Takes the reports testers send from the page, and shows them to the developer at /reports.
// Cloudflare serves the page itself. This only runs for addresses that aren't one of the page's files.
//
// It needs: REPORTS (a KV namespace), SENDING and READING (rate limits), REPORTS_PASSWORD (a secret).

const BIGGEST = 8 * 1024 * 1024;           // bytes, for the whole report
const FIELDS = { message: 50000, build: 100, device: 200, where: 300, name: 100 };       // longest each can be
const SHORTEST_PASSWORD = 12;
const PER_PAGE = 50;

const PRIVATE = {
  "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; media-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};

const say = (status, words, more = {}) => new Response(words, { status, headers: { ...PRIVATE, "Content-Type": "text/plain; charset=utf-8", ...more } });
const visitor = request => request.headers.get("CF-Connecting-IP") || "unknown";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === "http:" && url.hostname !== "localhost") { url.protocol = "https:"; return Response.redirect(url.href, 308); }
    if (url.pathname === "/report") return request.method === "POST" ? take(request, env, url) : say(405, "Reports are sent from the page.", { Allow: "POST" });
    if (url.pathname === "/reports" || url.pathname.startsWith("/reports/")) return request.method === "GET" ? show(request, env, url) : say(405, "This page can only be read.", { Allow: "GET" });
    return say(404, "There's nothing at this address.");
  },
};

// ---- a tester sends a report ------------------------------------------------

async function take(request, env, url) {
  const from = request.headers.get("Origin");
  if (from && from !== url.origin) return say(403, "Reports are sent from the page.");
  if (!(await env.SENDING.limit({ key: visitor(request) })).success) return say(429, "Too many reports at once. Wait a minute.");
  const size = Number(request.headers.get("Content-Length"));
  if (!size) return say(411, "The report has no length.");
  if (size > BIGGEST) return say(413, "The report is too big.");

  let form;
  try { form = await request.formData(); } catch { return say(400, "The report couldn't be read."); }
  if (form.get("website")) return say(200, "ok");          // people can't see this box, only spam programs fill it in

  const report = { when: Date.now() };
  for (const [field, longest] of Object.entries(FIELDS)) {
    const words = form.get(field);
    report[field] = typeof words === "string" ? words.trim().slice(0, longest) : "";
  }
  const voice = form.get("voice"), spoken = voice && typeof voice === "object" && voice.size > 0;
  if (!spoken && !report.message) return say(400, "The report is empty.");

  // KV lists names in order, so counting down puts the newest first
  const id = (1e13 - report.when) + "-" + crypto.randomUUID().slice(0, 8);
  try {
    if (spoken) {
      report.voice = { name: String(voice.name).slice(0, 200), type: voice.type.split(";")[0].toLowerCase(), size: voice.size };
      await env.REPORTS.put("voice/" + id, await voice.arrayBuffer());
    }
    await env.REPORTS.put("report/" + id, JSON.stringify(report));
  } catch (e) {
    console.error("A report couldn't be kept:", e.message);
    return say(503, "The report couldn't be kept. Try again later.");
  }
  return say(200, "ok");
}

// ---- the developer reads them -----------------------------------------------

async function show(request, env, url) {
  const password = env.REPORTS_PASSWORD || "";
  if (password.length < SHORTEST_PASSWORD) return say(503, `This page is closed until it has a password. In Cloudflare, give this Worker a secret called REPORTS_PASSWORD, ${SHORTEST_PASSWORD} letters or longer.`);
  if (!(await env.READING.limit({ key: visitor(request) })).success) return say(429, "Too many tries. Wait a minute.");
  if (!(await same(given(request), password))) return say(401, "The password is needed to read the reports.", { "WWW-Authenticate": 'Basic realm="Casefiles Dullsville reports", charset="UTF-8"' });

  const voice = url.pathname.match(/^\/reports\/voice\/(\d{13}-[0-9a-f]{8})$/);
  if (voice) return play(request, env, voice[1]);
  if (url.pathname !== "/reports") return say(404, "There's nothing at this address.");

  const list = await env.REPORTS.list({ prefix: "report/", limit: PER_PAGE, cursor: url.searchParams.get("after") || undefined });
  const names = list.keys.map(k => k.name);
  const kept = names.length ? await env.REPORTS.get(names, "json") : new Map();
  const zone = (request.cf && request.cf.timezone) || "UTC";
  const sheets = names.filter(n => kept.get(n)).map(n => sheet(n.slice("report/".length), kept.get(n), zone));
  const older = list.list_complete ? "" : `<p><a href="/reports?after=${encodeURIComponent(list.cursor)}">Older reports</a></p>`;
  return new Response(PAGE(sheets.join("") || "<p>No reports yet. A new one can take a minute to show up here.</p>", older), { headers: { ...PRIVATE, "Content-Type": "text/html; charset=utf-8" } });
}

// The password the browser sends. Any user name will do.
function given(request) {
  const [kind, code] = (request.headers.get("Authorization") || "").split(" ");
  if (kind.toLowerCase() !== "basic" || !code) return "";
  try {
    const words = new TextDecoder().decode(Uint8Array.from(atob(code), c => c.charCodeAt(0)));
    return words.slice(words.indexOf(":") + 1);
  } catch { return ""; }
}

// Takes just as long whether the first letter is wrong or the last.
async function same(a, b) {
  const [x, y] = (await Promise.all([a, b].map(t => crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))))).map(d => new Uint8Array(d));
  let off = 0;
  for (let i = 0; i < x.length; i++) off |= x[i] ^ y[i];
  return off === 0;
}

async function play(request, env, id) {
  const [report, sound] = await Promise.all([env.REPORTS.get("report/" + id, "json"), env.REPORTS.get("voice/" + id, "arrayBuffer")]);
  if (!report || !report.voice || !sound) return say(404, "That recording isn't here.");
  const headers = { ...PRIVATE, "Accept-Ranges": "bytes", "Content-Type": /^(audio|video)\/[\w.+-]+$/.test(report.voice.type) ? report.voice.type : "application/octet-stream" };
  const part = (request.headers.get("Range") || "").match(/^bytes=(\d+)-(\d*)$/);          // Safari asks for a piece at a time
  if (!part) return new Response(sound, { headers });
  const start = Number(part[1]), end = Math.min(part[2] ? Number(part[2]) : Infinity, sound.byteLength - 1);
  if (start > end) return say(416, "That part isn't there.", { "Content-Range": `bytes */${sound.byteLength}` });
  return new Response(sound.slice(start, end + 1), { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${sound.byteLength}` } });
}

// What testers type is only ever text, never HTML.
const text = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

function sheet(id, r, zone) {
  const about = [["Build", r.build], ["Phone or PC", r.device], ["Where", r.where], ["Name", r.name]].filter(([, words]) => words);
  const when = new Date(r.when).toLocaleString("en-GB", { timeZone: zone, dateStyle: "medium", timeStyle: "short" });
  const end = ((r.voice && r.voice.name.match(/\.(\w{1,5})$/)) || ["", "webm"])[1];
  return `<article><h2>${text(when)}</h2>`
    + (r.voice ? `<audio controls preload="none" src="/reports/voice/${id}"></audio><p><a href="/reports/voice/${id}" download="report-${id}.${end}">Save the recording</a></p>` : "")
    + (r.message ? `<p class="said">${text(r.message)}</p>` : "")
    + `<dl>${about.map(([what, words]) => `<div><dt>${what}</dt><dd>${text(words)}</dd></div>`).join("")}</dl></article>`;
}

const PAGE = (sheets, older) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reports from testers</title>
<style>
body{margin:0;padding:24px 16px 48px;background:#17121a;color:#212123;font:16px/1.5 "Courier New",monospace}
main{max-width:720px;margin:auto}h1{color:#edeae0;font-size:24px}main>p,main>p a{color:#edeae0}
article{background:#edeae0;padding:16px 20px;margin:0 0 16px}h2{margin:0 0 12px;font-size:16px}
audio{width:100%}.said{white-space:pre-wrap;overflow-wrap:anywhere}a{color:#8f3f41}
dl{margin:12px 0 0;border-top:1px solid #c08f8c;padding-top:12px}dl div{display:flex;gap:12px}dt{flex:0 0 7.5em;color:#55535b}dd{margin:0;overflow-wrap:anywhere;min-width:0}
</style></head><body><main><h1>Reports from testers</h1>${sheets}${older}</main></body></html>`;
