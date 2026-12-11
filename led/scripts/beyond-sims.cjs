#!/usr/bin/env node
/* 16장 자외선·적외선·레이저(chapters/beyond.html) 시뮬레이터 회귀 검사.
   본문·LX 노트·해볼 것·퀴즈가 인용하는 수치와 입력 끝값에서 NaN·음수·발산이 없는지 확인한다. 외부 패키지 없음. */
"use strict";
const assert = require("assert");
const { models, core } = require("./core-sims.cjs");
const { M } = models("beyond", ["algan", "budget", "dose", "photon", "gain", "laser", "dbr", "etendue"],
  ["UVK", "alganEg", "alganX", "uvBand", "mgEa", "holeP", "tmFrac", "uvBudget", "DOSE", "irr", "survival", "doseTime", "photonsPerW", "devPhotons",
   "GN", "gainAt", "gainPeak", "LDP", "ldFresnel", "ldCav", "ldSteady", "ldPout", "ldVolt", "ldStep", "ldFr", "ldSpec", "dbrR", "vcselGth", "dbrStop", "etendue"]);
const L = core();
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const fin = (v, m) => ok(Number.isFinite(v), `${m} finite: ${v}`);

/* 1. AlGaN 조성 */
const x275 = M.alganX(275);
near(x275, 0.48, 0.005, "275 nm Al ≈ 0.48 (ch05)");
near(M.alganX(365), 0, 1e-12, "365 nm = GaN"); near(M.alganX(203), 1, 0.005, "203 nm = AlN");
near(M.alganX(310), 0.28, 0.01, "310 nm ≈ 0.28"); near(M.alganX(350), 0.063, 0.005, "350 nm ≈ 0.06");
near(M.alganX(275, 0.6), 0.46, 0.01, "b 0.6"); near(M.alganX(275, 1.3), 0.52, 0.01, "b 1.3");
near(M.mgEa(x275), 0.41, 0.01, "Mg Ea 0.41 eV");
near(M.holeP(0), 3.1e17, 0.2e17, "p-GaN p ≈ 3×10¹⁷ (ch03)"); near(M.holeP(x275), 6e15, 0.5e15, "p ≈ 6×10¹⁵");
near(M.holeP(0) / M.holeP(x275), 55, 3, "~1/55");
near(M.tmFrac(x275), 0.27, 0.01, "TM 0.27"); ok(M.tmFrac(M.alganX(240)) > 0.5, "TM > 0.5 below 240 nm");
ok(M.uvBand(275) === "UVC" && M.uvBand(300) === "UVB" && M.uvBand(365) === "UVA", "bands");
for (const l of [150, 200, 210, 360, 400, 1000]) { fin(M.alganX(l), "x"); ok(M.alganX(l) >= 0 && M.alganX(l) <= 1, "x range " + l); }

/* 2. EQE 예산 = LX-UV */
const b = M.uvBudget(275, 2e9, "pgan");
near(b.inj, 0.80, 0.01, "inj 0.80"); near(b.rad, 0.50, 1e-6, "rad 0.50"); near(b.iqe, 0.40, 0.005, "IQE 0.40");
near(b.lee, 0.10, 0.002, "LEE 0.10"); near(b.pol, 0.80, 0.005, "pol 0.80"); near(b.eqe, 0.04, 0.001, "EQE 0.04");
near(b.P, 0.018, 0.0005, "18 mW"); near(b.wpe, 0.030, 0.001, "WPE 3 %");
near(M.uvBudget(275, 2e9, "refl").eqe, 0.068, 0.002, "reflector 0.068");
near(M.uvBudget(275, 5e8, "pgan").rad, 0.77, 0.01, "TDD 5e8 rad 0.77"); near(M.uvBudget(275, 5e8, "pgan").eqe, 0.062, 0.002, "TDD 5e8 EQE 0.062");
near(M.uvBudget(265, 2e9, "pgan").eqe, 0.029, 0.002, "265 nm 0.029"); near(M.uvBudget(310, 2e9, "pgan").eqe, 0.059, 0.002, "310 nm 0.059");
near((0.6 - b.P) / b.P, 32, 1.5, "heat per optical W ~32"); near(L.lxPoint(0.35).heat / L.lxPoint(0.35).Popt, 0.64, 0.01, "LX-1 0.64");
for (const l of [240, 365]) for (const t of [1e8, 2e10]) for (const p of ["pgan", "refl"]) {
  const r = M.uvBudget(l, t, p); ["inj", "rad", "lee", "eqe", "P"].forEach((k) => ok(r[k] >= 0 && r[k] <= 1, `budget ${k} ${l}/${t}/${p}`));
}

