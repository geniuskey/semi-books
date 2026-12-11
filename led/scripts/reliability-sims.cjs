#!/usr/bin/env node
/* Copyright (c) 2026 geniuskey and LEDBook contributors. MIT.
   14장 신뢰성과 수명(chapters/reliability.html) 시뮬레이터 회귀 검사.
   장 HTML의 model 블록을 잘라 LD.led 문맥에서 실행하고, 본문·LX 노트·해볼 것·퀴즈가 인용하는 수치와
   슬라이더 극단값(NaN·무한·범위)을 확인한다. 외부 패키지 없음. */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const { M } = models("reliability", ["lm", "arr", "tm21", "mech", "ag", "color", "weib", "alt", "cap"],
  ["RL", "lmLp", "lmBy", "zq", "arrAF", "alphaAt", "l70At", "tmData", "tmWindow", "tmFit", "tmArr", "MECH", "mechRates",
    "AG", "agEta", "agTau", "agR", "agLum", "agL70", "colorAt", "weibF", "weibB", "weibS", "weibCombB", "weibMC", "altPlan", "CAP", "capLife", "capSys"]);
let n = 0;
const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const rel = (v, t, r, m) => ok(Math.abs(v / t - 1) <= r, `${m}: ${v} vs ${t}`);
const fin = (v, m) => ok(Number.isFinite(v), `${m} finite (${v})`);

/* 1. 광속 유지: LX 표 α 5.94e-6 → L70 60,000 h, L80 37,566, L90 17,737, L50 116,700; B10(σ 0.15) 49,600 */
{
  near(M.RL.alpha85, 5.94e-6, 1e-12, "LX α"); near(M.RL.Ea, 0.45, 1e-12, "LX Ea");
  near(M.lmLp(0.7, 5.94e-6), 60046, 1, "L70 = 60,000 h"); near(M.lmLp(0.8, 5.94e-6), 37566, 1, "L80");
  near(M.lmLp(0.9, 5.94e-6), 17737, 1, "L90"); near(M.lmLp(0.5, 5.94e-6), 116691, 1, "L50");
  near(Math.log(1 / 0.7), 0.357, 0.0005, "ln(1/0.7)");
  near(M.lmBy(0.7, 0.1, 5.94e-6, 0.15), 49555, 30, "L70B10 σ 0.15"); near(1 - M.lmBy(0.7, 0.1, 5.94e-6, 0.15) / 60046, 0.17, 0.006, "17 % earlier");
  near(M.lmBy(0.7, 0.5, 5.94e-6, 0.15), 60046, 1, "B50 = median"); near(M.lmBy(0.7, 0.1, 5.94e-6, 0), 60046, 1, "σ 0: B10 = B50");
  near(M.lmLp(0.7, 5.94e-6, 1.02) - 60046, 3334, 20, "B 1.02 adds ~3,300 h");
  near(M.zq(0.1), -1.2816, 1e-3, "z_0.1");
  ok(M.lmLp(0.7, 0) === Infinity && M.lmLp(1.1, 1e-6) === 0, "edge α 0, p ≥ B");
  for (const a of [1e-6, 3e-5]) for (const s of [0, 0.4]) fin(M.lmBy(0.5, 0.1, a, s), "lmBy");
}

/* 2. 아레니우스: 85→105 AF 2.16, L70 27,700 h; 55 °C 228,000; 85.2 °C 59,600; 0.7 A 21,200; 175 mA 170,000; Ea 0.3 → 35,900 */
{
  near(M.arrAF(85, 105), 2.162, 0.001, "AF 85→105");
  near(M.l70At(105), 27770, 80, "L70 105 °C ≈ 27,700 h"); ok(Math.round(M.l70At(105) / 100) * 100 >= 27700 && M.l70At(105) < 27800, "rounds to 27,700/27,800");
  near(60000 / M.arrAF(85, 105), 27747, 5, "60,000/2.16");
  near(M.l70At(55), 227700, 500, "L70 55 °C"); near(M.l70At(85.2), 59560, 50, "L70 85.2 °C (LX-Lamp)");
  near(M.l70At(85, 0.7), 21230, 30, "0.7 A"); near(M.l70At(85, 0.175), 169840, 100, "175 mA"); near(Math.pow(2, 1.5), 2.83, 0.005, "2^1.5");
  near(60046 / M.arrAF(85, 105, 0.3), 35910, 30, "Ea 0.3 → 105 °C");
  for (const T of [-40, 25, 150, 300]) for (const I of [0, 1e-4, 1.5, 5]) { const L = M.l70At(T, I); ok(L > 0 && !Number.isNaN(L), `l70At ${T} ${I}`); }
}

