#!/usr/bin/env node
/* Copyright (c) 2026 geniuskey and LEDBook contributors. MIT.
   6장 이종 구조와 양자 우물(chapters/quantum.html) 시뮬레이터 회귀 검사.
   장 스크립트의 /* model:<이름> *\/ 블록을 잘라 node:vm에서 돌리고, 본문·해볼 것·LX 노트·그림·퀴즈가 인용한 수치와
   극단 입력(슬라이더 끝에서 NaN·음수·무한·효율 > 1 없음), 무한·유한 우물 극한, 수치 고윳값 수렴을 확인한다. 외부 패키지 없음. */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const { M } = models("quantum", ["mat", "dh", "fw", "fd", "ebl", "mqw", "qd"],
  ["QM", "egIn", "egAl", "offsets", "dhModel", "infWell", "finiteWell", "fwTrans", "fdLowest", "polField", "tiltWell", "lxPeak", "BGR", "eblLeak", "mqwHoles", "qdEnergy"]);
let n = 0;
const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t} ± ${tol}`);
const fin = (v, m) => ok(Number.isFinite(v), m + " finite: " + v);

/* 1. 재료·띠 엇갈림 */
const o = M.offsets(0.16), kT25 = M.QM.kB * 298.15;
near(o.Eg, 2.808, 0.001, "In0.16 bulk gap"); near(M.QM.hc / o.Eg, 441.6, 0.1, "bulk 441.6 nm (= 5장)");
near(o.dEg, 0.612, 0.001, "ΔEg"); near(o.dEc, 0.429, 0.001, "ΔEc"); near(o.dEv, 0.184, 0.001, "ΔEv");
near(o.dEc / kT25, 16.7, 0.1, "ΔEc/kT ≈ 17"); near(o.dEv / kT25, 7.15, 0.05, "ΔEv/kT ≈ 7.1"); near(0.184 / 0.0257, 7.2, 0.05, "quiz 1 arithmetic");
near(M.egAl(0.2), 3.828, 0.001, "Al0.2 gap"); near(0.7 * (M.egAl(0.2) - M.QM.EgGaN), 0.286, 0.001, "EBL ΔEc 0.286");
near(0.3 * (M.egAl(0.2) - M.QM.EgGaN), 0.122, 0.001, "EBL ΔEv 0.122");
near(0.4 * o.dEg, 0.245, 0.001, "rc 0.6 hole barrier 0.24"); near(0.2 * o.dEg, 0.122, 0.001, "rc 0.8 hole barrier 0.12");
ok(M.egIn(0) === 3.42 && Math.abs(M.egIn(1) - 0.77) < 1e-12 && M.egAl(1) === 6.1, "egIn/egAl ends = CONTRIBUTING");
ok(M.QM.bIn === 1.4 && M.QM.bAl === 0.8, "bowing = CONTRIBUTING");

/* 2. 가둠 두께(ABC) */
const dh = (J, d) => M.dhModel(J, d);
near(dh(0.1, 200).iqe, 0.303, 0.002, "homo 200 nm @0.1"); near(dh(0.1, 3).iqe, 0.845, 0.002, "QW 3 nm @0.1");
near(dh(0.1, 200).n, 2.17e16, 0.02e16, "n homo @0.1"); near(dh(0.1, 3).n, 2.96e17, 0.02e17, "n QW @0.1");
near(dh(43.75, 3).iqe, 0.767, 0.001, "QW @ rated = LX IQE"); near(dh(43.75, 3).n, 5.91e18, 0.02e18, "n @ rated");
near(dh(43.75, 50).iqe, 0.901, 0.002, "DH 50 @ rated"); near(dh(43.75, 15).iqe, 0.864, 0.002, "15 nm @ rated (LX note)");
near(dh(43.75, 15).n, 2.80e18, 0.03e18, "15 nm n (LX note)");
for (const J of [0, 0.1, 200]) for (const d of [3, 200]) { const r = dh(J, d); ok(r.iqe >= 0 && r.iqe <= 1 && Number.isFinite(r.n), "dh range " + J + " " + d); }

/* 3. 유한 우물 */
const fw3 = M.fwTrans(0.16, 3);
ok(fw3.e.E.length === 2 && fw3.h.E.length === 3, "bound states e2 / hh3");
near(fw3.e1, 0.0976, 0.0005, "e1 98 meV"); near(fw3.e.E[1], 0.347, 0.001, "e2 347 meV");
near(fw3.h1, 0.0243, 0.0003, "hh1 24.3 meV"); near(fw3.h.E[1], 0.093, 0.001, "hh2"); near(fw3.h.E[2], 0.181, 0.001, "hh3");
near(M.infWell(3, 0.2, 1), 0.209, 0.001, "infinite well e1 209 meV");
near(fw3.e1 + fw3.h1, 0.122, 0.001, "confinement 0.122 eV"); near(fw3.E, 2.930, 0.001, "flat transition"); near(fw3.lam, 423.2, 0.1, "flat 423.2 nm");
near(fw3.e.u0, 2.25, 0.01, "u0 electron"); near(fw3.h.u0, 3.29, 0.01, "u0 hole");
near(M.fwTrans(0.16, 10).lam, 438.8, 0.3, "L 10 nm → 439"); near(M.fwTrans(0.16, 1).e1, 0.287, 0.002, "L 1 nm e1 ≈ 0.29");
near(M.fwTrans(0.16, 2).lam, 411.9, 0.2, "flat 2 nm"); near(M.fwTrans(0.16, 4).lam, 429.2, 0.2, "flat 4 nm");
// 무한 장벽 극한: V0 → ∞에서 유한 우물 → ħ²π²n²/2mL²
for (const nn of [1, 2, 3]) near(M.finiteWell(3, 1e6, 0.2).E[nn - 1] / M.infWell(3, 0.2, nn), 1, 0.003, "infinite limit n=" + nn);
ok(M.finiteWell(3, 0.44, 0.2).E[0] < M.infWell(3, 0.2, 1), "finite < infinite");
ok(M.finiteWell(0.2, 0.001, 0.2).E.length === 1, "always one bound state");
for (const L of [1, 10]) for (const x of [0.04, 0.35]) { const r = M.fwTrans(x, L); ok(r.e.E.length >= 1 && r.h.E.length >= 1 && r.lam > 300 && r.lam < 900, "fw range " + L + " " + x); }
ok(M.finiteWell(0, 0.4, 0.2).E.length === 0 && M.finiteWell(3, 0, 0.2).E.length === 0, "degenerate inputs");
// 개수 공식 ⌈2u0/π⌉
for (const L of [1, 3, 6, 10]) { const r = M.finiteWell(L, o.dEc, 0.2); ok(r.E.length === Math.ceil(2 * r.u0 / Math.PI), "count formula L=" + L); }

/* 4. 수치 솔버: 전계 0에서 초월 방정식과 일치, 격자 수렴 */
const t0 = M.tiltWell({ x: 0.16, Lw: 3, F: 0 });
near(t0.E, fw3.E, 1e-4, "FD = transcendental (0.1 meV)"); near(t0.ov2, 0.986, 0.002, "flat overlap 0.99");
near(M.tiltWell({ x: 0.16, Lw: 3, F: 0, Lb: 40 }).Ee - (M.QM.EgGaN - o.dEc), fw3.e1, 1e-4, "FD e1 wide barrier");
const conv = [0.05, 0.025, 0.0125].map((dz) => M.lxPeak(0.35, { dz }).lam);
ok(Math.abs(conv[0] - conv[1]) < 0.05 && Math.abs(conv[1] - conv[2]) < 0.02, "grid convergence " + conv);
// 3중대각 고윳값: 무한 우물(벽 밖 큰 V)과 비교
{ const N = 600, dz = 6 / N, V = []; for (let i = 0; i < N; i++) { const z = -3 + (i + 0.5) * dz; V.push(Math.abs(z) < 1.5 ? 0 : 1e4); } near(M.fdLowest(V, dz, 0.2).E / M.infWell(3, 0.2, 1), 1, 0.01, "FD infinite well"); }

/* 5. 분극과 QCSE */
const p0 = M.polField(0.16, 0, 3, 12);
near(p0.sig, 1.219e13, 0.005e13, "σ/q 1.22e13"); near(p0.F0, 2.12, 0.01, "F0 2.1 MV/cm"); near(p0.Fw, 1.70, 0.01, "Fw 1.70"); near(p0.Fb, 0.42, 0.01, "Fb 0.42");
near(p0.Fw * 0.1 * 3, 0.51, 0.01, "potential drop 0.51 eV"); ok(p0.Fw * 0.1 * 3 > o.dEc, "drop > well depth");
const tq = M.tiltWell({ x: 0.16, Lw: 3, F: p0.Fw });
near(tq.lam, 452.0, 0.2, "unscreened 452 nm"); near(tq.E, 2.743, 0.001, "unscreened 2.743 eV"); near(tq.ov2, 0.124, 0.003, "Γ² 0.12");
near(tq.sep, 1.96, 0.05, "e-h separation ≈ 2.0 nm"); ok(tq.sep > 0, "electron on p side");
near(t0.ov2 / tq.ov2, 7.95, 0.3, "≈ 1/8");
const tw = (L) => M.tiltWell({ x: 0.16, Lw: L, F: M.polField(0.16, 0, L, 12).Fw });
near(tw(2).lam, 425.7, 0.3, "c 2 nm 426"); near(tw(2).ov2, 0.397, 0.01, "Γ² 2 nm"); near(tw(4).lam, 476.4, 0.3, "c 4 nm 476"); near(tw(4).ov2, 0.023, 0.003, "Γ² 4 nm");
near(tw(5).lam, 500.3, 1, "c 5 nm ≈ 500");
near(M.tiltWell({ x: 0.16, Lw: 4, F: 1.70 }).lam, 481.8, 0.5, "quiz 5 / note at fixed 1.70 ≈ 482"); near(M.tiltWell({ x: 0.16, Lw: 4, F: 1.70 }).ov2, 0.018, 0.002, "Γ² 4 nm fixed field");
near(M.tiltWell({ x: 0.28, Lw: 3, F: 3 }).ov2, 0.05, 0.005, "green Γ² ≈ 0.05");
near(M.polField(0.16, 30, 3, 12).Fw, 0.73, 0.01, "30° field"); near(M.tiltWell({ x: 0.16, Lw: 3, F: M.polField(0.16, 30, 3, 12).Fw }).ov2, 0.51, 0.01, "30° Γ²");
near(M.polField(1, 58, 3, 12).ang, -0.232, 0.002, "(11-22) ratio"); near(M.polField(1, 75, 3, 12).ang, -0.224, 0.002, "(20-21) ratio");
near(M.polField(0.16, 58, 3, 12).Fw, -0.39, 0.01, "58° reversed"); near(M.tiltWell({ x: 0.16, Lw: 3, F: M.polField(0.16, 58, 3, 12).Fw }).ov2, 0.78, 0.01, "58° Γ²");
ok(M.tiltWell({ x: 0.16, Lw: 3, F: -0.4 }).sep < 0, "reversed field → electron n side");
ok(M.polField(0.16, 45, 3, 12).Fw === 0 && M.polField(0.16, 90, 3, 12).Fw === 0, "45° and 90° zero");
for (const F of [0, 3]) for (const L of [1.5, 6]) for (const x of [0.05, 0.3]) { const r = M.tiltWell({ x, Lw: L, F, dz: 0.05 }); ok(Number.isFinite(r.E) && r.ov2 >= 0 && r.ov2 <= 1.0001 && r.lam > 300 && r.lam < 1500, "tilt range " + [F, L, x]); }
for (const L of [1, 6]) for (const th of [0, 90]) { const r = M.tiltWell({ x: 0.35, Lw: L, F: M.polField(0.35, th, L, 12).Fw, dz: 0.05 }); fin(r.lam, "width/pol extreme"); }

/* 6. 차폐 + BGR: LX 표의 10 mA → 350 mA 약 3 nm */
const pk = (I, op) => M.lxPeak(I, op);
const l10 = pk(0.01).lam, l350 = pk(0.35).lam, l1500 = pk(1.5).lam;
near(l350, 450.0, 0.05, "350 mA = LX 450.0 nm"); near(l10, 453.0, 0.1, "10 mA 453.0"); near(l10 - l350, 3.0, 0.05, "blue shift 3.0 nm"); near(l1500, 446.6, 0.1, "1.5 A");
near(M.QM.hc / 2.755, 450.0, 0.05, "2.755 eV = 450.0 nm"); near(pk(0.35).E, 2.755, 0.001, "E 350");
near(pk(0.01).ns, 3.3e11, 0.05e11, "ns 10 mA"); near(pk(0.35).ns, 1.77e12, 0.03e12, "ns 350 mA");
near(pk(0.35).ov2, 0.169, 0.004, "Γ² 350 ≈ 0.17"); near(pk(0.01).ov2, 0.132, 0.004, "Γ² 10 ≈ 0.13"); near(1 - pk(0.01).ov2 / pk(0.35).ov2, 0.22, 0.03, "10 mA ~20 % smaller");
near(t0.ov2 / pk(0.35).ov2, 5.8, 0.3, "B ×6 without polarization"); near(2e-11 * t0.ov2 / pk(0.35).ov2, 1.2e-10, 0.08e-10, "B flat ≈ 1.2e-10");
const sOnly = pk(0.35, { noBGR: true });
near(sOnly.lam, 446.3, 0.2, "ladder screened 446.3"); near(sOnly.E - tq.E, 0.035, 0.001, "screen +0.035"); near(pk(0.35).bgr, 0.023, 0.001, "BGR 0.023"); near(sOnly.E, 2.778, 0.001, "screened 2.778");
near(M.BGR.K, 1.26e-8, 1e-12, "K in prose"); near(M.polField(1, 0, 3, 0).sig, 7.62e13, 1e9, "σ coefficient in prose");
near(tq.E - fw3.E, -0.187, 0.001, "QCSE −0.187");
near(pk(0.01, { noBGR: true }).lam - sOnly.lam, 4.6, 0.2, "screening only 4.6 nm");
ok(pk(0.35, { noScreen: true }).lam > pk(0.01, { noScreen: true }).lam, "BGR only → red with current");
near(450 + 0.04 * 60, 452.4, 1e-9, "LX 85 °C λ");
for (const I of [0, 1e-3, 1.5, 3]) { const r = pk(I, { dz: 0.05 }); ok(Number.isFinite(r.lam) && r.ov2 > 0 && r.ov2 <= 1, "lxPeak range " + I); }

/* 7. 전자 차단층 */
const eb = (al, T, pol, I) => M.eblLeak({ al, T, pol, J: (I == null ? 0.35 : I) / 0.008 });
near(eb(0.2, 25).phi, 0.477, 0.002, "φ 0.477"); near(eb(0.2, 25, false).phi, 0.617, 0.002, "φ no pol 0.617"); near(eb(0.2, 25).dEcE, 0.286, 0.001, "EBL ΔEc in model");
near(eb(0.2, 25).leak, 1.14e-3, 0.04e-3, "leak 0.11 % @25"); near(eb(0.2, 85).leak, 0.030, 0.001, "leak 3.0 % @85");
near(eb(0, 25).leak, 0.28, 0.01, "no EBL 28 %"); ok(eb(0, 85).leak > 0.8, "no EBL 85 °C majority");
near(eb(0.1, 25).leak, 0.0239, 0.001, "Al 0.1 2.4 %"); near(eb(0.1, 25).phi, 0.398, 0.001, "φ Al 0.1 0.398"); near(eb(0.2, 25).phi - eb(0.1, 25).phi, 0.078, 0.002, "Δφ 0.08");
ok(eb(0.2, 25, false).leak < 1e-5, "no pol → ~0"); near(eb(0.2, 25).vR, 6.0e6, 0.1e6, "vR 6e6 cm/s");
near(Math.exp(0.08 / kT25), 22.4, 0.5, "quiz 7 ×20");
for (const al of [0, 0.3]) for (const T of [-40, 150]) for (const I of [0, 1e-3, 1.5]) { const r = eb(al, T, true, I); ok(r.leak >= 0 && r.leak <= 1 && r.inj >= 0 && r.inj <= 1 && Number.isFinite(r.phi), "ebl range " + [al, T, I]); }
ok(eb(0.2, 85).leak > eb(0.2, 25).leak && eb(0.3, 25).leak < eb(0.2, 25).leak, "monotone T and Al");

/* 8. MQW 정공 분포 */
const mq = (op) => M.mqwHoles(Object.assign({ N: 5, phi: 0.36, T: 25, I: 0.35 }, op));
const m0 = mq({});
near(m0.pside, 0.956, 0.002, "p-side 95.6 %"); near(m0.deff, 3.27, 0.05, "d_eff 3.3 nm"); near(m0.tau, 6.5e-9, 0.1e-9, "τ 6.5 ns"); near(m0.et, 0.048, 0.003, "e·τ ≈ 0.05");
near(m0.f[3], 0.042, 0.002, "QW4 4.2 %"); near(m0.f[2], 0.002, 0.001, "QW3 0.2 %"); ok(m0.f[0] < 5e-4 && m0.f[1] < 5e-4, "QW1-2 ≈ 0");
const m85 = mq({ T: 85 }); near(m85.pside, 0.707, 0.005, "85 °C 71 %"); near(m85.deff, 5.5, 0.1, "85 °C 5.5 nm");
const mlow = mq({ phi: o.dEv - fw3.h1 }); near(o.dEv - fw3.h1, 0.159, 0.001, "barrier − hh1"); near(mlow.deff, 12.2, 0.3, "flat-ish ≈ 12 nm"); ok(mlow.lost > 0.5, "many holes lost");
ok(Math.abs(mq({ N: 8 }).deff - m0.deff) < 0.1, "8 wells same d_eff");
for (const N of [1, 8]) for (const phi of [0.1, 0.5]) for (const T of [-40, 150]) for (const I of [1e-3, 1.5]) {
  const r = mq({ N, phi, T, I }), s = r.f.reduce((a, b) => a + b, 0);
  ok(Math.abs(s - 1) < 1e-9 && r.f.every((v) => v >= 0) && r.deff >= 3 - 1e-9 && r.deff <= 3 * N + 1e-9 && r.lost >= 0 && r.lost <= 1, "mqw range " + [N, phi, T, I]);
}

/* 9. 양자점 */
near(M.qdEnergy(0.16, 5).lam, 435.2, 0.1, "QD 5 nm"); near(M.qdEnergy(0.16, 3).lam, 416.6, 0.1, "QD 3 nm"); near(M.qdEnergy(0.16, 2).lam, 381.7, 0.3, "QD 2 nm ≈ 382");

console.log(`quantum-sims: ${n} checks passed`);