/* 3. 살균 */
const E0 = M.irr(0, 0, 10, 1);
near(E0, 0.0573, 0.0005, "0.057 mW/cm²"); near(M.doseTime(3, 5, E0), 262, 2, "3-log 262 s");
near(M.irr(5, 0, 10, 1) / E0, 0.64, 0.005, "cos⁴ 26.6°"); near(M.doseTime(3, 5, M.irr(5, 0, 10, 1)), 409, 5, "edge ~410 s");
near(M.irr(0, 0, 10, 4), 0.764, 0.005, "4×4 0.76"); near(M.doseTime(3, 5, M.irr(0, 0, 10, 4)), 19.6, 0.5, "4×4 ~20 s");
near(M.doseTime(3, 5, M.irr(0, 0, 5, 1)), 65.4, 1, "5 cm 65 s");
near(M.DOSE.safe / E0, 52, 1.5, "safety ~50 s");
near(M.survival(15, 5), 1e-3, 1e-12, "3-log");
for (const h of [0, 2, 50]) for (const s of [1, 4]) { const e = M.irr(0, 0, h, s); fin(e, "irr"); ok(e > 0, "irr > 0"); }
ok(M.doseTime(3, 5, 0) === Infinity, "E = 0 → ∞");

/* 4. 광자 */
near(M.photonsPerW(450), 2.27e18, 0.01e18, "450 nm 2.27e18 (ch02)"); near(M.photonsPerW(850), 4.28e18, 0.01e18, "850 nm");
near(M.photonsPerW(275), 1.38e18, 0.01e18, "275 nm"); near(M.photonsPerW(940), 4.73e18, 0.01e18, "940 nm");
near(M.photonsPerW(850) / M.photonsPerW(450), 1.89, 0.01, "quiz 1.9×");
const ir = M.devPhotons("ir"), bl = M.devPhotons("blue"), uv = M.devPhotons("uv");
near(ir.P, 0.73, 0.005, "LX-IR 0.73 W"); near(ir.wpe, 0.38, 0.005, "LX-IR WPE 38 %"); near(ir.Nph, 3.12e18, 0.01e18, "LX-IR photons");
near(bl.P, 0.629, 0.001, "LX-1 0.629 W"); near(bl.Nph, 1.42e18, 0.01e18, "LX-1 photons");
near(uv.P, 0.018, 0.0002, "LX-UV 18 mW"); near(uv.Nph, 2.5e16, 0.05e16, "LX-UV photons");
near(uv.perJel, 4.2e16, 0.1e16, "UV per J"); near(bl.perJel, 1.38e18, 0.01e18, "blue per J"); near(ir.perJel, 1.64e18, 0.01e18, "IR per J");
near(ir.perJel / bl.perJel, 1.2, 0.02, "IR ~1.2× blue");
near(1239.84 / 850 / 1.9, 0.77, 0.005, "LX-IR ηV 0.77");
for (const k of ["uv", "blue", "ir"]) { const r = M.devPhotons(k, 0); ok(r.P === 0 && r.wpe === 0, "zero current " + k); }

/* 5. 이득 */
ok(M.gainPeak(M.GN.Eg - 0.05).g < 10, "ΔF < Eg → only band-tail gain (< 10 cm⁻¹)");
const gth = M.ldCav().gth;
ok(M.gainPeak(M.GN.Eg + 0.05).g > gth && M.gainPeak(M.GN.Eg + 0.03).g < gth, "threshold crossing near ΔF − Eg ≈ 0.04–0.05 eV");
ok(M.gainPeak(M.GN.Eg + 0.15).E > M.gainPeak(M.GN.Eg + 0.05).E, "band filling blue shift");
for (const E of [2.6, 2.75, 3.0]) { const r = M.gainAt(E, M.GN.Eg + 0.1); ok(Math.abs(r.g) <= M.GN.gmax && r.sp >= 0, "gain bounds"); }
ok(Math.abs(M.gainAt(M.GN.Eg + 0.1, M.GN.Eg + 0.1).g) < 1, "transparency at ħω = ΔF");
ok(M.gainAt(2.8, 2.7).sp > 0, "spontaneous without inversion");

