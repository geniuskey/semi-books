#!/usr/bin/env node
/* 5장 화합물 반도체와 밴드갭 공학(chapters/materials.html) 시뮬레이터 회귀 검사.
   장 스크립트의 /* model:<이름> *\/ 블록을 잘라 LD.led 문맥에서 실행하고, 본문·LX 노트·해볼 것·퀴즈가 인용하는 수치와
   입력 끝값(조성 0·1, 극단 온도·파장)에서의 유한성을 확인한다. 외부 패키지 없음. */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const { M } = models("materials", ["data", "ek", "xtal", "strain", "agip", "gap", "sub", "pick"], [
  "MAT", "ALLOY", "alloyAt", "xForE", "solveX", "mismatch", "QW", "qwShift", "inganQW", "VAL", "ekIQE", "ekRatio", "ekGap",
  "xtal", "xtalDensity", "CA_IDEAL", "strainOf", "hcMB", "agipAt", "AGIP_XC", "fGamma", "LXA", "gapAt", "gapBest", "lmPerW", "inganIQE",
  "SUBS", "subAt", "pickFor", "pickRange",
]);
let n = 0;
const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const fin = (v, m) => ok(Number.isFinite(v), `${m}: ${v}`);
const HC = 1239.84198, eV = (l) => HC / l;

/* 1. 왜 Si는 못 빛나는가 */
near(M.ekIQE("Si", 1e17, 1e-6).iqe, 0.001, 2e-5, "Si IQE 0.1 %");
near(M.ekIQE("Si", 1e17, 1e-6).taur, 1e-3, 1e-12, "Si τr 1 ms");
near(M.ekIQE("GaAs", 1e17, 1e-6).iqe, 0.952, 0.001, "GaAs IQE 95 %");
near(M.ekIQE("GaAs", 1e17, 1e-6).taur, 5e-8, 1e-15, "GaAs τr 50 ns");
near(M.ekIQE("Si", 1e17, 1e-4).iqe, 0.091, 0.001, "Si τnr 1e-4 → 9 %");
near(M.ekIQE("GaAs", 1e17, 1e-8).iqe, 0.167, 0.001, "GaAs τnr 10 ns → 17 %");
near(M.ekRatio("Si"), 0.0017, 0.0001, "photon k ratio");
near(M.VAL.Ge.G - M.VAL.Ge.L, 0.14, 1e-9, "Ge Γ−L 0.14");
ok(!M.ekGap("Si").dir && M.ekGap("GaAs").dir && !M.ekGap("GaP").dir && !M.ekGap("Ge").dir && M.ekGap("InGaN").dir, "direct/indirect");
for (const m of Object.keys(M.VAL)) for (const [nn, t] of [[1e15, 1e-9], [1e19, 1e-4], [0, 1e-6], [1e17, 0]]) { const r = M.ekIQE(m, nn, t); ok(r.iqe >= 0 && r.iqe <= 1 && !Number.isNaN(r.taur), "ekIQE range " + m); }

/* 2. 결정 구조 */
const zb = M.xtal("zb", 5.653), wz = M.xtal("wz", 3.189, 5.185, 0.377);
near(zb.bond, 2.448, 0.001, "GaAs bond"); near(wz.bond, 1.955, 0.001, "GaN bond (uc)");
ok(zb.bonds.length > 10 && wz.bonds.length > 10, "bonds found");
near(M.xtalDensity("zb", 5.653) / 1e22, 4.43, 0.01, "GaAs density");
near(M.xtalDensity("wz", 3.189, 5.185) / 1e22, 8.76, 0.01, "GaN density");
near(M.CA_IDEAL, 1.633, 0.001, "ideal c/a"); near(5.185 / 3.189, 1.626, 0.001, "GaN c/a"); near(4.982 / 3.112, 1.601, 0.001, "AlN c/a");
for (const m of ["GaN", "AlN", "InN"]) { const s = M.xtal("wz", M.MAT[m].a, M.MAT[m].c, M.MAT[m].u); ok(s.atoms.every((a) => a.p.every(Number.isFinite)), "xtal finite " + m); }

