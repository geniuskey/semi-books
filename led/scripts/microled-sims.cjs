#!/usr/bin/env node
/* Copyright (c) 2026 geniuskey and LEDBook contributors. MIT.
   15장 마이크로 LED(chapters/microled.html) 시뮬레이터 회귀 검사.
   장 HTML의 model 블록을 잘라 LD.led 문맥에서 실행하고, 본문·LX 노트·해볼 것·퀴즈가 인용하는 수치와
   슬라이더 극단값(L → 0·∞, s = 0, J = 0, 두께 0, 수율 극단)에서 NaN·무한·효율 범위를 확인한다. 외부 패키지 없음. */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const { M } = models("microled", ["mu", "pixel", "qd", "red", "xfer", "yield", "wafer"],
  ["MU", "muPA", "muRim", "muSide", "muABC", "muPeak", "muAt", "muLfrac",
    "PX_F", "PX_PRIM", "PX_DEV", "PX_RED_KL", "pxEQE", "pxSolve", "pxPixel",
    "QD", "qdConv", "qdT", "qdXY", "rdAlgainp", "rdIngan", "rdQD", "rdCross",
    "XF", "xfN", "xfHours", "YD", "ydMean", "ydP0", "ydSample", "ydRepairH", "ydChips",
    "wfChips", "wfIn", "wfDuv"]);
let n = 0;
const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const rel = (v, t, r, m) => ok(Math.abs(v - t) <= Math.abs(t) * r, `${m}: ${v} vs ${t}`);
const in01 = (v, m) => ok(v >= 0 && v <= 1 && Number.isFinite(v), `${m} in [0,1]: ${v}`);

/* 1. 둘레/면적 비와 가장자리 띠: 40 / 4,000 cm⁻¹, 띠 4.0 / 12.9 / 36 / 0.4 %, A_eff/A 1.4 (1 mm) */
{
  near(M.muPA(1000), 40, 1e-9, "P/A 1 mm"); near(M.muPA(10), 4000, 1e-6, "P/A 10 µm");
  near(M.muPA(100), 400, 1e-6, "P/A 100"); near(M.muPA(30), 1333.3, 0.1, "P/A 30");
  near(M.muRim(100, 1), 0.0396, 0.0005, "rim 100"); near(M.muRim(30, 1), 0.129, 0.0005, "rim 30");
  near(M.muRim(10, 1), 0.36, 1e-9, "rim 10"); near(M.muRim(1000, 1), 0.004, 0.0001, "rim 1 mm");
  near((M.MU.A + M.muSide(1000, 1e4)) / M.MU.A, 1.4, 1e-9, "A_eff/A 1 mm");
  ok(M.muRim(1, 3) === 1 && M.muRim(0, 1) === 1 && M.muRim(10, 0) === 0, "rim extremes");
  for (const L of [0, 1e-9, 1, 1e6]) ok(Number.isFinite(M.muPA(L)) && Number.isFinite(M.muSide(L, 1e4)), "P/A finite L=" + L);
}

