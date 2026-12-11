#!/usr/bin/env node
/* Copyright (c) 2026 geniuskey and LEDBook contributors. MIT.
 * 1장 LED라는 소자의 지도(chapters/overview.html) 시뮬레이터 회귀 검사. 외부 패키지 없음.
 * 장의 model 블록을 잘라 실행하고, 본문·LX 노트·해볼 것·퀴즈가 인용하는 수치와 입력 끝값의 유한성·효율 범위를 확인한다.
 */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const { M } = models("overview",
  ["flow", "chain", "energy", "spectra", "lamp", "history", "lxw", "wl", "family"],
  ["flowProbs", "chainAt", "chainCurve", "wpePeak", "phosQ", "energySplit", "LXW_LER", "source", "incSpec", "bbTotal", "LX_LAMP", "replaceLamps",
   "haitz", "costRel", "colorsBy", "lxwStats", "wlInfo", "eqeTyp", "famPoint", "FAM"]);
let n = 0;
const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const fin = (v, m) => ok(Number.isFinite(v), `${m} finite: ${v}`);
const in01 = (v, m) => ok(Number.isFinite(v) && v >= 0 && v <= 1, `${m} in [0,1]: ${v}`);

/* 1. 흐름(재결합 비율) */
{
  const f = M.flowProbs(0.35, 25);
  near(f.rad, 0.767, 0.001, "rad 350 mA"); near(f.eqe, 0.652, 0.001, "EQE 350 mA"); near(f.phRate, 1.42e18, 0.01e18, "photons/s");
  near(f.eRate, 2.18e18, 0.01e18, "electrons/s"); near(f.auger, 0.226, 0.001, "Auger 22.6%"); near(f.srh, 0.0065, 0.0004, "SRH 0.6%");
  near(M.flowProbs(1.5, 25).iqe, 0.640, 0.001, "IQE 1.5 A"); near(M.flowProbs(Math.pow(10, -0.456), 25).eqe, 0.652, 0.001, "slider default EQE");
  ok(M.flowProbs(1e-4, 25).srh > M.flowProbs(0.35, 25).srh, "SRH grows at low current");
  ok(M.flowProbs(1.5, 25).auger > M.flowProbs(0.35, 25).auger, "Auger grows at high current");
  ok(M.flowProbs(0.35, 85).srh > f.srh, "SRH grows with T");
  for (const I of [0, 1e-4, 0.35, 1.5]) for (const T of [25, 125]) { const r = M.flowProbs(I, T); in01(r.rad, "rad"); in01(r.srh, "srh"); in01(r.auger, "auger"); in01(r.eqe, "eqe"); }
}

/* 2. 효율 사슬 */
{
  const c = (I, T = 25) => M.chainAt(I, T);
  near(c(0.35).wpe, 0.609, 0.001, "WPE 350"); near(c(0.35).etaV, 0.934, 0.001, "etaV 350");
  near(c(0.01).iqe, 0.909, 0.001, "IQE 10 mA"); near(c(0.01).V, 2.60, 0.005, "V 10 mA"); near(c(0.01).etaV, 1.06, 0.005, "etaV 10 mA"); near(c(0.01).wpe, 0.82, 0.005, "WPE 10 mA");
  near(c(0.1).iqe, 0.847, 0.001, "IQE 100 mA"); near(c(0.1).wpe, 0.72, 0.005, "WPE 100 mA");
  near(c(0.7).iqe, 0.710, 0.001, "IQE 700 mA"); near(c(0.7).V, 3.16, 0.005, "V 700 mA"); near(c(0.7).wpe, 0.53, 0.005, "WPE 700 mA");
  near(c(1.5).iqe, 0.640, 0.001, "IQE 1.5 A"); near(c(1.5).V, 3.60, 0.001, "V 1.5 A"); near(c(1.5).wpe, 0.42, 0.005, "WPE 1.5 A");
  near(c(0.35, 85).iqe, 0.689, 0.001, "IQE 85"); near(c(0.35, 85).V, 2.83, 1e-6, "V 85");
  const pk = M.wpePeak(25);
  near(pk.wpe, 0.83, 0.005, "WPE peak"); near(pk.I, 0.0035, 0.0004, "WPE peak current"); near(pk.J, 0.44, 0.05, "WPE peak J"); near(pk.Popt, 0.0075, 0.0005, "Popt at peak");
  near(c(0.35).Popt / pk.Popt, 84, 3, "Popt ratio ~84");
  for (const T of [25, 125]) M.chainCurve(T, 60).forEach((p) => { in01(p.iqe, "iqe"); in01(p.eqe, "eqe"); in01(p.wpe, "wpe"); fin(p.etaV, "etaV"); });
  in01(M.chainAt(1e-4, 125).wpe, "wpe extreme low I hot");
}