/* 3·4. 지도와 조성 계산 */
const in16 = M.alloyAt("ingan", 0.16);
near(in16.Eg, 2.808, 0.001, "In0.16 Eg"); near(in16.lam, 441.6, 0.1, "In0.16 λ"); near(in16.a, 3.246, 0.001, "In0.16 a");
near(M.mismatch(in16.a, 3.189), 0.0179, 0.0002, "In0.16 mismatch");
near(M.xForE("ingan", eV(450)), 0.175, 0.001, "bulk x for 450 nm");
near(M.QW.d1, -0.0526, 0.0005, "LX-1 QW net shift"); near(M.QW.d2, -0.0564, 0.0005, "LX-G QW net shift");
near(M.solveX(M.inganQW, eV(450)), 0.16, 1e-6, "QW x for 450"); near(M.solveX(M.inganQW, eV(530)), 0.28, 1e-6, "QW x for 530");
near(M.alloyAt("ingan", 0.28).Eg, 2.396, 0.001, "In0.28 Eg"); near(M.alloyAt("ingan", 0.28).lam, 517.5, 0.2, "In0.28 λ");
near(M.xForE("ingan", eV(450), { b: 2.5 }), 0.138, 0.002, "b = 2.5 → x ≈ 0.14");
near(M.alloyAt("ingan", 0.5).G - M.alloyAt("ingan", 0.5, { b: 0 }).G, -0.35, 1e-9, "bowing at x = 0.5");
near(M.xForE("algan", eV(275)), 0.48, 0.002, "AlGaN 275 nm"); near(M.alloyAt("algan", 0.2).Eg, 3.828, 0.001, "EBL Eg");
near(M.alloyAt("algan", 0.2).Eg - 3.42, 0.41, 0.01, "EBL ΔEg");
const xcAs = M.solveX((x) => M.alloyAt("algaas", x).G - M.alloyAt("algaas", x).X, 0);
near(xcAs, 0.45, 0.002, "AlGaAs crossover x"); near(M.alloyAt("algaas", xcAs).Eg, 1.985, 0.002, "AlGaAs crossover E");
const xcP = M.solveX((x) => M.alloyAt("gaasp", x).G - M.alloyAt("gaasp", x).X, 0);
near(xcP, 0.47, 0.01, "GaAsP crossover y"); near(M.alloyAt("gaasp", xcP).Eg, 1.99, 0.02, "GaAsP crossover E");
near((eV(625) - 1.91) / 0.61, 0.12, 0.005, "LX-R Al"); near((eV(850) - 1.424) / 1.247, 0.03, 0.005, "LX-IR Al");
for (const k of Object.keys(M.ALLOY)) for (const x of [0, 1, -0.1, 1.1, 0.5]) { const s = M.alloyAt(k, x); fin(s.Eg, "Eg " + k + x); fin(s.a, "a " + k + x); ok(s.Eg > 0, "Eg > 0 " + k); }
ok(Number.isNaN(M.xForE("ingan", 10)) && Number.isNaN(M.xForE("algaas", 0.5)), "out of range → NaN");
for (const l of [210, 300, 450, 600, 900]) for (const k of ["ingan", "algan", "algaas", "algainp", "gaasp"]) { const x = M.xForE(k, eV(l)); ok(Number.isNaN(x) || (x >= 0 && x <= 1), "xForE in [0,1]"); }
for (const x of [0, 1e-6, 0.5, 1]) fin(M.qwShift(x), "qwShift " + x);

