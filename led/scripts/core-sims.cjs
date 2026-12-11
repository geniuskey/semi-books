#!/usr/bin/env node
/* Copyright (c) 2026 geniuskey and LEDBook contributors. MIT.
   LEDBook 공통 모델(js/common.js의 core:led 블록) 회귀 검사와 장별 회귀 스크립트용 도우미.
   - 직접 실행: core:led의 측색·ABC·다이오드·LX 기준값을 CONTRIBUTING.md 표와 맞춰 본다.
   - require: const { core, models } = require("./core-sims.cjs");
       core()                      → LD.led 객체(node:vm에서 실행)
       models("droop", ["abc", …]) → chapters/droop.html의 /* model:<이름> *\/ … /* /model:<이름> *\/ 블록을 잘라
                                     LD = { led: core() } 문맥에서 실행한 vm 컨텍스트. 블록 안의 최상위 선언은
                                     ctx.M에 export 목록으로 직접 꺼내 쓴다(아래 사용 예).
   외부 패키지 없음. */
"use strict";
const fs = require("fs"), vm = require("vm"), path = require("path"), assert = require("assert");
const ROOT = path.join(__dirname, "..");

function coreSource() {
  const js = fs.readFileSync(path.join(ROOT, "js/common.js"), "utf8");
  const a = "/* core:led", b = "/* /core:led */", i = js.indexOf(a), j = js.indexOf(b, i);
  assert(i >= 0 && j > i, "core:led block in js/common.js");
  return js.slice(i, j + b.length);
}
const BASE = { Math, Object, Array, Number, isFinite, JSON, String, Boolean, Infinity, NaN, parseFloat, parseInt };
function core() {
  const ctx = Object.assign({}, BASE);
  vm.createContext(ctx);
  vm.runInContext(coreSource() + "\nthis.__core = LDcore;", ctx);
  return ctx.__core;
}
/** 장 HTML에서 model 블록을 잘라 실행한다. exportNames: 블록 안 최상위 이름 → ctx.M */
function models(slug, names, exportNames) {
  const html = fs.readFileSync(path.join(ROOT, "chapters", slug + ".html"), "utf8");
  const src = names.map((n) => {
    const a = `/* model:${n} */`, b = `/* /model:${n} */`, i = html.indexOf(a), j = html.indexOf(b, i);
    assert(i >= 0 && j > i, `model block ${n} in chapters/${slug}.html`);
    return html.slice(i, j + b.length);
  }).join("\n");
  const ctx = Object.assign({}, BASE, { LD: { led: core() } });
  vm.createContext(ctx);
  vm.runInContext(src + (exportNames ? `\nthis.M = { ${exportNames.join(", ")} };` : ""), ctx);
  return ctx;
}
module.exports = { core, models, coreSource };

