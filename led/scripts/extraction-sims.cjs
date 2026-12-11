#!/usr/bin/env node
/* 9장 광 추출(chapters/extraction.html) 시뮬레이터 회귀 검사. 외부 패키지 없음. */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const { M } = models("extraction", ["optics", "cube", "rt", "recycle", "tex", "phc", "dome", "farfield"],
  ["critDeg", "snellDeg", "brewsterDeg", "fresnel", "t0", "coneFrac", "coneFracT", "coneTbar", "cubeUnion", "rtRun", "rtTrace", "rtCfg", "mkRng",
   "recycle", "lambEsc", "slab", "phcOrders", "phcWindow", "slabT", "domeT", "ffHist", "ffPlanar", "ffFwhm", "ffWide"]);
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const fin = (v, m) => ok(Number.isFinite(v), m + " finite: " + v);
const in01 = (v, m) => ok(Number.isFinite(v) && v >= 0 && v <= 1 + 1e-12, m + " in [0,1]: " + v);

/* 임계각·브루스터각 (본문·퀴즈 1·LX 노트) */
near(M.critDeg(2.45, 1), 24.1, 0.05, "GaN→공기 θc"); near(M.critDeg(2.45, 1.41), 35.1, 0.05, "GaN→실리콘 θc");
near(M.critDeg(2.45, 1.53), 38.6, 0.05, "GaN→페닐 θc"); near(M.critDeg(2.45, 1.78), 46.6, 0.05, "GaN→사파이어 θc");
near(M.critDeg(1.78, 1.41), 52.4, 0.05, "사파이어→실리콘"); near(M.critDeg(1.41, 1), 45.2, 0.05, "실리콘→공기"); near(M.critDeg(1.78, 1), 34.2, 0.05, "사파이어→공기");
near(M.brewsterDeg(2.45, 1), 22.2, 0.05, "브루스터"); ok(M.critDeg(1, 1) === 90 && M.critDeg(1.41, 1.78) === 90, "n2 ≥ n1 → 전반사 없음");
ok(Number.isNaN(M.snellDeg(2.45, 1, 25)) && M.snellDeg(2.45, 1, 24) > 80, "24°→굴절, 25°→전반사");
/* 프레넬 */
near(M.t0(2.45, 1), 0.823, 0.001, "GaN→공기 수직 T"); near(1 - M.t0(2.45, 1), 0.177, 0.001, "R0 17.7 %"); near(1 - M.t0(2.45, 1.41), 0.073, 0.001, "R0 실리콘 7.3 %");
near(M.t0(2.45, 1.41), 0.927, 0.001, "GaN→실리콘 T"); near(M.t0(2.45, 1.78), 0.975, 0.001, "GaN→사파이어 T"); near(M.t0(1.78, 1.41), 0.986, 0.001, "사파이어→실리콘 T");
near(1 - M.t0(1.41, 1), 0.029, 0.001, "돔 면 2.9 %"); near(M.fresnel(2.45, 1, 1).T, M.t0(2.45, 1), 1e-12, "fresnel(0°) = t0");
near(M.fresnel(2.45, 1, Math.cos(M.brewsterDeg(2.45, 1) * Math.PI / 180)).Rp, 0, 1e-12, "Rp = 0 at Brewster");
for (const c of [0, 1e-9, 0.5, 1, 1.5]) { const f = M.fresnel(2.45, 1.41, c); in01(f.R, "R cos=" + c); near(f.R + f.T, 1, 1e-12, "R+T"); }
ok(M.fresnel(1.5, 1.5, 0.3).R < 1e-12, "n1 = n2 → 반사 없음");
/* 탈출 원뿔 */
near(M.coneFrac(2.45, 1), 0.0435, 0.0005, "원뿔 4.35 %"); near(M.coneFrac(2.45, 1.41), 0.091, 0.001, "실리콘 9.1 %");
near(M.coneFrac(2.45, 1.53), 0.110, 0.001, "페닐 11.0 %"); near(M.coneFrac(2.45, 1.78), 0.156, 0.001, "사파이어 15.6 %");
near(1 / (4 * 2.45 * 2.45), 0.042, 0.001, "근사 4.2 %");
near(M.coneFracT(2.45, 1), 0.0341, 0.0003, "F_T 3.41 %"); near(M.coneFracT(2.45, 1.41), 0.0793, 0.0003, "F_T 7.93 %"); near(M.coneFracT(2.45, 1.53), 0.0973, 0.0003, "F_T 9.73 %");
near(M.coneTbar(2.45, 1), 0.78, 0.005, "T̄ 0.78"); near(M.coneTbar(2.45, 1.41), 0.87, 0.005, "T̄ 0.87");
ok(M.coneFrac(3.5, 1) > 0.02 && M.coneFrac(3.5, 1) < 0.03, "n1 = 3.5 → 2 %대");
near(M.coneFrac(2.45, 2.45), 0.5, 1e-12, "n2 = n1 → 반구"); near(Math.cos(24.1 * Math.PI / 180), 0.913, 0.001, "cos 24.1°");
/* 정육면체 */
near(M.cubeUnion(2.45, 1, false), 0.262, 0.002, "정육면체 26.2 %"); near(M.cubeUnion(2.45, 1, true), 0.205, 0.002, "첫 통과 20.5 %");
near(M.cubeUnion(2.45, 1.41, false), 0.55, 0.005, "실리콘 55 %"); near(M.cubeUnion(2.45, 1.41, true), 0.48, 0.005, "실리콘 첫 통과 48 %");
near(M.cubeUnion(2.45, 1, false, [0, 0, 0, 0, 1, 0]), M.coneFrac(2.45, 1), 0.001, "윗면만 = 한 면 원뿔");
ok(M.cubeUnion(2.45, 1.8, false, null, 80) < 6 * M.coneFrac(2.45, 1.8), "θc > 45° → 원뿔 겹침");
in01(M.cubeUnion(2.45, 2.45, false, null, 40), "n2 = n1 정육면체");
/* 봉지재·돔 */
near(M.slabT(2.45, 1), 0.0341, 0.0003, "평판 없음 = F_T"); near(M.slabT(2.45, 1.41), 0.0370, 0.0003, "평판 봉지재 3.70 %");
near(1.41 * Math.SQRT2 * 0.5, 1.0, 0.01, "돔 R_d > 1.0 mm");
ok(M.domeT(1.41, 2.1).tir === 0 && M.domeT(1.41, 1.8).tir > 0, "R_d/a 2 아래에서 돔 전반사 시작(n = 1.41)");
near(M.domeT(1.41, 3).T, 0.97, 0.005, "돔 투과 0.97"); ok(M.domeT(1.53, 2).tir > 0 && M.domeT(1.41, 2).tir === 0, "1.53은 같은 돔에서 먼저 전반사");
in01(M.domeT(1, 1.45).T, "돔 n = 1"); in01(M.domeT(1.8, 1.45).T, "돔 n = 1.8");
/* 무작위 텍스처 박막(옆면 없는 해석식) */
const sl = (o) => M.slab(Object.assign({ n1: 2.45, n2: 1, R: 0.95, a: 0.002 }, o));
near(sl({ rough: true }).p, 0.131, 0.001, "p 13.1 %"); near(sl({ rough: true }).lee, 0.72, 0.005, "η_rand 72 %"); near(sl({ rough: true }).passes, 5.6, 0.05, "평균 5.6번");
near(sl({ rough: false }).lee, 0.084, 0.001, "평평 8.4 %"); near(sl({ rough: true, n2: 1.41 }).p, 0.29, 0.005, "실리콘 p 29 %");
near(sl({ rough: true, n2: 1.41 }).lee, 0.86, 0.005, "실리콘 86 %"); near(sl({ rough: true, n2: 1.41 }).passes, 3.1, 0.06, "실리콘 3.1번");
{ const g95 = sl({ rough: true }).lee - sl({}).lee, g80 = sl({ rough: true, R: 0.8 }).lee - sl({ R: 0.8 }).lee; near(g80 / g95, 0.5, 0.05, "R 0.80이면 텍스처 이득 절반"); }
for (const R of [0, 0.5, 1]) for (const a of [0, 0.1, 1]) for (const rough of [false, true]) in01(sl({ R, a, rough }).lee, `slab R=${R} a=${a} ${rough}`);
in01(sl({ R: 1, a: 0, rough: true }).lee, "무손실 텍스처"); near(sl({ R: 1, a: 0, rough: true }).lee, 1, 1e-9, "무손실 텍스처 = 1");
/* 광결정 */
{ const w = M.phcWindow(2.3, 450, 1); near(w[0], 136, 1, "Λ 하한"); near(w[1], 346, 1, "Λ 상한"); }
{ const o = M.phcOrders(2.3, 450, 250, 1); ok(o.length === 1 && o[0].m === 1, "250 nm: 1차만"); near(o[0].ang, 30, 0.01, "1차 30°"); }
{ const o = M.phcOrders(2.3, 450, 400, 1); ok(!o.some((q) => q.m === 1) && o.some((q) => q.m === 2), "400 nm: 1차 밖, 2차 안"); }
ok(M.phcWindow(1, 450, 1)[1] === Infinity, "neff = nout 상한 ∞");
/* 광자 재활용 */
{ const r = M.recycle(0.82, 0.046 / 0.18, 0.767); near(r.g, 0.035, 0.001, "g 0.035"); near(r.eff, 0.85, 0.002, "η_eff 0.85"); }
near(M.recycle(0.2, 1, 0.99).eff, 0.96, 0.005, "η1 0.2, f 1, IQE 0.99 → 0.96");
for (const [e, f, q] of [[0, 1, 1], [1, 1, 1], [0, 0, 0], [0.5, 1, 1], [-1, 2, 2]]) { const r = M.recycle(e, f, q); in01(r.eff, `recycle ${e},${f},${q}`); fin(r.gain, "gain"); }
/* 원거리장 해석 */
near(M.ffFwhm(M.ffPlanar(2.45, 1)), 121, 1, "평면 한 면 반치 전각 약 121°");
near(M.ffFwhm(Array.from({ length: 91 }, (_, i) => [i, Math.cos(i * Math.PI / 180)])), 120, 0.5, "램버시안 120°");