/* 3. TM-21: 창 규칙, 6× / 5.5× 제한, 시드 3 맞춤, 초기 상승 B≈1.02, 여러 시드 평균 */
{
  ok(M.tmWindow(6000)[0] === 1000 && M.tmWindow(10000)[0] === 5000 && M.tmWindow(12000)[0] === 6000, "TM-21 window");
  const run = (seed, N = 20, D = 6000, rise = false) => [55, 85, 105].map((T) => M.tmFit(M.tmData({ T, N, D, seed, rise }), N));
  const f = run(3);
  rel(f[1].alpha, 5.78e-6, 0.01, "seed 3 α 85 °C"); near(f[1].L70, 61534, 200, "seed 3 L70 85 °C ≈ 61,500");
  ok(f[1].capped && f[1].limit === 36000 && f[1].reported === 36000, "85 °C reported > 36,000 h");
  near(f[2].L70, 27778, 200, "seed 3 L70 105 °C ≈ 27,800"); ok(!f[2].capped, "105 °C under limit");
  ok(run(3, 19)[1].limit === 33000, "N 19 → 5.5× = 33,000 h"); ok(run(3, 20, 10000)[1].limit === 60000, "10,000 h test → 60,000 h limit");
  const r = M.tmFit(M.tmData({ T: 85, N: 20, D: 6000, seed: 1, rise: true }), 20);
  near(r.B, 1.02, 0.006, "initial rise → B ≈ 1.02"); ok(r.L70 - 60046 > 2000 && r.L70 - 60046 < 5000, "rise inflates L70 by a few thousand h");
  const a = M.tmArr(f.map((x) => x.alpha && x), [55, 85, 105]); near(a.Ea, 0.44, 0.005, "seed 3 Ea fit");
  let sEa = 0, sL = 0, mx = 0;
  for (let s = 1; s <= 50; s++) { const g = run(s), e = M.tmArr(g, [55, 85, 105]); sEa += e.Ea; sL += g[1].L70; mx = Math.max(mx, Math.abs(g[1].L70 / 60046 - 1)); }
  near(sEa / 50, 0.45, 0.01, "mean Ea over 50 seeds"); rel(sL / 50, 60046, 0.02, "mean L70 85 °C over 50 seeds");
  ok(mx < 0.12, "seed spread of L70 within ±12 % (text: rarely near 10 %): " + mx);
  { const d = []; for (let s = 1; s <= 50; s++) d.push(Math.abs(run(s)[1].L70 / 60046 - 1)); d.sort((x, y) => x - y); ok(d[44] < 0.065, "90 % of seeds within ±6.5 %: " + d[44]); }
  for (const N of [1, 10, 30]) for (const D of [6000, 12000]) { const g = M.tmFit(M.tmData({ T: 150, N, D, seed: 9 }), N); fin(g.alpha, "tm α"); ok(g.L70 > 0, "tm L70 > 0"); }
}