/* 5. 변형·임계 두께·분극 */
const s16 = M.strainOf("ingan", 0.16);
near(s16.hc, 23.3, 0.3, "h_c In0.16"); ok(s16.hc > 3 * 5, "3 nm wells coherent");
near(s16.ppz, 0.0252, 0.0003, "Ppz In0.16"); near(s16.dP, 0.0247, 0.0003, "ΔP In0.16");
near(s16.sheetTh / 1e13, 1.54, 0.02, "theory sheet charge 1.5e13"); near(s16.sheet / 1e13, 1.22, 0.005, "sheet = 6장 7.62e13·x = 1.22e13");
near(s16.sheet / s16.sheetTh, 0.79, 0.01, "fit ~20 % below theory"); near(s16.field, 2.21, 0.01, "isolated well field ≈ 2.2 MV/cm");
{ const Q = models("quantum", ["mat", "dh", "fw", "fd"], ["polField"]).M; near(s16.sheet, Q.polField(0.16, 0).sig, 1e8, "6장 polField와 같은 σ/q"); }
near(M.strainOf("ingan", 0.28).hc, 11.4, 0.3, "h_c In0.28"); near(M.mismatch(M.alloyAt("ingan", 0.28).a, 3.189), 0.0313, 0.0003, "f In0.28");
const s20 = M.strainOf("algan", 0.2);
near(s20.f, -0.0048, 0.0001, "EBL mismatch"); near(s20.hc, 113, 2, "EBL h_c"); ok(s20.sigma > 0, "EBL tensile");
near(M.strainOf("ingaas", 0.2).hc, 34, 1, "InGaAs h_c");
ok(M.hcMB(0, 0.3, 0.2) === Infinity, "f = 0 → ∞");
for (const sy of ["ingan", "algan", "ingaas"]) for (const x of [0, 0.005, 0.5, 1]) { const r = M.strainOf(sy, x); ok(r.hc > 0 && !Number.isNaN(r.hc) && Number.isFinite(r.sigma), "strain finite " + sy + x); }

/* 6. AlGaInP */
near(M.AGIP_XC, 0.59, 0.005, "crossover x"); near(M.agipAt(M.AGIP_XC).EG, 2.27, 0.005, "crossover E"); near(HC / M.agipAt(M.AGIP_XC).EG, 546, 1, "crossover λ");
const x590 = (eV(590) - 1.91) / 0.61;
near(x590, 0.31, 0.005, "590 nm Al"); near(M.agipAt(x590, 25).fG, 0.91, 0.005, "fΓ 590 nm 25 °C"); near(M.agipAt(x590, 85).fG, 0.81, 0.006, "fΓ 590 nm 85 °C");
ok(M.agipAt((eV(625) - 1.91) / 0.61).fG > 0.995, "LX-R fΓ ≈ 1");
near(M.agipAt(0.5).dE, 0.045, 0.001, "ΔE at x = 0.5"); ok(M.agipAt(0.5).fG > 0.2 && M.agipAt(0.5).fG < 0.25, "fΓ 0.2s at x = 0.5");
near(M.agipAt(0.12).dE, 0.23, 0.005, "ΔE at red");
const aL = (y, x) => (1 - y) * ((1 - x) * 5.451 + x * 5.467) + y * 5.869;
near(M.mismatch(aL(0.48, 0.12), 5.653), 0, 5e-4, "In 0.48 matched"); near((5.653 - 5.451) / (5.869 - 5.451), 0.48, 0.005, "GaInP matched In");
for (const x of [0, 1]) for (const T of [-40, 150]) { const a = M.agipAt(x, T); ok(a.fG >= 0 && a.fG <= 1, "fΓ range"); }

