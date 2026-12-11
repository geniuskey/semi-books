#!/usr/bin/env node
/* Copyright (c) 2026 geniuskey and SensorBook contributors. MIT.
 * 그림 점검(Playwright, 로컬 전용 — npm test에 넣지 않는다):
 * 1280px 화면에서 각 장의 인라인 SVG 그림을 열어
 *   - small : 화면에 그려지는 글자 크기가 9.5px보다 작은 글자
 *   - overlap: 서로 겹치는 글자 쌍(작은 쪽 넓이의 25 % 이상)
 *   - clip  : 그림(viewBox) 밖으로 나간 글자
 *   - black : 채움이 검정으로 계산된 도형(<use> 복제본에 CSS가 안 먹는 등)
 * 을 보고한다. 사용: node sensor/tools/figure-audit.cjs [장 slug ...] [--json]
 */
"use strict";
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, "../..");
let pw;
for (const p of [process.env.PW_PATH, "playwright", path.join(ROOT, "../book/node_modules/playwright")].filter(Boolean)) { try { pw = require(p); break; } catch (e) {} }
if (!pw) { console.error("playwright not found"); process.exit(2); }
const args = process.argv.slice(2), json = args.includes("--json");
const slugs = args.filter((a) => !a.startsWith("--"));
const chapters = slugs.length ? slugs : fs.readdirSync(path.join(__dirname, "../chapters")).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/sensor/chapters/`;
  const browser = await pw.chromium.launch();
  const all = {};
  let total = 0;
  for (const ch of chapters) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(base + ch + ".html", { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    const issues = await page.evaluate(() => {
      const out = [];
      const figs = [...document.querySelectorAll("main figure")];
      figs.forEach((fig, fi) => {
        const cap = fig.querySelector("figcaption b");
        const name = (cap ? cap.textContent.trim() : "figure " + (fi + 1)).slice(0, 40);
        fig.querySelectorAll("svg").forEach((svg) => {
          if (svg.closest(".fig-zoom")) return;
          const sb = svg.getBoundingClientRect();
          if (sb.width < 30) return;
          const texts = [...svg.querySelectorAll("text")].filter((t) => t.textContent.trim() && getComputedStyle(t).display !== "none" && getComputedStyle(t).visibility !== "hidden" && t.getAttribute("opacity") !== "0");
          const boxes = texts.map((t) => ({ t, r: t.getBoundingClientRect(), s: t.textContent.trim().slice(0, 24) }));
          const vbW = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width;
          const scale = vbW ? sb.width / vbW : 1;
          boxes.forEach((b) => {
            const fs = parseFloat(getComputedStyle(b.t).fontSize) * scale;
            if (fs < 9.5) out.push({ fig: name, kind: "small", text: b.s, px: +fs.toFixed(1) });
            if (b.r.left < sb.left - 2 || b.r.right > sb.right + 2 || b.r.top < sb.top - 2 || b.r.bottom > sb.bottom + 2) out.push({ fig: name, kind: "clip", text: b.s });
          });
          for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
            const a = boxes[i].r, c = boxes[j].r;
            const w = Math.min(a.right, c.right) - Math.max(a.left, c.left), h = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
            if (w <= 0 || h <= 0) continue;
            // 같은 글자를 겹쳐 그린 후광(halo)·<tspan> 부모 자식은 건너뛴다
            if (boxes[i].t.contains(boxes[j].t) || boxes[j].t.contains(boxes[i].t)) continue;
            const small = Math.min(a.width * a.height, c.width * c.height);
            if (small > 0 && (w * h) / small > 0.25 && boxes[i].s !== boxes[j].s) out.push({ fig: name, kind: "overlap", text: boxes[i].s + " ⟷ " + boxes[j].s });
          }
          svg.querySelectorAll("rect, path, circle, ellipse, polygon").forEach((el) => {
            if (el.tagName === "path" && !/[Zz]\s*$/.test(el.getAttribute("d") || "")) return; // 열린 경로는 채움이 거의 보이지 않는다
            const st = getComputedStyle(el);
            if (st.fill === "rgb(0, 0, 0)" && st.display !== "none" && !el.closest("defs, marker, pattern, clipPath, mask") && el.getAttribute("fill") !== "#000" && el.getAttribute("fill") !== "black") {
              const r = el.getBoundingClientRect();
              if (r.width > 3 && r.height > 3) out.push({ fig: name, kind: "black", text: el.tagName + (el.getAttribute("class") ? "." + el.getAttribute("class") : "") });
            }
          });
          // <use>로 복제된 도형은 shadow tree라 위에서 안 보인다: 원본 클래스가 :not(html *) 규칙을 갖는지 대신 본다
        });
      });
      return out;
    });
    all[ch] = issues;
    total += issues.length;
    await page.close();
  }
  await browser.close(); server.close();
  if (json) { console.log(JSON.stringify(all, null, 1)); return; }
  for (const [ch, list] of Object.entries(all)) {
    const by = {};
    list.forEach((i) => { (by[i.kind] = by[i.kind] || []).push(i); });
    console.log(`${ch}: ${list.length ? Object.entries(by).map(([k, v]) => `${k} ${v.length}`).join(", ") : "ok"}`);
    list.slice(0, 400).forEach((i) => console.log(`  [${i.kind}] ${i.fig} — ${i.text}${i.px ? " (" + i.px + "px)" : ""}`));
  }
  console.log(`total ${total}`);
})();