/* 3. 에너지 흐름 */
{
  const e = M.energySplit(0.35, 25, false);
  near(e.Pel, 1.033, 0.001, "Pel"); near(e.vloss, 0.068, 0.001, "vloss"); near(e.srh + e.auger, 0.225, 0.001, "nonrad"); near(e.trap, 0.111, 0.001, "trap"); near(e.out, 0.629, 0.001, "blue");
  near(e.vloss / e.Pel, 0.066, 0.001, "vloss frac"); near((e.srh + e.auger) / e.Pel, 0.218, 0.001, "nonrad frac"); near(e.trap / e.Pel, 0.108, 0.001, "trap frac"); near(e.eff, 0.609, 0.001, "WPE");
  near(e.chipHeat, 0.404, 0.001, "chip heat"); near(e.vloss + e.srh + e.auger + e.trap + e.out, e.Pel, 1e-9, "sum = Pel");
  const w = M.energySplit(0.35, 25, true);
  near(w.out, 0.463, 0.001, "white W"); near(w.lm, 163.5, 0.6, "lm 25"); near(w.lmW, 158.4, 0.6, "lm/W 25"); near(w.phosHeat, 0.165, 0.002, "phos heat");
  near(w.eff, 0.449, 0.001, "white/elec"); near(w.stokes + w.qeLoss + w.pkg + w.quench, w.phosHeat, 1e-9, "phos losses sum");
  ok(w.stokes > w.qeLoss && w.stokes > w.pkg, "Stokes is largest phosphor loss");
  near(M.LXW_LER, 353, 1, "LER");
  const w85 = M.energySplit(0.35, 85, true);
  near(w85.lm, 141.8, 0.6, "lm 85"); near(w85.lmW, 143.2, 0.6, "lm/W 85"); near(w85.out, 0.402, 0.001, "white 85"); near(M.phosQ(85), 0.97, 1e-9, "quench 85");
  near(M.energySplit(0.35, 85, false).out / e.out, 0.894, 0.003, "hot/cold");
  const lo = M.energySplit(0.01, 25, false);
  ok(lo.vloss < 0 && lo.heatIn > 0, "heat absorbed at 10 mA"); near(lo.heatIn + lo.Pel, lo.srh + lo.auger + lo.trap + lo.out, 1e-12, "balance at 10 mA");
  for (const I of [0, 1e-4, 1e-3, 0.35, 1.5]) for (const T of [25, 125]) for (const wh of [false, true]) {
    const r = M.energySplit(I, T, wh);
    ["Pel", "srh", "auger", "trap", "out", "lm", "lmW", "phosHeat", "heatIn"].forEach((k) => ok(Number.isFinite(r[k]) && r[k] >= 0, `${k} I=${I} T=${T} w=${wh}: ${r[k]}`));
    in01(r.eff, "eff");
  }
}