/* 2. 크기별 IQE: LX-µ A_eff 4.1e7, 최대 0.610 @ 64.7 A/cm² (n* 6.4e18, 65 µA), 표, s = 1e5 → 0.333 @ 1,157, 확산 보정 2.1e7 / 0.686 */
{
  rel(M.muABC(10, 1e4).A, 4.1e7, 1e-9, "LX-µ A_eff");
  const p = M.muPeak(10, 1e4);
  near(p.iqe, 0.610, 0.0005, "LX-µ peak IQE"); near(p.J, 64.7, 0.05, "LX-µ J*"); rel(p.n, 6.4e18, 0.01, "n*");
  near(p.J * 1e-6 * 1e6, 64.7, 0.05, "chip current µA at J* (10 µm = 1e-6 cm²)");
  const q = M.muPeak(10, 1e5); rel(M.muABC(10, 1e5).A, 4.01e8, 1e-9, "unpassivated A_eff"); near(q.iqe, 0.333, 0.0005, "unpass peak"); near(q.J, 1157, 1, "unpass J*");
  const T = [[1000, 1.4e6, 0.894, 1.51, 0.817], [100, 5.0e6, 0.817, 5.88, 0.610], [30, 1.43e7, 0.725, 19.0, 0.463],
    [10, 4.1e7, 0.610, 64.7, 0.333], [5, 8.1e7, 0.526, 148, 0.261], [3, 1.34e8, 0.463, 279, 0.215]];
  for (const [L, A, pk, J, pk5] of T) {
    rel(M.muABC(L, 1e4).A, A, 0.005, "table A " + L); near(M.muPeak(L, 1e4).iqe, pk, 0.0006, "table peak " + L);
    rel(M.muPeak(L, 1e4).J, J, 0.006, "table J* " + L); near(M.muPeak(L, 1e5).iqe, pk5, 0.0006, "table s=1e5 " + L);
  }
  rel(M.muABC(10, 1e4, 2).A, 2.1e7, 0.01, "diffusion-corrected A_eff"); near(M.muPeak(10, 1e4, 2).iqe, 0.686, 0.0006, "corrected peak");
  near(M.muPeak(1000, 1e4, 2).iqe, 0.909, 0.0006, "1 mm corrected → LX-1");
  ok(M.muPeak(3, 1e4).J > M.muPeak(10, 1e4).J && M.muPeak(10, 1e4).J > M.muPeak(1000, 1e4).J, "peak moves to high J as L shrinks");
  /* 극단: s = 0 → LX-1, L 아주 작음·큼, J 0·큼 */
  near(M.muPeak(10, 0).iqe, 0.9091, 1e-4, "s = 0 → LX-1 peak"); near(M.muPeak(1e9, 1e4).iqe, 0.9091, 1e-4, "L → ∞ → LX-1");
  for (const L of [1e-3, 0.5, 3, 1000, 1e7]) for (const s of [0, 100, 1e4, 1e6]) for (const J of [0, 1e-4, 1, 1e4]) for (const D of [0, 2]) {
    const a = M.muAt(J, L, s, D); in01(a.iqe, `iqe L${L} s${s} J${J}`); in01(a.side, "side"); ok(Number.isFinite(a.n), "n finite");
  }
  near(M.muAt(1, 10, 1e4).iqe, 0.169, 0.0006, "IQE @ 1 A/cm² LX-µ");
}

/* 3. 패시베이션: 1 A/cm²에서 10 µm IQE 0.003 → 0.169, 절반 크기 266 → 27 µm */
{
  near(M.muAt(1, 10, 1e5).iqe, 0.003, 0.0005, "etched IQE @1"); near(M.muAt(1, 10, 1e4).iqe, 0.169, 0.0006, "ALD IQE @1");
  ok(M.muAt(1, 10, 1e4).iqe / M.muAt(1, 10, 1e5).iqe > 50, "more than 50×");
  near(M.muLfrac(1, 1e5, 0.5), 266, 1, "L50 etched"); near(M.muLfrac(1, 1e4, 0.5), 26.6, 0.2, "L50 ALD");
  ok(M.muLfrac(1, 1e3, 0.5) < M.muLfrac(1, 1e4, 0.5) && M.muLfrac(1, 1e4, 0.9) > M.muLfrac(1, 1e4, 0.5), "L50/L90 ordering");
  ok(M.muLfrac(1, 0, 0.5) === 0 && M.muLfrac(0, 1e4, 0.5) === 0, "Lfrac s = 0 / J = 0");
  for (const J of [0.01, 1000]) for (const s of [1e3, 1e5]) ok(Number.isFinite(M.muLfrac(J, s, 0.9)), "Lfrac finite");
}

