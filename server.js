// 꿈빛파티시엘 베이킹 챗봇 - 중계 서버 (Node 18+, 외부 패키지 없음)
// API 키는 서버 환경변수에만 둔다. 브라우저/파일에는 절대 넣지 않는다.
const http = require("http"), fs = require("fs"), path = require("path");
const KEY = process.env.ANTHROPIC_API_KEY;
if (!KEY) { console.error("ANTHROPIC_API_KEY 환경변수를 설정하세요."); process.exit(1); }
const PORT = process.env.PORT || 3000;
const MODEL = "claude-sonnet-5-5";
const PER_MIN = +process.env.PER_MIN || 8;       // IP당 분당 요청 수
const DAILY_CAP = +process.env.DAILY_CAP || 1500; // 하루 전체 요청 상한(비용 보호)
const MAX_INPUT = 20000, MAX_IMG = 2_500_000;
const hits = new Map(); let day = new Date().toDateString(), total = 0;

function limited(ip) {
  const d = new Date().toDateString(); if (d !== day) { day = d; total = 0; }
  if (total >= DAILY_CAP) return true;
  const now = Date.now(), arr = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (arr.length >= PER_MIN) return true;
  arr.push(now); hits.set(ip, arr); total++; return false;
}
const send = (res, code, obj) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };

http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/api/chat") {
    const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
    if (limited(ip)) return send(res, 429, { error: "rate_limited" });
    let raw = ""; req.on("data", c => { raw += c; if (raw.length > MAX_IMG + MAX_INPUT + 1000) req.destroy(); });
    req.on("end", async () => {
      try {
        const { input, image } = JSON.parse(raw);
        if (typeof input !== "string" || !input || input.length > MAX_INPUT) return send(res, 400, { error: "bad_input" });
        const content = [];
        if (image) { if (typeof image !== "string" || image.length > MAX_IMG) return send(res, 400, { error: "bad_image" });
          content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } }); }
        content.push({ type: "text", text: input });
        const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST",
          headers: { "content-type": "application/json", "x-api-key": KEY, "anthropic-version": "2023-06-01" },
          body: JSON.stringify({ model: MODEL, max_tokens: 1500, messages: [{ role: "user", content }] }) });
        const d = await r.json();
        if (!r.ok) return send(res, 502, { error: "upstream_" + r.status });
        send(res, 200, { text: (d.content || []).filter(x => x.type === "text").map(x => x.text).join("\n") });
      } catch (e) { send(res, 500, { error: "server_error" }); }
    });
    return;
  }
  const f = path.join(__dirname, "index.html");
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(b); });
}).listen(PORT, () => console.log("http://localhost:" + PORT));
