#!/usr/bin/env node
/* Copyright (c) 2026 geniuskey and LEDBook contributors. MIT.
   3장 p-n 접합과 캐리어 주입(chapters/junction.html) 시뮬레이터 회귀 검사. 외부 패키지 없음.
   장 스크립트의 model 블록을 잘라 실행하고, 본문·LX 노트·해볼 것·퀴즈가 인용하는 수치와 입력 끝값의 유한성을 확인한다.
   효율 범위: η_inj·IQE·EQE·WPE·이온화율은 0–1. 전압 효율 η_V = hν/qV만은 낮은 전류에서 1을 넘을 수 있다
   (접합을 넘는 전자의 열에너지 꼬리 + 격자 열이 모자란 에너지를 댄다. 본문 10절). 대신 WPE = EQE·η_V < 1과 순 발열 > 0을 확인한다. */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const { M } = models("junction", ["band", "ideal", "fit", "mats", "inj", "pgan", "veff", "tj", "rev"],
  ["bandCalc", "bandVon", "BMAT", "IDP", "idealI", "idealV", "idealN", "FIT_PTS", "fitV", "fitRms", "fitData", "fitLSQ", "fitIdVdI", "fitDiffPts", "fitLine",
   "DEVS", "devV", "devSplit", "injCalc", "INJ_PRE", "pganP", "pganRho", "PG", "veffAt", "veffCross", "TJ", "tjSteady", "tjSense", "tjMeasure", "revI", "esdHBM", "LD"]);
const L = M.LD.led;
let n = 0;
const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const fin = (v, m) => ok(typeof v === "number" && Number.isFinite(v), `${m} finite: ${v}`);
const in01 = (v, m) => ok(v >= 0 && v <= 1, `${m} in [0,1]: ${v}`);

/* 1. 평형·순방향 밴드 (2·3·4절, 그림 3-2) */
let b = M.bandCalc({ mat: "GaN", V: 0 });
near(b.Vbi, 3.29, 0.01, "GaN V_bi"); near(b.W * 1e7, 107, 1, "GaN W nm"); near(b.xp * 1e7, 101, 1, "p side 101 nm");
near(b.zp, 0.13, 0.005, "E_F − E_V p 0.13"); near(b.zn, -0.02, 0.005, "E_C − E_F n −0.02"); near(b.ni, 2e-10, 0.5e-10, "n_i ≈ 2e-10");
near(b.Ln * 1e4, 0.25, 0.01, "L_n 0.25 µm"); near(b.Lp * 1e4, 0.16, 0.01, "L_p 0.16 µm");
near(M.bandCalc({ mat: "GaAs", V: 0 }).Vbi, 1.4, 0.02, "GaAs V_bi");
near(M.bandVon({ mat: "GaN" }, 1), 3.0, 0.05, "GaN 1 A/cm² ≈ 3.0 V"); near(M.bandVon({ mat: "GaAs" }, 1), 1.1, 0.05, "GaAs 1 A/cm² ≈ 1.1 V");
b = M.bandCalc({ mat: "GaN", V: 2.9 });
near(b.barrier, 0.4, 0.02, "barrier at 2.9 V"); near(b.Jn / b.Jp, 260, 8, "J_n/J_p ≈ 260"); near(b.ratio, b.Jn / b.Jp, 1e-6 * b.ratio, "ratio field"); fin(M.bandCalc({ mat: "GaN", V: 0 }).ratio, "ratio at 0 V");
ok(M.bandCalc({ mat: "GaN", V: 2.95 }).J / M.bandCalc({ mat: "GaN", V: 2.95 - b.kT }).J > 2.7, "e-fold per kT");
ok(M.bandCalc({ mat: "GaN", V: 9 }).clamped, "clamped near V_bi");
for (const mat of ["GaN", "GaAs"]) for (const V of [0, 1, 3.4, 10, -1]) for (const NA of [1e16, 1e19]) for (const ND of [1e16, 1e19]) {
  const r = M.bandCalc({ mat, V, NA, ND });
  for (const k of ["Vbi", "W", "J", "barrier", "npEdge"]) fin(r[k], `band ${mat} ${V} ${k}`);
  ok(r.barrier > 0 && r.W > 0, "band barrier > 0");
  for (const x of [-1e-3, -r.xp / 2, 0, r.xn / 2, 1e-3]) { fin(r.Ec(x), "Ec"); fin(r.Efn(x), "Efn"); fin(r.Efp(x), "Efp"); }
}