/* 몬테카를로 광선 추적: LX-1 기본값, 광자 20,000개, 시드 3 (LX 노트·핵심 정리·표) */
const T0 = Date.now();
const lx = M.rtRun({}, 20000, 3);
near(lx.lee, 0.848, 0.0006, "LX-1 LEE 0.848"); near(lx.err, 0.0025, 0.0002, "σ 0.0025");
near(lx.top, 0.17, 0.005, "윗면 17 %"); near(lx.side, 0.68, 0.006, "옆면 68 %"); near(lx.ag, 0.14, 0.005, "Ag 14 %"); near(lx.qw, 0.01, 0.003, "우물 손실 1 %");
near(lx.eta1, 0.820, 0.003, "η1 0.820"); near(lx.a1, 0.046, 0.002, "1세대 우물 흡수 0.046"); near(lx.agHits, 2.8, 0.25, "Ag 평균 약 3번");
near(M.recycle(lx.eta1, lx.a1 / (1 - lx.eta1), 0.767).eff, lx.lee, 0.01, "재활용 식 ≈ 추적 LEE");
near(M.ffWide(lx.dirs), 0.72, 0.02, "LX-1 θ>60° 몫 70 % 넘음"); ok(M.ffWide(lx.dirs) > 0.7, "배트윙");
near(lx.side / lx.lee, 0.8, 0.02, "탈출 중 옆면 약 80 %");
ok(lx.cap === 0, "LX-1은 추적 한도에 걸리지 않음");
/* 손잡이 표·LX 노트 (광자 8,000개, 통계 오차 ±0.004) */
const run = (o, N) => M.rtRun(o, N || 8000, 3).lee;
const tbl = [[{ pss: false }, 0.54, "PSS 끔"], [{ R: 0.9 }, 0.74, "R 0.90"], [{ R: 0.97 }, 0.90, "R 0.97"], [{ nOut: 1 }, 0.74, "공기"], [{ nOut: 1.53 }, 0.86, "페닐 1.53"],
  [{ pAbs: 0.02 }, 0.78, "우물 흡수 2 %"], [{ iqe: 0 }, 0.82, "재방출 끔"],
  [{ struct: "thin", pss: false, nOut: 1 }, 0.20, "박막 평면 공기"], [{ pss: false, nOut: 1 }, 0.28, "플립 평면 공기"], [{ struct: "thin", pss: false, rough: true, nOut: 1 }, 0.64, "박막 거칠기 공기"],
  [{ struct: "thin", pss: false, rough: true }, 0.80, "박막 거칠기 실리콘"], [{ rough: true }, 0.85, "LX-1 + 거친 사파이어"]];