/* 7. 녹색 공백 */
const lx = Object.fromEntries(M.LXA.map((a) => [a.n, a]));
for (const a of M.LXA) near(M.gapBest(a.l).eqe, a.e, 0.001, "anchor " + a.n);
near(M.gapBest(275).wpe, 0.030, 0.001, "LX-UV WPE"); near(M.gapBest(450).wpe, 0.609, 0.001, "LX-1 WPE");
near(M.gapBest(530).wpe, 0.226, 0.002, "LX-G WPE"); near(M.gapBest(625).wpe, 0.415, 0.002, "LX-R WPE"); near(M.gapBest(850).wpe, 0.384, 0.002, "LX-IR WPE");
near(M.gapBest(530).V, 3.10, 0.002, "LX-G V"); near(M.gapBest(625).V, 2.15, 0.002, "LX-R V");
near(M.lmPerW(530, M.gapBest(530).wpe, 30), 128, 2, "530 lm/W"); near(M.lmPerW(625, M.gapBest(625).wpe, 18), 90, 2, "625 lm/W"); near(M.lmPerW(450, M.gapBest(450).wpe, 20), 15.5, 0.5, "450 lm/W");
near(0.246 * 566, 139, 1, "LX-G lm"); near(0.313 * 218, 68, 1, "LX-R lm");
let minL = 0, minE = 1; for (let l = 540; l <= 610; l++) { const e = M.gapBest(l).eqe; if (e < minE) { minE = e; minL = l; } }
ok(minL >= 568 && minL <= 578, "gap bottom λ " + minL); near(minE, 0.16, 0.015, "gap bottom EQE");
for (let l = 200; l <= 900; l += 5) { const b = M.gapBest(l); ok(b.eqe >= 0 && b.eqe < 1 && Number.isFinite(b.eqe), "EQE range " + l); ok(b.wpe >= 0 && b.wpe < 1, "WPE range " + l); }
for (const x of [0, 0.5, 1]) { const q = M.inganIQE(x); ok(q >= 0 && q <= 1, "inganIQE " + x); }

/* 8. 기판 */
near(M.subAt("sapph", 1050, 25, 450).f, 0.161, 0.001, "sapphire mismatch"); near(M.subAt("sic", 1050, 25, 450).f, 0.035, 0.001, "SiC mismatch");
near(M.subAt("si", 1050, 25, 450).f, -0.170, 0.001, "Si mismatch"); near(M.subAt("aln", 1050, 25, 450).f, 0.025, 0.001, "AlN mismatch");
near(M.subAt("sapph", 1050, 25, 450).eps, -1.96e-3, 1e-5, "sapphire ε"); near(M.subAt("sapph", 1050, 25, 450).sigma, -0.94, 0.01, "sapphire σ");
near(M.subAt("si", 1050, 25, 450).eps, 1.94e-3, 1e-5, "Si ε"); near(M.subAt("si", 1050, 25, 450).sigma, 0.927, 0.005, "Si σ");
ok(!M.subAt("sic", 1050, 25, 450).absorbs && M.subAt("sic", 1050, 25, 400).absorbs, "SiC absorbs < 410 nm"); near(HC / 3.02, 410.5, 0.5, "6H-SiC edge");
ok(M.subAt("si", 1050, 25, 700).absorbs && M.subAt("gaas", 1050, 25, 625).absorbs && !M.subAt("sapph", 1050, 25, 250).absorbs, "absorption");
for (const k of Object.keys(M.SUBS)) for (const Tg of [600, 1200]) fin(M.subAt(k, Tg, 25, 450).sigma, "sub finite " + k);

/* 9. 선택기 */
const p450 = M.pickFor(450); ok(p450.length === 1 && p450[0].key === "ingan" && Math.abs(p450[0].x - 0.16) < 1e-6, "450 → InGaN only");
const p620 = M.pickFor(620), byK = Object.fromEntries(p620.map((p) => [p.key, p]));
near(byK.ingan.x, 0.39, 0.005, "620 InGaN"); near(byK.algainp.x, 0.15, 0.005, "620 AlGaInP"); near(byK.gaasp.f, -0.0164, 0.0003, "620 GaAsP mismatch");
ok(M.pickFor(950).some((p) => p.key === "ingaas"), "950 → InGaAs");
for (const l of [220, 1000]) ok(Array.isArray(M.pickFor(l)), "pick ends");
for (const k of ["ingan", "algan", "algainp", "algaas", "gaasp", "ingaas"]) { const r = M.pickRange(k); ok(r[0] < r[1] && Number.isFinite(r[0]), "range " + k); }

console.log(`materials-sims: ${n} checks passed`);