/* 2. log I–V 분해 (5절) */
const LX1 = M.IDP.LX1;
near(M.idealV(0.35, LX1), 2.95, 0.002, "ideal LX1 350 mA 2.95 V");
let o = M.idealI(M.idealV(1e-7, LX1), LX1); ok(o.tun > o.rec && o.tun > o.sh, "100 nA tunneling dominates");
o = M.idealI(M.idealV(1e-5, LX1), LX1); ok(o.rec > o.tun, "10 µA recombination dominates");
near(M.idealN(M.idealV(1e-5, LX1), LX1), 2.05, 0.1, "n_loc 10 µA ≈ 2");
const n10 = M.idealN(M.idealV(1e-2, LX1), LX1); ok(n10 > 2.0 && n10 < 2.3, "n_loc 10 mA 2.0–2.2: " + n10);
near(M.idealV(1e-7, LX1), 1.9, 0.05, "tunnel/rec crossover ≈ 1.9 V");
const Ish = M.idealI(2, Object.assign({}, LX1, { Rsh: 1e6 })).I; ok(Ish > 1e-6 && Ish < 1e-5, "R_sh 1e6 → µA at 2 V: " + Ish);
ok(M.idealN(M.idealV(1e-2, Object.assign({}, LX1, { Rs: 3 })), Object.assign({}, LX1, { Rs: 3 })) > 2.6, "R_s 3 Ω raises n_loc");
const nTun = M.idealN(M.idealV(1e-8, LX1), LX1); near(nTun, 6.5, 0.6, "tunnel n_loc ≈ 6.5");
ok(M.idealV(0.01, LX1, 380) < M.idealV(0.01, LX1, 300) - 0.03, "hot: rec curve shifts left");
ok(Math.abs(M.idealV(1e-9, Object.assign({}, LX1, { Rsh: 1e12 }), 380) - M.idealV(1e-9, Object.assign({}, LX1, { Rsh: 1e12 }), 300)) < 0.05, "tunnel slope ~T independent");
const nGa = M.idealN(1.1, M.IDP.GaAs); ok(nGa > 1 && nGa < 1.3, "GaAs n≈1 region above 1 V: " + nGa);
for (const p of [LX1, M.IDP.GaAs]) for (const V of [-1, 0, 0.5, 2, 3.4, 10]) for (const T of [250, 400]) for (const Rs of [0, 3]) for (const Rsh of [1e5, 1e12]) {
  const q = Object.assign({}, p, { Rs, Rsh }), r = M.idealI(V, q, T); fin(r.I, "ideal I"); ok(r.I >= 0, "ideal I ≥ 0");
}