/* 6. 공진기·문턱 */
const k = M.ldCav();
near(M.ldFresnel(2.45), 0.18, 0.005, "GaN facet R 0.18");
near(k.am, 9.8, 0.05, "α_m 9.8"); near(k.gth, 460, 1, "g_th 460"); near(k.tp * 1e12, 6.0, 0.05, "τ_p 6.0 ps");
near(k.F1, 0.98, 0.003, "F1"); near(k.am / k.loss, 0.71, 0.005, "quiz 0.71");
near(k.Nth, 1.66e19, 0.01e19, "N_th"); near(k.Ith, 0.20, 0.003, "I_th 0.20 A"); near(k.Jth, 1.1e3, 0.02e3, "J_th 1.1 kA/cm²");
near(k.slope, 1.69, 0.01, "slope 1.69 W/A"); near(k.V, 1.08e-10, 1e-13, "V");
near(k.Nth / L.lxPoint(0.35).n, 2.8, 0.15, "N_th ≈ 3× LX-1");
const p12 = M.ldSteady(1.2);
near(p12.P, 1.69, 0.02, "P(1.2 A) 1.7 W"); near(M.ldVolt(1.2), 4.0, 1e-9, "V 4.0"); near(p12.P / (1.2 * 4.0), 0.35, 0.01, "WPE 35 %");
near(M.ldSteady(1.0).P / (1.0 * M.ldVolt(1.0)), M.ldSteady(1.5).P / (1.5 * M.ldVolt(1.5)), 0.01, "WPE flat 1–1.5 A");
near(L.lxPoint(1.2).wpe, 0.46, 0.01, "LX-1 WPE 0.46 @1.2 A");
ok(M.ldSteady(0.1).P < 1e-3, "below threshold tiny"); ok(Math.abs(p12.N - k.Nth) / k.Nth < 0.002, "gain clamping");
{ const kb = M.ldCav({ Rf: 0.18, Rr: 0.18 }); near(kb.F1, 0.5, 1e-9, "symmetric F1"); near(kb.slope, 0.95, 0.02, "uncoated slope ~0.95"); }
{ const kr = M.ldCav({ Rf: 0.5 }); ok(kr.Ith < k.Ith && kr.slope < k.slope, "R1 up → Ith, slope down"); }
{ const ka = M.ldCav({ ai: 15 }); ok(Math.abs(ka.Ith - 0.6) < 0.02 && Math.abs(ka.slope - 0.94) < 0.01, `α_i 15: ${ka.Ith} ${ka.slope}`); }
for (const L0 of [0.03, 0.2]) for (const Rf of [0.02, 0.9]) for (const Rr of [0.18, 0.99]) for (const ai of [1, 30]) {
  const kk = M.ldCav({ L: L0, Rf, Rr, ai }); [kk.am, kk.Ith, kk.slope, kk.F1].forEach((v) => ok(Number.isFinite(v) && v > 0, "cav finite"));
  for (const I of [0, 0.01, 1.5]) { const s = M.ldSteady(I, kk); ok(Number.isFinite(s.P) && s.P >= 0 && s.N >= 0, "steady finite"); }
}

/* 7. 비율 방정식 과도 응답 */
{
  const st = M.ldStep(0, 1.2, 3e-9), Pss = st.s1.P;
  let pk = 0, td = NaN; for (const q of st.pts) { if (q[3] > pk) pk = q[3]; if (isNaN(td) && q[3] >= 0.5 * Pss) td = q[0]; }
  near(td * 1e9, 0.44, 0.05, "turn-on delay 0.44 ns"); near(pk / Pss, 6, 1, "overshoot ~6×");
  near(st.pts[st.pts.length - 1][3], Pss, 0.02 * Pss, "settles to steady");
  near(M.ldFr(st.s1.S, st.k) / 1e9, 4.3, 0.3, "f_R ~4 GHz");
  const st2 = M.ldStep(0.9 * k.Ith, 1.2, 3e-9); let td2 = NaN; for (const q of st2.pts) if (isNaN(td2) && q[3] >= 0.5 * Pss) td2 = q[0];
  near(td2 * 1e9, 0.17, 0.04, "prebias delay 0.17 ns");
  for (const beta of [1e-6, 1e-2]) for (const I1 of [0.25, 1.5]) for (const I0 of [0, 0.9 * k.Ith]) {
    const r = M.ldStep(I0, I1, 3e-9, { beta }); ok(r.pts.every((q) => Number.isFinite(q[1]) && Number.isFinite(q[2]) && q[1] >= 0 && q[2] >= 0), "ODE finite/non-negative");
  }
  const r6 = M.ldSteady(0.19, M.ldCav({ beta: 1e-6 })).P, r6b = M.ldSteady(0.21, M.ldCav({ beta: 1e-6 })).P;
  ok(r6b / r6 > 1e3, "β 1e-6 sharp kink ~4 decades: " + r6b / r6);
}

