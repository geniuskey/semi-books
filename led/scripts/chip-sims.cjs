#!/usr/bin/env node
/* 10장 칩 구조와 전류 퍼짐(chapters/chip.html) 시뮬레이터 회귀 검사. 외부 패키지 없음. */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const ctx = models("chip", ["cx", "tlm", "rs", "arch", "grid", "wafer", "flow"],
  ["CX", "rhoOf", "spreadLen", "tlmProfile", "crowdCost", "rsBreak", "ARCH", "archPoint", "rthChip", "gridSolve", "diesPerWafer", "chipCost", "scribe", "sapphRth"]);
const M = ctx.M, L = ctx.LD.led;
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const fin = (v, m) => ok(Number.isFinite(v), m + " finite: " + v);

/* 비저항·면저항 */
near(M.rhoOf(5e18, 250), 0.0050, 0.0001, "ρn 0.0050 Ω·cm");
near(M.rhoOf(5e18, 250) / 4e-4, 12.5, 0.1, "R□,n 12.5 Ω/□");
near(M.rhoOf(3e17, 10), 2.08, 0.01, "ρp 2.08 Ω·cm");
near(M.rhoOf(3e17, 10) * 1.5e-5, 3.1e-5, 0.1e-5, "ρp·tp");
near(M.rhoOf(3e17, 10) / 1.5e-5, 1.4e5, 0.05e5, "p-GaN 면저항 ~1.4e5");
near(M.rhoOf(3e17, 10) * 1.5e-5 / 0.008, 0.004, 0.0005, "p-GaN 수직 4 mΩ");
ok(M.rhoOf(0, 250) === Infinity, "ρ(n=0) = ∞");

/* 퍼짐 길이 */
near(M.spreadLen().Ls * 1e4, 91, 1, "Ls 91 µm");
near(M.spreadLen().rv, 1.03e-3, 0.01e-3, "rv 1.03e-3");
near((2 * 0.025693) / 43.75, 1.17e-3, 0.01e-3, "junction 1.17e-3 @43.75");
near(M.spreadLen({ J: 43.75 }).Ls * 1e4, 133, 1, "Ls 133 µm @43.75");
near(M.spreadLen({ J: 1 }).Ls * 1e4, 650, 5, "Ls ~650 µm @1 A/cm²");
near((2 * 0.025693) / 1, 0.051, 0.001, "junction 0.051 @1");
near(M.spreadLen({ rc: 1e-4 }).Ls / M.spreadLen().Ls, 0.34, 0.02, "ρc 1e-4 → ~1/3");
near(M.spreadLen({ tN: 8e-4 }).Ls / M.spreadLen().Ls, Math.SQRT2, 1e-9, "tn ×2 → √2");
near(M.spreadLen({ rc: 4e-3, rhoP: 0 }).Ls / M.spreadLen({ rc: 1e-3, rhoP: 0 }).Ls, 2, 1e-9, "ρc ×4 → Ls ×2 (quiz 1)");
const rsT = M.CX.rhoITO / M.CX.tITO; near(rsT, 16.7, 0.05, "ITO 16.7 Ω/□");
near(M.spreadLen({ rsT }).Ls * 1e4, 157, 1, "lateral Ls 157 µm");
near(M.spreadLen({ rsT, J: 43.75 }).Ls * 1e4, 230, 1, "lateral Ls 230 µm @43.75");
ok(!M.spreadLen({ rsT }).crowdN, "ITO > n → crowding flips to p side");
ok(M.spreadLen({ rsT: M.rhoOf(5e18, 250) / 4e-4 }).Ls === Infinity, "matched sheets → no crowding");
for (const J of [0, 1e-6, 1e4]) fin(M.spreadLen({ J }).Ls, "Ls J=" + J);

/* 1차원 전송선 */
const abc = L.LX.abc, Lj = M.spreadLen({ J: 43.75 }).Ls;
const c800 = M.crowdCost(M.tlmProfile(800e-4, Lj, 43.75, 161), abc);
near(c800.peak, 5.9, 0.1, "Ag W800 peak ~5.9"); near(c800.ratio, 0.90, 0.005, "Ag W800 light 0.90");
const c80 = M.crowdCost(M.tlmProfile(80e-4, Lj, 43.75, 161), abc);
near(c80.peak, 1.12, 0.01, "W80 peak 1.12"); ok(c80.ratio > 0.999, "W80 ~no loss");
const cIto = M.crowdCost(M.tlmProfile(800e-4, M.spreadLen({ rsT, J: 43.75 }).Ls, 43.75, 161, true), abc);
near(cIto.peak, 3.5, 0.05, "ITO W800 peak 3.5"); near(cIto.ratio, 0.957, 0.002, "ITO W800 light 0.957");
const pf = M.tlmProfile(800e-4, Lj, 43.75, 161, true); ok(pf[160][1] > pf[0][1], "farSide flips");
near(M.crowdCost(M.tlmProfile(800e-4, Lj, 43.75, 161), abc).Jm, 43.75, 1, "mean J preserved");
for (const [W, Ls, J] of [[20e-4, 1e-6, 250], [0.1, Infinity, 43.75], [0.1, 1e-9, 0.1], [1e-6, 1, 0]]) {
  const p = M.tlmProfile(W, Ls, J, 51); ok(p.every(([, j]) => Number.isFinite(j) && j >= 0), `tlm finite W=${W} Ls=${Ls}`);
  const c = M.crowdCost(p, abc); ok(Number.isFinite(c.ratio) && c.ratio <= 1.0001 && c.ratio >= 0, "crowdCost range " + c.ratio);
}