/* 3. LX-1 맞춤 (6절, LX 노트) */
const D = L.LX.diode;
near(D.Is, 1.23e-24, 0.01e-24, "I_s"); ok(D.nid === 2 && D.Rs === 0.5, "n, Rs");
for (const [I, V] of M.FIT_PTS) near(L.vf(I, D), V, 0.006, "LX table V @ " + I);
near(L.vf(0.35, D) - 0.35 * 0.5, 2.775, 0.001, "junction 2.775 V");
near(0.35 * 0.35 * 0.5, 0.061, 0.001, "I²Rs 61 mW"); near(0.35 * (2.95 - L.nm2eV(450)), 0.068, 0.001, "voltage loss 68 mW");
near(0.35 * 0.35 * 0.5 / (0.35 * (2.95 - L.nm2eV(450))), 0.90, 0.01, "90 % of loss is Rs");
let f = M.fitLSQ(M.fitData(25, 0)); near(f.n, 2, 1e-6, "LSQ n"); near(f.Rs, 0.5, 1e-6, "LSQ Rs"); near(f.Is / D.Is, 1, 1e-4, "LSQ Is");
f = M.fitLSQ(M.fitData(25, 0.003)); near(f.n, 2, 0.01, "noisy n within 0.3–0.5 %"); near(f.Rs, 0.502, 0.003, "noisy Rs 0.502"); ok(Math.abs(f.Is / D.Is - 1) < 0.25, "noisy Is ±25 %");
const ln = M.fitLine(M.fitDiffPts(M.fitData(25, 0)).filter((q) => q[0] > 0.05)); near(ln.slope, 0.5, 0.01, "IdV/dI slope = Rs"); near(ln.icpt, 0.051, 0.002, "intercept ≈ nkT/q");
near(M.fitIdVdI(0.35, 2, D.Is, 0.5), 2 * 8.617333e-5 * 298.15 + 0.175, 1e-4, "I dV/dI formula");
near(L.vf(1.5, D), 3.60, 0.005, "1.5 A 3.60 V"); near(L.nm2eV(450) / L.vf(1.5, D), 0.765, 0.002, "η_V 1.5 A 0.765");
near(L.vf(0.35, Object.assign({}, D, { Rs: 1.0 })), 3.125, 0.001, "Rs 1 Ω → 3.125 V"); near(L.nm2eV(450) / 3.125, 0.88, 0.003, "η_V 0.88");
for (const nn of [1, 4]) for (const lis of [-34, -14]) for (const Rs of [0, 2]) { const r = M.fitRms(M.FIT_PTS, nn, Math.pow(10, lis), Rs); fin(r, "fit rms"); }

/* 4. 다섯 LX 소자 (7절 표, 그림 3-6) */
const dv = Object.fromEntries(M.DEVS.map((d) => [d.id, d]));
const tab = { ir: [1.459, 1.38, 1.0, 1.90, 0.77], red: [1.984, 1.76, 0.35, 2.15, 0.92], grn: [2.339, 2.48, 0.35, 3.10, 0.75], blu: [2.755, 2.47, 0.35, 2.95, 0.93], uv: [4.509, 4.66, 0.10, 6.00, 0.75] };
for (const k in tab) {
  const d = dv[k], t = tab[k];
  near(d.hv, t[0], 0.001, k + " hν"); near(M.devV(d, 1e-3), t[1], 0.006, k + " V @ 1 mA"); near(M.devV(d, t[2]), t[3], 1e-6, k + " rated V");
  near(M.devSplit(d, t[2]).etaV, t[4], 0.006, k + " η_V");
}
near(M.devSplit(dv.grn, 0.35).ex, 0.52, 0.01, "green excess 0.52 V"); near(M.devSplit(dv.uv, 0.1).ir, 1.0, 1e-9, "UV IR 1 V");
near(dv.red.V0 - dv.red.hv, 0.17, 0.01, "red 0.17 V above"); near(dv.blu.V0 - dv.blu.hv, 0.195, 0.001, "blue 0.195 V above");
near(dv.blu.hv - M.devV(dv.blu, 1e-3), 0.28, 0.005, "LX-1 0.28 V below at 1 mA");
ok(M.devV(dv.grn, 1e-3) > dv.grn.hv, "green above diagonal at 1 mA");
for (const d of M.DEVS) for (const I of [0, 1e-4, 1.5]) { const s = M.devSplit(d, I); fin(s.V, "dev V"); fin(s.etaV, "dev ηV"); }

/* 5. 주입 효율 (8절) */
const ic = (k, x) => M.injCalc(Object.assign({}, M.INJ_PRE[k], x || {}));
near(ic("gaas").ratio, 9.8, 0.1, "GaAs ratio 9.8"); near(ic("gaas").eta, 0.91, 0.005, "GaAs η 0.91");
near(ic("gaasH").eta, 0.9997, 0.0001, "AlGaAs/GaAs η 0.9997");
near(ic("gan").ratio, 264, 3, "GaN homo ratio"); near(ic("gan").eta, 0.004, 0.0005, "GaN homo η 0.004");
near(ic("ganH").eta, 0.997, 0.001, "GaN + EBL η 0.997"); near(ic("ganH", { dE: 0.2 }).eta, 0.90, 0.005, "EBL 0.2 eV → 0.90");
ok(ic("ganH", { dE: 0.2, T: 358.15 }).eta < 0.9, "85 °C lower η");
near(Math.exp(0.15 / (8.617333e-5 * 298.15)), 340, 5, "0.15 eV ≈ 340×"); near(Math.exp(0.29 / (8.617333e-5 * 298.15)) / 1e4, 8, 0.1, "0.29 eV ≈ 8만 배");
for (const k in M.INJ_PRE) for (const NA of [1e16, 3.2e19]) for (const ND of [1e16, 3.2e19]) for (const dE of [0, 0.5]) for (const T of [298.15, 423.15]) for (const mr of [1, 100]) {
  const p = M.INJ_PRE[k], r = M.injCalc(Object.assign({}, p, { NA, ND, dE, T, mun: p.mup * mr })); in01(r.eta, "η_inj"); fin(r.ratio, "inj ratio");
}