/* 4. 세 광원 */
{
  const tot = (T) => { let a = 0; for (let l = 100; l <= 200000; l++) a += M.incSpec(T)(l); return a; };
  near(tot(2856), 1, 1e-4, "planck normalization 2856"); near(tot(2000), 1, 1e-4, "planck normalization 2000");
  const inc = M.source("inc", 2856);
  near(inc.ler, 16.5, 0.1, "LER 2856"); near(inc.vis, 0.106, 0.001, "vis frac 2856"); near(inc.eff, 14.8, 0.1, "inc 14.8 lm/W");
  near(M.source("inc", 3100).eff, 21, 1, "halogen 3100 K ~21"); near(M.source("inc", 3400).eff, 31, 0.5, "3400 K ~31");
  near(M.source("inc", 3000).eff, 18.6, 0.3, "3000 K");
  const fl = M.source("fl");
  near(fl.ler, 371, 2, "fl LER"); near(fl.eta, 0.245, 0.003, "fl chain"); near(fl.eff, 91, 1, "fl eff"); near(1 - fl.stokes, 0.53, 0.01, "fl Stokes loss 53%");
  const led = M.source("led");
  near(led.ler, 353, 1, "LED LER"); near(led.eta, 0.449, 0.001, "LED chain"); near(led.eff, 158.4, 0.6, "LED eff");
  for (const T of [2000, 3400]) { const s = M.source("inc", T); fin(s.eff, "inc eff"); in01(s.vis, "inc vis"); }
}

/* 5. 램프 비교 · LX-Lamp */
{
  const L = M.LX_LAMP;
  near(L.lm1, 141.8, 0.6, "LED lm 85"); near(L.Vstr, 34.0, 0.05, "string V"); near(L.Pled, 11.9, 0.05, "LED power"); near(L.Pin, 12.9, 0.05, "input");
  near(L.lmLed, 1700, 10, "1700 lm"); near(L.lm, 1530, 5, "1530 lm"); near(L.eff, 118, 1, "118 lm/W"); near(L.white, 0.34, 0.01, "white fraction 34%");
  near(100 / L.Pin, 7.8, 0.1, "1/7.8 vs 100 W");
  near(L.Pin - L.white * L.Pin, 8.5, 0.1, "non-white ~8.5 W");
  const R = M.replaceLamps(1500, 8);
  near(R[0].P, 100, 1e-9, "inc 100 W"); near(R[4].P, 12.7, 0.05, "LED 12.7 W"); near(R[0].P / R[4].P, 7.9, 0.05, "ratio 7.9");
  near(R[0].kwh - R[4].kwh, 255, 2, "saved kWh"); ok(R[0].lamps === 60 && R[4].lamps === 1, "lamp counts");
  for (const [lm, h] of [[200, 1], [3000, 24], [0, 0]]) M.replaceLamps(lm, h).forEach((r) => { fin(r.P, "P"); fin(r.kwh, "kwh"); ok(r.P >= 0, "P≥0"); });
}

/* 6. 역사 */
{
  near(M.haitz(1968), 1e-3, 1e-12, "haitz y0"); near(M.haitz(1978) / M.haitz(1968), 20, 1e-9, "x20/decade"); near(M.haitz(1996), 4.4, 0.05, "1996 4.4 lm");
  near(M.costRel(1978), 0.1, 1e-12, "cost 1/10"); near(Math.pow(20, 5), 3.2e6, 1e3, "20^5");
  ok(M.colorsBy(1962).length === 1, "1962 one color"); ok(M.colorsBy(1990).every((c) => c > 500), "no blue before 1993");
  ok(M.colorsBy(1996).some((c) => c < 470), "blue by 1996");
  for (const y of [1960, 2025]) { fin(M.haitz(y), "haitz"); fin(M.costRel(y), "cost"); }
}