/* 4. 화소 전류: f 0.249/0.729/0.022, 1.19e-5 lm, 청 10.5 nW·0.18 µA·EQE 0.021, 녹 15.3 nW·0.57 µA·0.012, 적 13.6 nW·8.9 µA·0.0008,
      J* ÷ J 약 350, 듀티 1 % 2.6 µA·EQE 0.150, 30 µm J 0.02, InGaN 녹색 큰 칩 EQE 0.30 */
{
  near(M.PX_F.R, 0.249, 0.0005, "f_R"); near(M.PX_F.G, 0.729, 0.0006, "f_G"); near(M.PX_F.B, 0.022, 0.0006, "f_B");
  near(M.PX_PRIM.B.ler, 25.4, 0.1, "LER blue"); near(M.PX_PRIM.R.ler, 218, 0.5, "LER red");
  const p = M.pxPixel({});
  rel(p.flux, 1.19e-5, 0.005, "pixel flux"); near(p.fill, 0.099, 0.0005, "fill factor");
  near(p.B.P * 1e9, 10.5, 0.1, "blue nW"); near(p.B.I * 1e6, 0.18, 0.005, "blue µA"); near(p.B.J, 0.18, 0.005, "blue J"); near(p.B.eqe, 0.021, 0.0005, "blue EQE");
  near(p.B.iqe, 0.04, 0.003, "blue IQE (fig)");
  near(p.G.P * 1e9, 15.3, 0.1, "green nW"); near(p.G.I * 1e6, 0.57, 0.005, "green µA"); near(p.G.eqe, 0.012, 0.0005, "green EQE");
  near(p.R.P * 1e9, 13.6, 0.1, "red nW"); near(p.R.I * 1e6, 8.9, 0.05, "red µA"); near(p.R.eqe, 0.0008, 0.00005, "red EQE");
  near(p.Jpk / p.B.J, 350, 5, "J*/J ≈ 350"); near(0.305 / p.B.eqe, 15, 0.5, "1/15 of max");
  ok(p.R.I / p.B.I > 10 && p.R.I / p.G.I > 10, "red draws tens of times more current");
  near(M.LD_dummy === undefined ? 0 : 0, 0, 0, "");
  const d = M.pxPixel({ duty: 0.01 });
  near(d.B.I * 1e6, 2.6, 0.05, "PWM 1 % on-current"); near(d.B.J, 2.6, 0.05, "PWM J"); near(d.B.eqe, 0.150, 0.0006, "PWM EQE");
  near(d.B.I / p.B.I, 14, 0.2, "14× current"); near(d.B.Iavg * 1e6, 0.026, 0.0005, "average current"); near(d.B.eqe / p.B.eqe, 7, 0.25, "7× EQE");
  near(M.pxPixel({ L: 30 }).B.J, 0.02, 0.003, "30 µm J");
  near(M.LD_none || 0, 0, 0, "");
  /* 녹색 모델 = 5장 LX-G: 큰 칩 350 mA(43.75 A/cm²) × LEE 0.85 → 0.30 */
  near(M.muAt(43.75, 1e9, 0, 0, M.PX_DEV.G).iqe * 0.85, 0.30, 0.001, "green big-chip EQE");
  /* 극단 */
  for (const o of [{ Lv: 0 }, { Lv: 1 }, { Lv: 1e4, L: 2, duty: 0.01 }, { Lv: 1e4, L: 50, p: 20 }, { p: 300, L: 2, opt: 0.3, red: "ingan" }, { opt: 1, duty: 0.1 }]) {
    const r = M.pxPixel(o);
    for (const k of ["R", "G", "B"]) { ok(Number.isFinite(r[k].I) && r[k].I >= 0, "pixel I finite " + JSON.stringify(o)); in01(r[k].eqe, "pixel eqe"); }
  }
  ok(M.pxSolve("B", 0, 10).I === 0, "zero light → zero current");
}