/* 4. 원인 분해: 85 °C·350 mA 합 5.94e-6, Ea 0.45, n 1.5; 1 A 결함 73 % L70 7,500; Eapp 25 °C 0.38, 125 °C 0.48; 105 °C 27,400 */
{
  near(M.MECH.reduce((s, m) => s + m.w, 0), 1, 1e-12, "shares sum 1");
  const r = M.mechRates(85, 0.35); near(r.alpha, 5.94e-6, 1e-12, "sum α"); near(r.Eapp, 0.45, 1e-9, "weighted Ea"); near(r.napp, 1.5, 1e-9, "weighted n");
  const h = M.mechRates(85, 1.0); near(h.parts[0].share, 0.731, 0.002, "defect share 1 A"); near(h.L70, 7530, 20, "L70 1 A");
  near(M.mechRates(25, 0.35).Eapp, 0.384, 0.002, "Eapp 25 °C"); near(M.mechRates(125, 0.35).Eapp, 0.480, 0.002, "Eapp 125 °C");
  near(M.mechRates(105, 0.35).L70, 27377, 30, "mixture 105 °C"); near(M.mechRates(105, 0.35).L70 / M.l70At(105), 0.986, 0.003, "~1 % vs single Ea");
  for (const T of [25, 150]) for (const I of [0, 0.05, 1.5]) { const x = M.mechRates(T, I); ok(x.alpha >= 0 && x.L70 > 0, "mech range"); }
}

/* 5. 은 황화: 6,000 h R 0.832, 광속 0.899; 황화만 35,400; 합 18,200; 페닐 35,400; 0 ppb 60,046; 100 ppb 3,100 */
{
  near(M.agEta(0.95), 0.952, 0.001, "η(0.95)"); near(M.agEta(0.30), 0.588, 0.001, "η(0.30)");
  near(M.agR(6000, 10, 85, "methyl"), 0.832, 0.001, "R 6k"); near(M.agLum(6000, 10, 85, "methyl", false), 0.899, 0.001, "lum 6k");
  near(M.agL70(10, 85, "methyl", false), 35360, 50, "sulf only"); near(M.agL70(10, 85, "methyl", true), 18233, 50, "combined");
  near(M.agL70(10, 85, "phenyl", true), 35354, 50, "phenyl"); near(M.agL70(0, 85, "methyl", true), 60046, 2, "0 ppb");
  near(M.agL70(100, 85, "methyl", true), 3146, 20, "100 ppb");
  for (const C of [0, 100]) for (const T of [25, 125]) for (const e of ["methyl", "phenyl"]) { const v = M.agLum(60000, C, T, e, true); ok(v >= 0 && v <= 1, "ag lum range"); ok(M.agL70(C, T, e, true) > 0, "ag L70"); }
}

/* 6. 색 이동: 36,000 h 기본 0.0054, CCT ~5,160; 6,000 h 0.0009; 형광체만 0.10 → 0.025 (청색, 6,080 K); 황변만 0.10 → 0.0072 (황색) */
{
  const c0 = M.colorAt(0, 0.03, 0.02); near(c0.duv, 0, 1e-12, "t 0"); near(c0.cct, 5000, 30, "LX-W CCT");
  const c = M.colorAt(36000, 0.03, 0.02); near(c.duv, 0.0054, 0.0002, "Δu′v′ 36k"); near(c.cct, 5164, 20, "CCT 36k"); ok(c.dv < 0, "net bluer");
  near(M.colorAt(6000, 0.03, 0.02).duv, 0.0009, 0.0001, "6k");
  const p = M.colorAt(36000, 0.10, 0); near(p.duv, 0.0255, 0.0005, "phosphor only"); near(p.cct, 6075, 30, "phosphor CCT"); ok(p.dv < 0, "phosphor → blue");
  const y = M.colorAt(36000, 0, 0.10); near(y.duv, 0.0072, 0.0002, "yellowing only"); ok(y.dv > 0, "yellowing → yellow");
  for (const t of [0, 60000]) for (const g of [0, 0.15]) { const v = M.colorAt(t, g, g); fin(v.duv, "color duv"); ok(v.lum > 0 && v.lum <= 1.0001, "color lum"); }
}