/* 8. 스펙트럼·결맞음 */
near(M.ldSpec(0.10).fwhm, 11, 1, "0.10 A ~11 nm"); near(M.ldSpec(0.19).fwhm, 5, 1, "0.19 A ~5 nm");
near(M.ldSpec(0.21).fwhm, 1.0, 0.15, "0.21 A ~1 nm"); near(M.ldSpec(1.2).fwhm, 1.0, 0.15, "1.2 A ~1 nm");
near(M.ldSpec(1.2).Lc * 1e3, 0.2, 0.03, "L_c 0.2 mm"); near(450 * 450 / 20 / 1e3, 10, 0.2, "LED L_c 10 µm");
near(450 * 450 / 2 / 2.5 / 1.2e6, 0.034, 0.002, "mode spacing 0.03 nm");
for (const I of [0, 0.02, 1.5]) { const s = M.ldSpec(I); ok(s.pts.every((q) => Number.isFinite(q[1]) && q[1] >= 0 && q[1] <= 1), "spec finite"); }

/* 9. DBR·VCSEL */
near(M.dbrR("gaas", 20, 850), 0.996, 0.001, "AlGaAs 20"); near(M.dbrR("gaas", 30, 850), 0.9998, 0.0001, "AlGaAs 30");
near(M.dbrR("nitride", 40, 450), 0.9987, 0.0003, "nitride 40"); near(M.dbrR("oxide", 10, 450), 0.999, 0.0003, "oxide 10");
near(M.dbrStop("nitride"), 26, 1, "nitride stopband 26 nm");
near(M.vcselGth(0.98, 1.5, 10, 0.02).am, 135, 1, "R 0.98 α_m"); near(M.vcselGth(0.98, 1.5, 10, 0.02).gm, 7234, 30, "R 0.98 ~7,000");
near(M.vcselGth(0.995, 1.5, 10, 0.02).gm, 2170, 20, "R 0.995 ~2,200");
for (const key of ["gaas", "nitride", "oxide"]) for (const N of [1, 50]) for (const l of [0.75, 1, 1.25]) { const R = M.dbrR(key, N, l * (key === "gaas" ? 850 : 450)); ok(R >= 0 && R <= 1, "R range"); }
fin(M.vcselGth(1, 1.5, 10, 0.02).gm, "R = 1");

/* 10. 에텐듀 */
{
  const led = M.etendue("led", 0, 0, 5), las = M.etendue("laser", 1.7, 0.5, 5), sm = M.etendue("laser", 1.7, 0.2, 5);
  near(led.L, 5.2e7, 0.05e7, "LX-W 5.2e7 cd/m² (ch02)"); near(las.sat, 0.82, 0.01, "sat 0.82"); near(las.flux, 360, 8, "~360 lm");
  near(las.L, 5.9e8, 0.1e8, "5.9e8"); near(las.L / led.L, 11, 0.6, "~11×"); near(led.Dout, 12.9, 0.1, "LED lens 12.9 mm"); near(las.Dout, 5.7, 0.1, "laser lens 5.7 mm");
  near(sm.sat, 0.43, 0.01, "Ø0.2 sat 0.43"); ok(sm.flux < 0.55 * las.flux / 0.82 * 1.0 && sm.L > las.L, "smaller spot: flux ~half, L up");
  near(0.737 * 353, 260, 1, "260 lm per blue W");
  for (const P of [0.2, 5]) for (const D of [0.1, 2]) for (const a of [1, 30]) { const e = M.etendue("laser", P, D, a); [e.flux, e.L, e.Dout].forEach((v) => ok(Number.isFinite(v) && v > 0, "etendue finite")); }
}

console.log(`beyond-sims: ${n} checks passed`);