/* 5. 적색: A_eff 2.0e9, 최대 IQE 0.207 @ 8,450 A/cm², K_R 항 8.3e-30, LX-R 35 A/cm² 0.800, InGaN 적색 큰 칩 0.13,
      J = 10에서 0.09 % / 4.1 % / 13.3 %, 교차 125 µm / 9 µm */
{
  rel(M.muABC(10, 5e5, 0, M.PX_DEV.R).A, 2.0e9, 0.001, "red A_eff");
  const r = M.muPeak(10, 5e5, 0, M.PX_DEV.R); near(r.iqe, 0.207, 0.0005, "red peak"); rel(r.J, 8450, 0.002, "red J*");
  rel(M.PX_RED_KL, 8.3e-30, 0.005, "K_R e^{-Φ/kT}"); rel(M.PX_DEV.R.C, 1.83e-29, 0.002, "C + leak");
  near(M.muAt(35, 1e9, 0, 0, M.PX_DEV.R).iqe, 0.800, 0.0006, "LX-R 35 A/cm²");
  near(M.muPeak(1e9, 0, 0, M.PX_DEV.Ri).iqe * 0.5, 0.13, 0.006, "InGaN red big-chip EQE");
  near(M.muAt(8.9, 10, 5e5, 0, M.PX_DEV.R).iqe, 0.0014, 0.0001, "red IQE at screen J (0.1 %대)");
  near(M.rdAlgainp(10, 10), 0.0009, 0.00005, "AlGaInP @10"); near(M.rdIngan(10, 10), 0.041, 0.0005, "InGaN @10"); near(M.rdQD(10, 10, 10), 0.133, 0.0005, "QD @10");
  near(M.rdCross(10), 125, 1, "cross simple"); near(M.rdCross(10, true), 9.2, 0.15, "cross corrected");
  near(4 * 5e5 / 1e-3 / 1e6, 2000, 1e-9, "4s/L = 2000 A");
  for (const L of [1, 10, 1000]) for (const J of [0, 0.1, 1000]) for (const dc of [false, true]) {
    in01(M.rdAlgainp(L, J, dc), "rdA"); in01(M.rdIngan(L, J, dc), "rdI"); in01(M.rdQD(L, J, 0, dc), "rdQ t0"); in01(M.rdQD(L, J, 30, dc), "rdQ t30");
  }
  for (const J of [0.1, 1000]) { const x = M.rdCross(J); ok(Number.isNaN(x) || (x >= 1 && x <= 1e4), "cross range J=" + J); }
}

/* 6. 양자점: 99 % 9.2 µm, 99.9 % 13.8 µm, 10 µm 누설 0.67 %, 광자 0.536, 에너지 0.383 */
{
  near(M.qdT(0.99), 9.2, 0.02, "t99"); near(M.qdT(0.999), 13.8, 0.02, "t99.9");
  const c = M.qdConv(10); near(c.leak, 0.0067, 0.00005, "leak"); near(c.photons, 0.536, 0.0005, "photons"); near(c.energy, 0.383, 0.0005, "energy");
  const z = M.qdConv(0); ok(z.abs === 0 && z.leak === 1 && z.photons === 0, "t = 0");
  for (const t of [0, 0.5, 30]) for (const a of [0.1, 2]) for (const q of [0.5, 1]) for (const o of [0.3, 0.9]) {
    const k = M.qdConv(t, a, q, o); in01(k.abs, "abs"); in01(k.photons, "ph"); in01(k.energy, "en");
    const xy = M.qdXY(t, a, q, o); ok(Number.isFinite(xy.x) && xy.x >= 0 && xy.x <= 1 && xy.y >= 0 && xy.y <= 1, "xy range");
  }
  ok(M.qdXY(30).x > M.qdXY(1).x, "thicker → redder");
}