/* 직렬 저항 분해 */
const r16 = M.rsBreak();
near(r16.mesa, 0.80, 0.002, "mesa 0.80 mm²"); near(r16.total, 0.50, 0.002, "Rs 0.50 Ω");
near(r16.c.pc, 0.125, 0.001, "p contact"); near(r16.c.pg, 0.004, 0.0005, "p-GaN"); near(r16.c.bar, 0.100, 0.001, "barrier");
near(r16.c.ns, 0.121, 0.001, "n spreading"); near(r16.c.nc, 0.110, 0.001, "n contact"); near(r16.c.metal, 0.040, 1e-9, "metal");
near(r16.b, 134, 1, "cell radius b 134 µm"); near(r16.c.ns * 16, 1.94, 0.01, "cell 1.94 Ω");
near(16 * Math.PI * 0.03 * 0.03, 0.045, 0.001, "n contact area 0.045 mm²");
near(r16.drop, 0.175, 0.001, "drop 0.175 V"); near(0.35 * 0.35 * r16.total, 0.061, 0.001, "I²R 61 mW");
near(r16.pt.V, 2.95, 0.001, "VF 2.95"); near(r16.pt.wpe, 0.609, 0.001, "WPE 0.609");
const r4 = M.rsBreak({ nv: 4 }); near(r4.total, 1.45, 0.01, "2×2 Rs"); near(r4.pt.V, 3.28, 0.01, "2×2 V"); near(r4.pt.wpe, 0.552, 0.001, "2×2 WPE");
const r36 = M.rsBreak({ nv: 36 }); near(r36.total, 0.40, 0.005, "6×6 Rs"); near(r36.mesa, 0.67, 0.01, "6×6 mesa"); near(r36.pt.iqe, 0.754, 0.001, "6×6 IQE"); near(r36.pt.wpe, 0.605, 0.001, "6×6 WPE");
const wp = [1, 2, 3, 4, 5, 6, 7].map((k) => M.rsBreak({ nv: k * k }).pt.wpe), best = wp.indexOf(Math.max(...wp)) + 1;
ok(best === 5, "WPE optimum 5×5 (got " + best + ")"); near(wp[4], 0.610, 0.001, "5×5 WPE 0.610");
const wpH = [1, 2, 3, 4, 5, 6, 7].map((k) => M.rsBreak({ nv: k * k, I: 1.5 }).pt.wpe), bestH = wpH.indexOf(Math.max(...wpH)) + 1;
ok(bestH >= best, "1.5 A optimum ≥ 350 mA optimum (" + bestH + ")");
for (const o of [{ nv: 1, dv: 20 }, { nv: 49, dv: 120 }, { nv: 16, dv: 120, I: 1.5 }, { I: 0.05, rcP: 1e-4, rcN: 1e-6 }, { I: 0 }]) {
  const r = M.rsBreak(o); ok(Number.isFinite(r.total) && r.total > 0 && r.mesa > 0, "rs finite " + JSON.stringify(o));
  ok(r.pt.wpe >= 0 && r.pt.wpe < 1.2 && Number.isFinite(r.pt.V), "rs wpe range " + JSON.stringify(o));
}