/* 6. p-GaN (9절, LX 노트) */
let pg = M.pganP({ NA: 2e19 });
near(pg.p, 3.06e17, 0.05e17, "p ≈ 3.1e17"); near(pg.ion, 0.015, 0.001, "ionization 1.5 %");
const rho = M.pganRho(pg.p); near(rho, 2.0, 0.1, "ρ ≈ 2 Ω·cm"); near(M.PG.rhoN, 0.005, 0.0002, "n-GaN 0.005 Ω·cm"); near(rho / M.PG.rhoN, 400, 20, "≈ 400×");
near(rho / M.PG.t / 1e5, 1.4, 0.1, "sheet ≈ 1.4e5 Ω/□"); near(rho * 150e-7 / 8e-3 * 1000, 4, 0.5, "vertical ≈ 4 mΩ");
near(M.pganP({ NA: 2e19, T: 358.15 }).p, 6.7e17, 0.2e17, "85 °C p ≈ 6.7e17 (~2×)");
near(M.pganP({ NA: 2e19, act: 0.01 }).p, 3e16, 0.3e16, "1 % activation → 3e16");
near(M.pganP({ NA: 2e19, EA: 0.045 }).ion, 0.27, 0.01, "E_A 0.045 → 27 %");
ok(M.pganP({ NA: 2e19, Ncomp: 2e18 }).p < 0.2 * pg.p, "compensation reduces p strongly");
for (const NA of [1e18, 3.2e20]) for (const EA of [0.05, 0.3]) for (const act of [1e-3, 1]) for (const Nc of [0, 1e19]) for (const T of [233.15, 423.15]) {
  const r = M.pganP({ NA, EA, act, Ncomp: Nc, T }); fin(r.p, "pgan p"); ok(r.p >= 0 && r.p <= NA, "p ≤ N_A"); in01(r.ion, "ionization");
}

/* 7. 전압 효율·열 펌핑 (10절, 퀴즈 6) */
let v = M.veffAt(0.01); near(v.V, 2.60, 0.005, "10 mA 2.60 V"); near(v.etaV, 1.06, 0.005, "10 mA η_V 1.06"); near(v.wpe, 0.82, 0.005, "10 mA WPE 0.82"); near(v.eqe, 0.77, 0.005, "10 mA EQE 0.77");
ok(v.heat > 0 && v.pump > 0, "10 mA pumps heat but net heat > 0");
v = M.veffAt(0.35); near(v.etaV, 0.934, 0.001, "350 mA η_V"); near(v.wpe, 0.609, 0.001, "350 mA WPE"); ok(v.pump === 0, "no pumping at 350 mA");
near(M.veffCross(25), 0.095, 0.002, "crossing ≈ 95 mA"); ok(M.veffCross(85) > 0.15, "85 °C crossing larger");
v = M.veffAt(1e-6); ok(v.etaV > 1.2 && v.wpe < 0.1, "1 µA η_V > 1.2, WPE collapses");
near(L.lxPoint(0.35, { T: 85 }).V, 2.83, 1e-6, "85 °C 2.83 V");
for (const I of [0, 1e-9, 1e-6, 1e-3, 0.35, 1.5]) for (const T of [25, 125]) {
  const r = M.veffAt(I, T); for (const k of ["V", "etaV", "wpe", "eqe", "pump", "heat"]) fin(r[k], `veff ${k} I=${I}`);
  in01(r.wpe, "WPE"); in01(r.eqe, "EQE"); ok(r.heat >= 0, "net heat ≥ 0"); ok(r.etaV >= 0 && r.etaV < 2, "η_V bounded (may exceed 1)");
}