/* 7. 와이블: β 2, η 300,000 → B10 97,400; L70B10 49,600; 합친 B10 48,400 */
{
  near(M.weibB(0.1, 2, 300000), 97378, 5, "Weibull B10"); near(M.weibF(300000, 2, 300000), 1 - Math.exp(-1), 1e-12, "η = 63.2 %");
  const o = { beta: 2, eta: 300000, L70: M.lmLp(0.7, 5.94e-6), sigma: 0.15 };
  near(M.weibCombB(0.1, o), 48446, 50, "combined B10"); ok(M.weibCombB(0.1, o) < M.lmBy(0.7, 0.1, 5.94e-6, 0.15), "combined earlier than lumen-only");
  ok(M.weibCombB(0.1, Object.assign({}, o, { eta: 50000 })) < M.weibB(0.1, 2, 50000) + 1 && M.weibB(0.1, 2, 50000) < 20000, "η 50k → catastrophic dominates");
  ok(M.weibB(0.1, 0.6, 300000) < 10000, "β 0.6 → B10 a few thousand h: " + M.weibB(0.1, 0.6, 300000));
  const mc = M.weibMC(o, 2000, 3), emp = mc.filter((u) => u.life < M.weibCombB(0.1, o)).length / 2000; near(emp, 0.1, 0.02, "MC matches B10");
  for (const b of [0.5, 5]) for (const e of [1e4, 2e6]) for (const s of [0, 0.4]) { const q = { beta: b, eta: e, L70: 60046, sigma: s }; ok(M.weibCombB(0.1, q) > 0 && M.weibCombB(0.5, q) > 0, "weib range"); }
}

/* 8. 가속 시험: 125 °C·350 mA·22개 AF 4.33 t 11,500; 0.7 A AF 12.2 t 4,070, L70 4,900; N_min 22; 49,800 h */
{
  const b = { Tu: 85, Iu: 0.35, Ea: 0.45, L: 50000, R: 0.9, C: 0.9, N: 22, beta: 1.5 };
  const a = M.altPlan(Object.assign({ Tt: 125, It: 0.35 }, b)); near(a.AF, 4.33, 0.005, "AF 125"); near(a.tTest, 11505, 10, "t 125"); near(a.tUse, 49779, 5, "t use"); ok(a.nMin === 22, "N min 22");
  const c = M.altPlan(Object.assign({ Tt: 125, It: 0.7 }, b)); near(c.AF, 12.24, 0.01, "AF 0.7 A"); near(c.tTest, 4068, 5, "t 0.7 A"); near(c.l70Test, 4907, 5, "L70 test 0.7 A");
  for (const N of [1, 5, 100]) for (const Tt of [85, 150]) { const p = M.altPlan(Object.assign({}, b, { N, Tt, It: 1.0, beta: 0.8 })); ok(p.tTest > 0 && Number.isFinite(p.tTest), "alt range"); }
}

/* 9. 커패시터: 40 °C 32,000 vs LED 59,600; 55 °C 11,300 vs 33,200; 10,000 h·ΔT 35 → 80,000; LED 13.6년, 캡 7.3년; 0.83 */
{
  const s = M.capSys(40); near(s.cap, 32000, 1e-6, "cap 40 °C"); near(s.led, 59560, 50, "LED 40 °C"); ok(s.lim === "cap" && s.sys === 32000, "driver limits");
  const h = M.capSys(55); near(h.cap, 11314, 2, "cap 55"); near(h.led, 33165, 30, "LED 55");
  near(M.capLife(40, 10000, 35), 80000, 1e-6, "long-life cap"); near(59560 / (12 * 365), 13.6, 0.05, "13.6 years"); near(32000 / (12 * 365), 7.3, 0.05, "7.3 years");
  near(Math.exp(-M.alphaAt(85.2) * 32000), 0.83, 0.005, "LED at 32,000 h");
  for (const Ta of [20, 65]) for (const L0 of [2000, 20000]) { const r = M.capSys(Ta, L0, 60); ok(r.sys > 0 && Number.isFinite(r.sys), "cap range"); }
}

console.log(`reliability-sims: ${n} checks passed`);