for (const [o, t, m] of tbl) near(run(o), t, 0.012, "추적기 " + m);
ok(run({ iqe: 0 }) < lx.lee - 0.02, "재활용이 약 3 %p");
{ const r = M.rtRun({ struct: "thin", pss: false, nOut: 1, R: 1, pAbs: 0 }, 3000, 3); near(r.lee, 0.26, 0.015, "무손실 평면 박막 = 정육면체 상한 26 %"); ok(r.cap > 0.7, "나머지는 추적 한도"); }
{ const r = M.rtRun({ struct: "thin", pss: false, rough: true }, 8000, 3), h = M.ffHist(r.dirs, 6); near(h[0].I, 0.7, 0.06, "박막+거칠기 축 광도 약 0.7"); ok(M.ffWide(r.dirs) < 0.5, "박막+거칠기는 배트윙 아님"); }
/* 극단 입력: n = 1, R = 0/1, 흡수 0/1, IQE 0/1 */
for (const o of [{ R: 0 }, { R: 1 }, { R: 1, pAbs: 0 }, { pAbs: 0 }, { pAbs: 1 }, { pAbs: 1, iqe: 1 }, { pAbs: 1, iqe: 0 }, { nOut: 1 }, { nOut: 1.8 }, { iqe: 1 },
  { struct: "thin", nOut: 1, R: 0, pAbs: 1 }, { struct: "thin", rough: true, R: 1, pAbs: 0, nOut: 1.8 }, { struct: "thin", pss: false, R: 1, pAbs: 0, nOut: 1 }]) {
  const r = M.rtRun(o, 800, 7), s = r.top + r.side + r.ag + r.qw + r.cap;
  in01(r.lee, "rt " + JSON.stringify(o)); near(s, 1, 1e-9, "운명 합 = 1 " + JSON.stringify(o)); fin(r.err, "err"); ok(r.ev <= 1500, "사건 한도");
}
ok(M.rtRun({ R: 0 }, 2000, 3).ag > 0.8, "R = 0이면 대부분 Ag 흡수"); near(M.rtRun({ R: 1, pAbs: 0 }, 2000, 3).lee, 1, 0.002, "무손실 LX-1 = 1");
{ const rng = M.mkRng(1), path = []; const r = M.rtTrace(M.rtCfg({ struct: "thin", pss: false, nOut: 1, R: 1, pAbs: 0 }), rng, path); ok(path.length >= 1 && r.ev <= 1500, "경로 기록"); }
ok(Date.now() - T0 < 60000, "추적 시간");
console.log(`extraction-sims: ${n} checks passed`);