/* 세 구조 */
const aL = M.archPoint("lat", 0.35), aF = M.archPoint("flip", 0.35), aV = M.archPoint("vert", 0.35);
near(aL.pt.wpe, 0.42, 0.002, "lat WPE"); near(aL.lee, 0.63, 0.002, "lat LEE"); near(aL.pt.V, 3.20, 0.01, "lat V");
near(aF.pt.wpe, 0.609, 0.001, "flip WPE"); near(aV.pt.wpe, 0.567, 0.001, "vert WPE"); near(aV.lee, 0.76, 1e-9, "vert LEE = 9장 0.80 × 0.95"); near(aV.pt.V, 2.88, 0.005, "vert V");
near(aL.rth, 4.96, 0.01, "lat Rth = 12장 수평형 4.96"); near(aF.rth, 0.925, 0.005, "flip Rth = 12장 칩+범프 0.93"); near(aV.rth, 0.51, 0.005, "vert Rth");
near(aL.rth / aF.rth, 5.4, 0.1, "lat/flip Rth ~5");
{ // 주인 장과 같은 값: 12장 attPoint(칩+접합), 9장 박막 + 거친 윗면 + 실리콘 돔
  const P = models("package", ["net", "attach"], ["attPoint"]).M;
  near(aF.rth, P.attPoint({ flip: true, mat: "ausn", t: 10 }).Rchip, 1e-6, "flip = package attPoint");
  near(aL.rth, P.attPoint({ flip: false, mat: "ausn", t: 10 }).Rchip, 0.005, "lat = package attPoint");
  near(M.ARCH.vert.lee0, 0.80, 1e-9, "vert lee0 = extraction 박막 거칠기 실리콘");
}
const bL = M.archPoint("lat", 1.5), bF = M.archPoint("flip", 1.5), bV = M.archPoint("vert", 1.5);
near(bL.pt.wpe, 0.24, 0.005, "lat 1.5 A"); near(bF.pt.wpe, 0.416, 0.001, "flip 1.5 A"); near(bV.pt.wpe, 0.416, 0.001, "vert 1.5 A");
for (const k of ["lat", "flip", "vert"]) for (const I of [0.02, 1.5]) { const a = M.archPoint(k, I); ok(a.pt.wpe > 0 && a.pt.wpe < 1.2 && Number.isFinite(a.dT), `arch ${k} ${I}`); }
ok(M.archPoint("lat", 1.5).pt.wpe / M.archPoint("lat", 0.35).pt.wpe < M.archPoint("flip", 1.5).pt.wpe / M.archPoint("flip", 0.35).pt.wpe, "lateral drops fastest");

/* 2차원 격자 */
const g4 = M.gridSolve({ nv: 4 }); near(g4.max / g4.mean, 1.45, 0.02, "grid 4×4 peak"); near(g4.Rspread, 0.17, 0.01, "grid 4×4 Rspread");
const g2 = M.gridSolve({ nv: 2 }); near(g2.max / g2.mean, 4.6, 0.1, "grid 2×2 peak"); near(g2.Rspread, 0.97, 0.02, "grid 2×2 Rspread");
const g6 = M.gridSolve({ nv: 6 }); near(g6.max / g6.mean, 1.14, 0.02, "grid 6×6 peak"); near(g6.lost, 0.25, 0.01, "6×6 lost");
const l0 = M.gridSolve({ mode: "lat", fingers: 0 }); near(l0.Rspread, 10, 0.6, "lat 0 fingers ~10 Ω");
const l3 = M.gridSolve({ mode: "lat", fingers: 3 }); near(l3.Rspread, 0.38, 0.01, "lat 3 fingers"); near(l3.shade, 0.044, 0.001, "shade 4.4%"); near(l3.lost, 0.064, 0.001, "lost 6.4%");
for (const o of [{ nv: 1, dv: 30 }, { nv: 6, dv: 120 }, { mode: "lat", fingers: 1 }, { mode: "lat", fingers: 2 }]) {
  const g = M.gridSolve(o); ok(g.it <= 700 && Number.isFinite(g.Rspread) && g.Rspread > 0 && g.mean > 0, "grid ok " + JSON.stringify(o));
  let bad = 0; for (let k = 0; k < g.J.length; k++) if (!Number.isFinite(g.J[k]) || g.J[k] < -1e-9) bad++; ok(bad === 0, "grid J finite/nonneg");
}

/* 웨이퍼·원가 */
const cc = M.chipCost(); near(cc.gross, 6377, 0, "gross 6,377"); near(cc.good, 5739, 1, "good 5,739");
near(cc.cost, 0.0139, 0.0002, "cost/chip"); near(cc.perW, 0.022, 0.0005, "$/W"); near(cc.Popt, 0.629, 0.001, "Popt 350 mA");
for (const w of [0.5, 1.5, 2.0]) near(M.chipCost({ w }).perW / cc.perW, 1, 0.12, "perW ~const w=" + w);
ok(M.chipCost({ J: 150 }).perW < cc.perW && L.lxPoint(M.chipCost({ J: 150 }).I).wpe < L.lxPoint(0.35).wpe, "J↑ → $/W↓, WPE↓");
for (const o of [{ w: 0.2, street: 0.01 }, { w: 2, street: 0.1, yield: 0.5, J: 5 }]) { const c = M.chipCost(o); ok(c.gross > 0 && Number.isFinite(c.cost) && Number.isFinite(c.perW), "wafer extremes"); }
ok(M.diesPerWafer({ edge: 60 }).n === 0, "no usable area → 0");

/* 공정 */
const sc = M.scribe(); near(sc.len / 1000, 13.5, 0.1, "scribe 13.5 m"); near(sc.time, 135, 1, "scribe 135 s");
near(M.sapphRth(650), 18.6, 0.1, "Rth 650"); near(M.sapphRth(150), 4.29, 0.01, "Rth 150");
fin(M.scribe({ speed: 20 }).time, "scribe slow");

console.log(`chip-sims: ${n} checks passed`);