/* 8. V_F 온도계 (11절, LX 노트, 퀴즈 7) */
near(M.tjSense(1e-3, 25), 2.474, 0.001, "1 mA 25 °C 2.474"); near(M.tjSense(1e-3, 85), 2.354, 0.001, "1 mA 85 °C 2.354"); near(M.tjSense(1e-3, 75), 2.374, 0.001, "quiz 7 75 °C");
let s = M.tjSteady(0.35, 83.7); near(s.T, 85, 0.1, "T_j ≈ 85"); near(s.heat, 0.43, 0.005, "heat 0.43 W"); near(s.heat * 3.0, 1.3, 0.05, "ΔT 1.3 K");
near(M.tjSteady(1.5, 83.7).T, 94, 0.5, "1.5 A ≈ 94 °C");
near(M.tjMeasure({ I: 0.35, Tsp: 83.7, Is: 1e-3, td: 1e-5 }).err, -0.01, 0.01, "10 µs error");
near(M.tjMeasure({ I: 0.35, Tsp: 83.7, Is: 1e-3, td: 1e-3 }).err, -0.8, 0.05, "1 ms error");
near(M.tjMeasure({ I: 0.35, Tsp: 83.7, Is: 1e-3, td: 1e-2 }).err, -1.29, 0.05, "10 ms error");
near(0.001 / 0.002, 0.5, 1e-12, "±1 mV → ±0.5 K"); near(12 * 2.83, 34.0, 0.05, "string 34.0 V");
for (const I of [0.05, 1.5]) for (const Tsp of [25, 100]) for (const td of [1e-6, 1e-2]) for (const Is of [1e-4, 1e-2]) {
  const r = M.tjMeasure({ I, Tsp, td, Is, noise: 0.001 }); for (const k of ["Tss", "Tm", "err", "Vm"]) fin(r[k], "tj " + k); ok(r.Tss >= Tsp, "T_j ≥ T_sp");
}

/* 9. 역방향·ESD (12절, 퀴즈 9) */
near(M.revI(-5) * 1e9, 6, 1.5, "−5 V ≈ 6 nA"); ok(M.revI(-25) > 3 * M.revI(-5) * 1.0 && M.revI(-30) > 1e-3, "multiplication near 25–30 V");
const r5 = M.revI(-5, { xt: 100 }) / M.revI(-5), r53 = M.revI(-5, { xt: 1000 }) / M.revI(-5); ok(r5 > 10 && r53 < 1000, "tunnel 10²–10³ → tens–hundreds×: " + r5 + " " + r53);
let e = M.esdHBM(2000, "rev", false); near(e.Ipk, 1.33, 0.005, "Ipk 1.33 A"); near(e.tau, 150e-9, 1e-12, "τ 150 ns"); near(e.Q, 0.2e-6, 1e-12, "Q 0.2 µC");
near(e.Etot, 0.2e-3, 1e-9, "½CV² 0.2 mJ"); near(e.Vc, 37, 0.5, "clamp ≈ 37 V"); near(e.Eled * 1e6, 7, 0.5, "≈ 7 µJ");
ok(M.esdHBM(2000, "rev", true).Eled === 0, "zener → 0"); near(M.esdHBM(2000, "fwd", false).Eled * 1e6, 0.7, 0.05, "fwd ≈ 0.7 µJ"); near(M.esdHBM(2000, "fwd", false).Vc, 3.5, 0.05, "fwd ≈ 3.5 V");
for (const V of [0, -1e-3, -5, -59, -60, -100]) for (const Vbr of [10, 60]) for (const xt of [0, 1e4]) { const r = M.revI(V, { Vbr, xt }); fin(r, "revI"); ok(r >= 0, "revI ≥ 0"); }
for (const Ve of [100, 8000]) for (const dir of ["rev", "fwd"]) for (const z of [false, true]) { const r = M.esdHBM(Ve, dir, z); fin(r.Eled, "esd E"); ok(r.Eled <= r.Etot, "E_led ≤ ½CV²"); }

console.log(`junction-sims: ${n} checks passed`);