/* 7. LX-W 3D */
{
  const s = M.lxwStats(0.35, 0.817);
  near(s.cct, 5000, 30, "CCT"); near(s.duv, 0.003, 0.001, "Duv"); near(s.lm, 163.5, 0.6, "lm"); near(s.lmW, 158.4, 0.6, "lm/W"); near(s.blueShare, 0.23, 0.005, "blue share");
  near(s.white, 0.463, 0.001, "white W"); near(s.eff, 0.737, 0.001, "eff"); near(1 - 450 / 565, 0.204, 0.001, "Stokes 20%");
  const hi = M.lxwStats(0.35, 0.95), lo = M.lxwStats(0.35, 0.7);
  ok(hi.cct < s.cct && lo.cct > s.cct, "CCT falls with conversion");
  ok(M.lxwStats(1.5, 0.817).lmW < s.lmW, "lm/W drops at 1.5 A"); near(hi.white, 0.445, 0.001, "white c=0.95"); near(hi.ler, 422, 1, "LER c=0.95"); near(hi.lm, 188, 0.5, "lm c=0.95"); near(hi.duv, 0.031, 0.001, "Duv c=0.95");
  for (const I of [0.05, 1.5]) for (const c of [0.7, 0.95]) { const r = M.lxwStats(I, c); ["cct", "duv", "lm", "lmW", "ler"].forEach((k) => fin(r[k], k)); in01(r.blueShare, "blue share"); in01(r.eff, "eff"); }
}

/* 8. 파장 지도 */
{
  const a = M.wlInfo(450);
  near(a.E, 2.755, 0.001, "E 450"); near(a.ler, 25.4, 0.6, "LER 450"); near(a.eqe, 0.652, 1e-9, "EQE 450"); near(a.ph, 2.27e18, 0.01e18, "photons per W");
  near(M.wlInfo(530).ler, 566, 6, "LER 530"); near(M.wlInfo(530).eqe, 0.30, 1e-9, "EQE 530"); near(M.wlInfo(625).ler, 218, 3, "LER 625"); near(M.wlInfo(625).eqe, 0.45, 1e-9, "EQE 625");
  ok(M.wlInfo(275).ler === 0 && M.wlInfo(850).ler === 0 && M.wlInfo(940).ler === 0, "UV/IR 0 lm");
  ok(M.eqeTyp(565) < M.eqeTyp(530) && M.eqeTyp(565) < M.eqeTyp(600), "green gap dip");
  ok(M.wlInfo(275).mat.indexOf("AlGaN") >= 0 && M.wlInfo(450).mat.indexOf("InGaN") >= 0 && M.wlInfo(625).mat.indexOf("AlGaInP") >= 0, "materials");
  for (let l = 250; l <= 1000; l += 5) { const r = M.wlInfo(l); fin(r.E, "E"); fin(r.ler, "ler"); in01(r.eqe, "eqe"); in01(r.V, "V"); ok(r.ler >= 0, "ler≥0"); }
}

/* 9. LX 계열 */
{
  const f = (k) => M.famPoint(k);
  near(f("lx1").wpe, 0.609, 0.001, "LX-1 WPE"); near(f("lxw").lm, 163.5, 0.6, "LX-W lm"); near(f("lxw").Popt, 0.463, 0.001, "LX-W W");
  near(f("lxr").Popt, 0.313, 0.001, "LX-R P"); near(f("lxr").wpe, 0.42, 0.005, "LX-R WPE"); near(f("lxr").lm, 68, 1, "LX-R lm");
  near(f("lxg").Popt, 0.246, 0.001, "LX-G P"); near(f("lxg").wpe, 0.23, 0.005, "LX-G WPE"); near(f("lxg").lm, 139, 1.5, "LX-G lm");
  near(f("lxuv").Popt, 0.018, 0.0005, "LX-UV P"); near(f("lxuv").wpe, 0.03, 0.002, "LX-UV WPE"); ok(f("lxuv").lm === 0, "UV 0 lm");
  near(f("lxir").Popt, 0.73, 0.005, "LX-IR P"); near(f("lxir").wpe, 0.38, 0.005, "LX-IR WPE"); ok(f("lxir").lm === 0, "IR 0 lm");
  near(f("lxld").Popt, 1.7, 1e-9, "LX-LD P"); near(f("lxld").wpe, 0.354, 0.002, "LX-LD WPE ~35%");
  M.FAM.forEach((x) => { const p = f(x.k); in01(p.wpe, "wpe " + x.k); in01(p.eqe, "eqe " + x.k); fin(p.lm, "lm"); ok(p.etaV > 0, "etaV"); });
}

console.log(`overview-sims: ${n} checks passed`);