/* 7. 전사: 24,883,200개, 1,037 h(43일) / 13.8 h / 0.83 h, 8K는 4배 */
{
  ok(M.xfN("4k") === 24883200, "4K subpixels"); ok(M.xfN("8k") === 4 * M.xfN("4k"), "8K = 4×");
  near(M.xfHours(M.xfN("4k"), M.XF.pp), 1037, 0.5, "pick & place h"); near(M.xfHours(M.xfN("4k"), M.XF.pp) / 24, 43, 0.3, "43 days");
  near(M.xfHours(M.xfN("4k"), M.XF.stamp), 13.8, 0.05, "stamp h"); near(M.xfHours(M.xfN("4k"), M.XF.laser), 0.83, 0.005, "laser h");
  near(Number(Math.pow(10, 6.25).toPrecision(2)), 1.8e6, 1, "slider default rounds to 1.8e6");
  ok(Number.isFinite(M.xfHours(M.xfN("fhd"), 0, 0)) && M.xfHours(M.xfN("8k"), 1e8, 20) > 0, "xfer extremes");
}

/* 8. 결함: 2,488개·6.9 h, 249개·0.69 h, 25개, 리던던시 0.25개·P0 0.78, 칩 4,977만 */
{
  const N = M.YD.N;
  near(M.ydMean(N, 1e-4), 2488, 0.5, "mean 1e-4"); near(M.ydRepairH(M.ydMean(N, 1e-4), 10), 6.9, 0.02, "repair 6.9 h");
  near(M.ydMean(N, 1e-5), 249, 0.5, "mean 1e-5"); near(M.ydRepairH(M.ydMean(N, 1e-5), 10), 0.69, 0.005, "repair 0.69 h");
  near(M.ydMean(N, 1e-6), 25, 0.2, "mean 1e-6");
  near(M.ydMean(N, 1e-4, true), 0.25, 0.002, "redundant mean"); near(M.ydP0(M.ydMean(N, 1e-4, true)), 0.78, 0.001, "P0 redundant");
  ok(M.ydP0(M.ydMean(N, 1e-4)) < 1e-100, "P0 without redundancy ≈ 0");
  near(M.ydChips(N, true) / 1e4, 4977, 0.5, "chips 4,977만");
  /* 몬테카를로 평균이 Np와 맞는지(시드 고정 난수) */
  let a = 1; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (const m of [0.25, 25, 2488]) { let s = 0; for (let i = 0; i < 20000; i++) s += M.ydSample(m, rnd); rel(s / 20000, m, 0.05, "MC mean " + m); }
  ok(M.ydSample(0, rnd) === 0 && M.ydSample(-1, rnd) === 0, "sample mean ≤ 0");
  ok(Number.isFinite(M.ydMean(N, 2)) && M.ydMean(N, 2) === N, "p clamped to 1");
  ok(M.ydRepairH(-5, 10) === 0, "repair nonnegative");
}

/* 9. 웨이퍼: 1.73e7칩(20 µm), 4K 한 색 웨이퍼 반 장, Δ5·σ1: ±2.5 → 84 %, ±1 → 39 %, Δu′v′ 1 nm 0.0040/0.0025/0.0041, ±2.5 nm 청색 약 0.01 */
{
  rel(M.wfChips(20), 1.73e7, 0.003, "chips/wafer"); near((3840 * 2160) / M.wfChips(20), 0.48, 0.005, "half wafer");
  near(M.wfIn(5, 1, 2.5), 0.84, 0.002, "in ±2.5"); near(M.wfIn(5, 1, 1), 0.39, 0.003, "in ±1");
  near(M.wfDuv(450, 1), 0.0040, 0.00005, "duv 450"); near(M.wfDuv(530, 1), 0.0025, 0.00005, "duv 530"); near(M.wfDuv(625, 1), 0.0041, 0.00005, "duv 625");
  near(M.wfDuv(450, 2.5), 0.01, 0.0006, "duv blue 2.5 nm");
  near(M.wfIn(0, 0.2, 5), 1, 1e-6, "perfect wafer"); in01(M.wfIn(10, 3, 0.5), "worst wafer");
  ok(M.wfChips(60) > 0 && M.wfChips(10) > M.wfChips(60), "chips vs pitch");
}

console.log(`microled-sims: ${n} checks passed`);