if (require.main === module) {
  const L = core();
  let n = 0;
  const ok = (c, m) => { assert(c, m); n++; };
  const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);

  /* 측색 */
  near(L.V(555), 1, 0.005, "V(555) ≈ 1");
  near(L.V(450), 0.038, 0.006, "V(450)"); near(L.V(530), 0.862, 0.02, "V(530)"); near(L.V(625), 0.321, 0.01, "V(625)");
  near(L.nm2eV(450), 2.755, 0.001, "450 nm = 2.755 eV");
  for (const [T, x, y] of [[2700, 0.4599, 0.4106], [5000, 0.3451, 0.3516], [6500, 0.3135, 0.3236]]) {
    const p = L.planckXY(T); near(p.x, x, 0.003, `Planck x ${T}`); near(p.y, y, 0.003, `Planck y ${T}`);
    const c = L.cctDuv(p.x, p.y); near(c.cct, T, T * 0.003, `CCT ${T}`); near(c.duv, 0, 2e-4, `Duv ${T}`);
  }
  near(L.ler((l) => (l === 555 ? 1 : 0)), 682, 4, "555 nm LER ≈ 683");
  near(L.ler(L.lineE(450, 20)), 25.4, 0.5, "blue 450/20 LER");
  near(L.ler(L.lineE(530, 30)), 566, 5, "green 530/30 LER");
  near(L.ler(L.lineE(625, 18)), 218, 3, "red 625/18 LER");
  ok(L.wlRGB(450)[2] === 255 && L.wlRGB(660)[0] === 255 && L.wlRGB(530)[1] === 255, "wlRGB hues");
  ok(L.wlRGB(300).every((v) => v === 0) && L.wlRGB(900).every((v) => v === 0), "wlRGB outside visible = black");
  ok(Math.abs(L.integ(L.lineE(450, 20)) - 1) < 1e-9, "lineE normalized");

  /* ABC */
  const pk = L.abcPeak(L.LX.abc);
  near(pk.iqe, 0.9091, 1e-4, "peak IQE"); near(pk.n, 1e18, 1e12, "peak n"); near(pk.J, 1.057, 0.002, "peak J");
  near(L.abc(43.75, L.LX.abc).iqe, 0.767, 0.001, "IQE @ 43.75 A/cm²");
  near(L.abc(187.5, L.LX.abc).iqe, 0.640, 0.001, "IQE @ 187.5 A/cm²");
  for (const J of [0, -1, 1e-9, 1e-3, 1, 1e3, 1e5]) { const r = L.abc(J, L.LX.abc); ok(r.iqe >= 0 && r.iqe <= 1 && Number.isFinite(r.n), "ABC range J=" + J); }
  ok(L.abc(1e5, L.LX.abc).iqe < L.abc(1e3, L.LX.abc).iqe, "droop monotone at high J");

  /* LX-1 동작점 (CONTRIBUTING.md 표) */
  const p = L.lxPoint(0.35);
  near(p.J, 43.75, 1e-9, "J"); near(p.V, 2.95, 1e-6, "V_F"); near(p.iqe, 0.767, 0.001, "IQE"); near(p.eqe, 0.652, 0.001, "EQE");
  near(p.Popt, 0.629, 0.001, "Popt"); near(p.Pel, 1.0325, 1e-4, "Pel"); near(p.wpe, 0.609, 0.001, "WPE"); near(p.heat, 0.404, 0.001, "heat");
  const p85 = L.lxPoint(0.35, { T: 85 });
  near(p85.Popt / p.Popt, 0.894, 0.003, "hot/cold optical 85 °C"); near(p85.V, 2.83, 1e-6, "V_F 85 °C"); near(p85.lam, 452.4, 1e-6, "λ 85 °C");
  near(L.lxPoint(1.5).wpe, 0.416, 0.001, "WPE @ 1.5 A"); near(L.lxPoint(0.01).V, 2.597, 0.001, "V @ 10 mA");
  ok(L.lxPoint(0).Pel === 0 && L.lxPoint(0).wpe === 0, "zero current");
  near(L.iv(2.95, L.LX.diode), 0.35, 1e-6, "I(V) inverse");

  /* LX-W 백색 */
  const w = L.whiteSpec(), c = L.xyz(w.s), cd = L.cctDuv(c.x, c.y), ler = L.ler(w.s);
  near(cd.cct, 5000, 30, "LX-W CCT"); near(cd.duv, 0.003, 0.001, "LX-W Duv"); near(ler, 353, 2, "LX-W LER");
  near(c.x, 0.3455, 0.001, "LX-W x"); near(c.y, 0.3584, 0.001, "LX-W y"); near(w.eff, 0.737, 0.001, "conversion+package efficiency");
  const lm = p.Popt * w.eff * ler; near(lm, 163.5, 0.6, "LX-W lumens 25 °C"); near(lm / p.Pel, 158.4, 0.6, "LX-W lm/W 25 °C");
  const lm85 = p85.Popt * w.eff * 0.97 * ler; near(lm85, 141.8, 0.6, "LX-W lumens 85 °C");

  console.log(`core-sims: ${n} checks passed`);
}
