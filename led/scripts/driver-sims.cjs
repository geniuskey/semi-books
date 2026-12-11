#!/usr/bin/env node
/* Copyright (c) 2026 geniuskey and LEDBook contributors. MIT.
   13장 구동 회로와 디밍(chapters/driver.html) 시뮬레이터 회귀 검사.
   장 HTML의 model 블록을 잘라 LD.led 문맥에서 실행하고, 본문·LX 노트·해볼 것·퀴즈가 인용하는 수치와
   슬라이더 극단값(NaN·무한·효율 범위·D → 0/1, 작은 L·f, 반복 종료)을 확인한다. 외부 패키지 없음. */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const { M } = models("driver", ["iv", "par", "lin", "buck", "dim", "flk", "ac", "curve"],
  ["DRV", "ivI", "ivV", "ivRd", "ivDrive", "PAR", "parOffsets", "parSolve", "parCold", "parHeat",
    "LIN", "linVstr", "linRes", "linRdesign", "linCCR", "linBuck", "BK", "bkLoad", "bkSteady", "bkWave",
    "DIM", "dimPoint", "dimShift", "dimLam", "flkMetrics", "flkWave", "flkLimits", "flkRisk",
    "AC", "acSim", "acPfc", "acPfcMod", "acPfcC", "acCmin", "crvL", "crvY", "crvRes"]);
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const fin = (v, m) => ok(Number.isFinite(v), m + " finite: " + v);

/* 1. 전압 구동 */
near(M.ivV(0.35, 25), 2.95, 1e-6, "V_F 350 mA 25 °C"); near(M.ivV(0.35, 85), 2.83, 1e-6, "V_F 85 °C");
near(M.ivRd(0.35), 0.647, 0.001, "r_d 350 mA"); near(M.ivRd(0.35) - 0.5, 0.147, 0.001, "지수항 r_d");
near(M.ivDrive(0.35, 0.02, 25), 0.444, 0.001, "+2 % → 0.444 A"); near(M.ivDrive(0.35, -0.02, 25), 0.262, 0.001, "−2 % → 0.262 A");
near(M.ivDrive(0.35, 0.02, 25) / 0.35 - 1, 0.27, 0.005, "+27 %"); near(1 - M.ivDrive(0.35, -0.02, 25) / 0.35, 0.25, 0.005, "−25 %");
near(M.ivDrive(0.35, 0.02, 25) - 0.35, 0.094, 0.001, "+94 mA");
near(M.ivDrive(0.35, 0, 85), 0.545, 0.001, "85 °C 같은 전압 → 0.545 A"); near(M.ivDrive(0.35, 0, 85) / 0.35 - 1, 0.56, 0.006, "+56 %");
near(M.ivDrive(0.35, 0, 25, -0.08), 0.478, 0.001, "빈 −80 mV"); near(M.ivDrive(0.35, 0, 25, 0.08), 0.232, 0.001, "빈 +80 mV");
near(M.ivDrive(0.35, 0, 25, -0.08) / 0.35 - 1, 0.37, 0.005, "+37 %"); near(1 - M.ivDrive(0.35, 0, 25, 0.08) / 0.35, 0.34, 0.005, "−34 %");
near(M.ivDrive(0.01, 0.02, 25), 0.024, 0.0005, "10 mA +2 % → 24 mA");
near(0.059 / (0.35 * M.ivRd(0.35)), 0.26, 0.005, "59 mV / I r_d 26 %"); near(Math.exp(0.059 / (2 * 8.617333e-5 * 298.15)), 3.15, 0.05, "R_s 없으면 3배");
for (const [V, T, o] of [[0, 25, 0], [-1, 25, 0], [5, 125, -0.12], [2.3, 0, 0.12]]) { const I = M.ivI(V, T, o); ok(I >= 0 && Number.isFinite(I), "ivI 범위 " + V); }
ok(M.ivRd(0) > 0 && Number.isFinite(M.ivRd(0)), "r_d at 0");

/* 2. 병렬 스트링 */
const base = { n: 4, sig: 0.04, seed: 1 };
const sep = M.parSolve(Object.assign({ Rind: 77.6 }, base)), com = M.parSolve(Object.assign({ Rind: 8, Rsh: 69.6 }, base)), cold = M.parCold(base);
near(cold.imb, 0.054, 0.001, "되먹임 없는 불균형 5.4 %"); near(sep.imb, 0.105, 0.001, "따로 77.6 K/W 불균형 10.5 %"); near(sep.over, 0.046, 0.001, "최대 +4.6 %");
near(Math.min(...sep.T), 81.5, 0.1, "T_j 최저 81.5"); near(Math.max(...sep.T), 87.3, 0.1, "T_j 최고 87.3"); ok(sep.status === "ok", "기본 수렴");
near(com.imb, 0.057, 0.001, "공통 히트싱크 5.7 %");
near(M.parSolve(Object.assign({ Rind: 77.6, Rb: 5 }, base)).imb, 0.047, 0.001, "R_b 5 Ω → 4.7 %"); near(0.35 * 0.35 * 5, 0.61, 0.01, "R_b 손실 0.6 W");
ok(M.parSolve(Object.assign({ Rind: 135 }, base)).status === "ok", "135 K/W 수렴"); ok(M.parSolve(Object.assign({ Rind: 140 }, base)).status === "hog", "140 K/W 전류 독점");
near(0.04 * Math.sqrt(12), 0.139, 0.001, "12개 합 편차 139 mV"); near(12 * M.ivRd(0.35), 7.76, 0.01, "스트링 r_d 7.8 Ω");
{ // 루프 이득 어림 2.0 W/A, 3.1 mA/K, 160 K/W
  const dQ = (M.parHeat(0.36, 85) - M.parHeat(0.34, 85)) / 0.02; near(dQ, 2.0, 0.05, "dQ/dI ≈ 2.0 W/A (칩 + 형광체)");
  near(0.024 / 7.76, 0.0031, 0.0001, "3.1 mA/K"); near(1 / (dQ * 0.024 / 7.76), 160, 2, "160 K/W");
}
{ const o = []; for (let s = 1; s <= 200; s++) o.push(M.parSolve({ n: 4, sig: 0.04, seed: s, Rind: 8, Rsh: 69.6 }).over); o.sort((a, b) => a - b);
  near(o[100], 0.05, 0.003, "200 표본 중앙값 +5 %"); near(o[190], 0.10, 0.005, "상위 5 % +10 %"); }
for (const c of [{ n: 2, sig: 0 }, { n: 8, sig: 0.08, Rind: 200 }, { n: 8, sig: 0.08, Rind: 0, Rb: 20 }, { n: 1 }]) {
  const r = M.parSolve(Object.assign({ seed: 3 }, c)); ok(r.I.every((x) => Number.isFinite(x) && x >= 0) && r.T.every(Number.isFinite), "par 극단 " + JSON.stringify(c));
  near(r.I.reduce((a, b) => a + b, 0), r.mean * r.I.length, 1e-6, "총전류 보존 " + JSON.stringify(c)); ok(r.Tmax <= M.PAR.Tcap + 1e-9, "온도 상한");
}
ok(M.parSolve({ n: 2, sig: 0, seed: 1, Rind: 77.6 }).imb < 1e-6, "편차 0이면 균형");

/* 3. 저항 · 리니어 · 벅 */
near(M.linVstr(0.35), 33.96, 0.005, "스트링 33.96 V"); const R = M.linRdesign(48, 0.35); near(R, 40.1, 0.05, "R 40.1 Ω");
near(M.linRes(48, R).eff, 0.708, 0.001, "η 0.708"); near((48 - M.linVstr(0.35)) * 0.35, 4.91, 0.01, "손실 4.9 W");
near(M.linRes(43.2, R).I, 0.250, 0.001, "저항 43.2 V"); near(M.linRes(52.8, R).I, 0.451, 0.001, "저항 52.8 V"); near(M.linRes(52.8, R).I / 0.35 - 1, 0.29, 0.005, "+29 %");
near(M.linCCR(43.2, 0.35).eff, 0.786, 0.001, "CCR 43.2"); near(M.linCCR(52.8, 0.35).eff, 0.643, 0.001, "CCR 52.8"); near(M.linCCR(52.8, 0.35).I, 0.35, 1e-9, "CCR 전류 유지");
near(M.linCCR(34, 0.35).I, 0.232, 0.001, "CCR 34 V 232 mA");
for (const V of [0, 1, 30, 34, 60, 1e3]) for (const r of [M.linRes(V, R), M.linCCR(V, 0.35), M.linBuck(V, 0.35), M.linRes(V, 0)]) ok(r.I >= 0 && r.eff >= 0 && r.eff <= 1 && Number.isFinite(r.I), "lin 범위 V=" + V);

/* 4. 벅 */
const s = M.bkSteady({}); ok(s.mode === "CCM", "LX-Drv CCM"); near(s.Vo, 33.96, 0.005, "V_o"); near(s.D, 0.708, 0.001, "D 0.708");
near(s.dI, 0.113, 0.001, "ΔI_L 113 mA"); near(s.dI / 0.35, 0.32, 0.005, "32 %"); near(s.Imin, 0.294, 0.001, "294 mA"); near(s.Imax, 0.406, 0.001, "406 mA");
near(1 / (2 * Math.PI * 4e5 * 4.7e-6), 0.085, 0.001, "C 임피던스 0.085 Ω"); near(s.ld.rd / (1 / (2 * Math.PI * 4e5 * 4.7e-6)), 90, 3, "90배");
const w = M.bkWave({}); near(w.pp, 0.0010, 0.0001, "LED 리플 1.0 mA"); near(w.est, 0.00097, 0.00002, "식 0.97 mA"); near(w.mean, 0.35, 0.001, "평균 350 mA");
near(w.pp / 0.35, 0.0028, 0.0002, "0.28 %"); near(100 * w.pp / 2 / 0.35, 0.14, 0.01, "Mod 0.14 %");
near((48 - 33.96) * s.D / (2 * 0.35 * 4e5) * 1e6, 35.5, 0.1, "L_crit 35.5 µH");
ok(M.bkSteady({ L: 36e-6 }).mode === "CCM" && M.bkSteady({ L: 35e-6 }).mode === "DCM", "CCM/DCM 경계");
near(M.bkSteady({ ctrl: "hyst", band: 0.32 }).f, 403e3, 1e3, "히스테리시스 403 kHz");
near((48 - 33.96) * 0.708 / (0.3 * 0.35 * 4e5) * 1e6, 237, 1, "L 237 µH");
near(M.bkWave({ C: 0 }).pp, 0.113, 0.001, "C = 0 리플 113 mA"); near(M.bkWave({ C: 0.1e-6 }).pp, 0.041, 0.001, "0.1 µF 41 mA");
{ const d = M.bkSteady({ L: 22e-6 }); ok(d.mode === "DCM", "22 µH DCM"); near(d.Imax, 0.889, 0.001, "피크 0.89 A"); near(d.D, 0.557, 0.001, "D 0.557"); }
ok(M.bkSteady({ I: 0.035 }).mode === "DCM", "아날로그 디밍 35 mA → DCM");
{ const a = M.bkSteady({ ctrl: "hyst", Vin: 36 }).f, b = M.bkSteady({ ctrl: "hyst", Vin: 60 }).f; ok(b > 4 * a, "히스테리시스 주파수 가변 " + a + " " + b); }
ok(!M.bkSteady({ Vin: 33 }).ok, "V_in < V_o 불가");
for (const o of [{ L: 5e-6 }, { L: 500e-6 }, { f: 50e3 }, { f: 1e6 }, { C: 0 }, { C: 10e-6 }, { I: 0.035 }, { I: 0.7 }, { Vin: 36 }, { Vin: 60 }, { Vin: 34 },
  { L: 1e-9 }, { f: 1 }, { ctrl: "hyst", band: 0.05 }, { ctrl: "hyst", band: 1 }, { ctrl: "hyst", band: 0 }, { L: 5e-6, f: 50e3, I: 0.035, C: 0 }]) {
  const r = M.bkWave(o), t = r.s;
  ok(t.ok, "ok " + JSON.stringify(o)); ok(t.D > 0 && t.D <= 1, "0 < D ≤ 1 " + JSON.stringify(o));
  ok(r.iL.every((x) => Number.isFinite(x) && x >= -1e-12) && r.iLED.every((x) => Number.isFinite(x) && x >= 0), "파형 유한·비음 " + JSON.stringify(o));
  ok(r.iL.length <= 4000 * 9, "스텝 수 유한"); fin(r.pp, "pp " + JSON.stringify(o));
  if (!(o.L === 1e-9 || o.f === 1)) near(r.mean, o.I || 0.35, 0.03 * (o.I || 0.35) + 0.001, "평균 전류 유지 " + JSON.stringify(o));
}

/* 5. 디밍 */
const f100 = M.dimPoint(1, "analog"); near(f100.lm, 1701, 2, "1,701 lm"); near(f100.eff, 143, 0.5, "143 lm/W"); near(f100.T, 85.2, 0.1, "T_j 85.2"); near(f100.lam, 452.4, 0.05, "452.4 nm");
near(f100.sys, 118.5, 0.5, "시스템 118 lm/W"); near(f100.Pled, 11.88, 0.02, "LED 11.9 W"); near(f100.Pled / 0.92, 12.9, 0.05, "입력 12.9 W"); near(f100.Pled / 0.92 - f100.Pled, 1.03, 0.02, "손실 1.0 W");
near(1530 / (f100.Pled / 0.92), 118, 1, "1,530 lm / 12.9 W");
const a50 = M.dimPoint(0.5, "analog"), p50 = M.dimPoint(0.5, "pwm"); near(a50.lm, 971, 2, "50 % 아날로그 971 lm"); near(a50.eff, 168, 0.5, "168 lm/W"); near(p50.lm, 900, 2, "PWM 900 lm"); near(p50.eff, 149, 0.5, "149 lm/W");
near(a50.lm / p50.lm - 1, 0.08, 0.005, "8 % 더 많다");
const a10 = M.dimPoint(0.1, "analog"), p10 = M.dimPoint(0.1, "pwm"); near(a10.lm, 220, 1.5, "10 % 220 lm"); near(a10.eff, 199, 0.5, "199 lm/W"); near(a10.lam, 452.7, 0.05, "452.7 nm");
near(p10.lm, 188, 1.5, "PWM 188 lm"); near(p10.eff, 154, 0.5, "154 lm/W"); near(p10.lam, 450.8, 0.05, "450.8 nm");
ok(M.dimShift(0.1, "analog").duv < 0.0015 && M.dimShift(0.1, "pwm").duv < 0.0015, "Δu′v′ 0.001 안팎");
near(M.dimLam(0.01, 25), 453, 1e-9, "10 mA 453 nm"); near(M.dimLam(0.35, 25), 450, 1e-9, "350 mA 450 nm");
for (const l of [0, 1e-4, 0.01, 0.5, 1, 1.5, -1]) for (const m of ["pwm", "analog"]) { const p = M.dimPoint(l, m); ok(Number.isFinite(p.lm) && p.lm >= 0 && Number.isFinite(p.eff) && p.eff >= 0 && p.eff < 683, "dim 범위 " + l + m); ok(Number.isFinite(M.dimShift(l, m).duv), "shift " + l); }

/* 6. 플리커 */
let m = M.flkMetrics(M.flkWave("pwm", { duty: 0.5 })); near(m.mod, 100, 1e-9, "PWM Mod 100"); near(m.fi, 0.5, 1e-6, "FI 0.5");
m = M.flkMetrics(M.flkWave("pwm", { duty: 0.25 })); near(m.fi, 0.75, 1e-6, "FI 1 − D");
m = M.flkMetrics(M.flkWave("sine", { m: 0.2 })); near(m.mod, 20, 0.01, "사인 20 %"); near(m.fi, 0.064, 0.001, "FI m/π");
m = M.flkMetrics(M.flkWave("pwm", { duty: 0.5, floor: 0.9 })); near(m.mod, 5.3, 0.05, "바닥 0.9 Mod 5.3"); near(m.fi, 0.026, 0.001, "FI 0.026");
m = M.flkMetrics(M.flkWave("acd", { k: 0.76 })); near(m.mod, 100, 1e-9, "교류 직결 Mod 100"); near(m.fi, 0.59, 0.005, "FI 0.59");
ok(M.flkRisk(4000, 100) === "noe", "4 kHz NOE"); ok(M.flkRisk(1000, 100) === "high", "1 kHz 고위험"); near(M.flkLimits(1000).low, 80, 1e-9, "1 kHz 80 %");
near(M.flkLimits(100).low, 8, 1e-9, "100 Hz 8 %"); near(M.flkLimits(120).low, 9.6, 1e-9, "120 Hz 9.6 %"); near(M.flkLimits(100).noe, 3.33, 1e-9, "NOE 3.3 %");
ok(M.flkRisk(120, 9) === "low" && M.flkRisk(120, 3.9) === "noe" && M.flkRisk(120, 4) === "low", "120 Hz 경계"); near(M.flkLimits(400).low, 32, 1e-9, "400 Hz 32 %");
ok(M.flkRisk(400000, 0.14) === "noe" && M.flkRisk(100, 100) === "high", "LX 점들"); ok(M.flkLimits(2000).low === Infinity && M.flkLimits(5000).noe === Infinity, "면제 영역");
near(M.flkLimits(50).low, 1.25, 1e-9, "f<90 0.025f");
for (const [k, p] of [["pwm", { duty: 0 }], ["pwm", { duty: 1 }], ["sine", { m: 0 }], ["sine", { m: 1 }], ["acd", { k: 0.99 }], ["acd", { k: 0 }], ["tri", { m: 1 }]]) {
  const r = M.flkMetrics(M.flkWave(k, p)); ok(Number.isFinite(r.mod) && r.mod >= 0 && r.mod <= 100 && r.fi >= 0 && r.fi <= 1, "flk 범위 " + k + JSON.stringify(p)); }

/* 7. 교류 직결 */
let r = M.acSim({ mode: "direct" }); near(r.ld.V, 237.7, 0.1, "LED 90개 100 mA 238 V"); near(r.Iavg, 0.046, 0.001, "평균 46 mA"); near(r.mod, 100, 1e-6, "Mod 100");
near(r.fi, 0.53, 0.005, "FI 0.53"); near(r.pf, 0.88, 0.005, "PF 0.88"); near(r.eff, 0.84, 0.006, "효율 0.84");
near(M.acSim({ mode: "direct", N: 80 }).eff, 0.77, 0.006, "80개 효율 0.77"); ok(M.acSim({ mode: "direct", N: 80 }).cond > r.cond, "80개 더 오래 켜짐");
near(M.acSim({ mode: "direct", fl: 50, Vrms: 230 }).fi, 0.50, 0.005, "100 Hz FI 0.50");
near(M.acSim({ mode: "cap", C: 4.7e-6 }).fi, 0.26, 0.005, "4.7 µF FI 0.26");
r = M.acSim({ mode: "cap", C: 10e-6 }); near(r.mod, 0, 1e-6, "10 µF 깜빡임 0"); near(r.pf, 0.57, 0.005, "PF 0.57");
r = M.acSim({ mode: "cap", C: 22e-6 }); near(r.pf, 0.53, 0.005, "22 µF PF 0.53"); near(r.eff, 0.82, 0.006, "효율 0.82");
near(M.acCmin({}) * 1e6, 11.3, 0.1, "C_min 11.3 µF");
near(M.acPfcC(8, 100, 7.76) * 1e3, 2.55, 0.01, "100 Hz 8 % → 2.55 mF"); near(M.acPfcC(9.6, 120, 7.76) * 1e3, 1.77, 0.01, "120 Hz 9.6 % → 1.77 mF");
near(M.acPfc({ C: 2.2e-3 }).mod, 7.7, 0.05, "2.2 mF Mod 7.7 %"); near(M.acPfc({ C: 1e-3 }).mod, 16.8, 0.05, "1 mF 16.8 %"); near(M.acPfc({ C: 2.2e-3 }).Iavg, 0.35, 1e-6, "PFC 평균 350 mA");
for (const o of [{ mode: "direct", N: 70 }, { mode: "direct", N: 105 }, { mode: "direct", N: 200 }, { mode: "cap", C: 1e-6 }, { mode: "cap", C: 1e-2 }, { mode: "cap", C: 0 }, { mode: "cap", C: 1e-2, N: 105, fl: 50, Vrms: 230 }, { mode: "pfc", C: 0 }]) {
  const q = o.mode === "pfc" ? M.acPfc(o) : M.acSim(o);
  ok([q.Iavg, q.mod, q.fi, q.pf, q.eff].every(Number.isFinite), "ac 유한 " + JSON.stringify(o));
  ok(q.pf >= 0 && q.pf <= 1.0001 && q.eff >= 0 && q.eff <= 1 && q.Iavg >= 0 && q.Iavg <= 0.35 + 1e-9, "ac 범위 " + JSON.stringify(o));
}

/* 8. 조광 곡선 */
near(M.crvL(M.crvY(0.1, "lin")), 37.8, 0.05, "선형 10 % L* 37.8"); near(M.crvL(M.crvY(0.1, "sq")), 9.0, 0.05, "제곱 9.0");
near(M.crvY(0.1, "lstar"), 0.0113, 0.0001, "L* 역 Y 1.13 %"); near(M.crvL(M.crvY(0.1, "lstar")), 10, 1e-6, "L* 10");
near(M.crvL(0.5), 76.1, 0.05, "50 % 76.1"); near(M.crvL(0.25), 57.1, 0.05, "제곱 57.1"); near(M.crvL(M.crvY(0.5, "lstar")), 50, 1e-6, "L* 50");
near(M.crvL(0.18), 49.5, 0.1, "18 % → L* 50"); const res = M.crvRes(16e6, 4000); ok(res.steps === 4000, "4,000단계"); near(res.bits, 12, 0.05, "약 12비트");
near(res.dmin, 0.00025, 1e-12, "최소 듀티 0.025 %"); near(res.Lmin, 0.23, 0.005, "L* 0.23"); ok(M.crvRes(16e6, 400).steps === 40000, "400 Hz 40,000단계");
for (const k of ["lin", "sq", "lstar", "log"]) for (const x of [-1, 0, 0.001, 0.5, 1, 2]) { const Y = M.crvY(x, k); ok(Y >= 0 && Y <= 1 && M.crvL(Y) >= 0 && M.crvL(Y) <= 100, "crv 범위 " + k + x); }
ok(M.crvRes(1e6, 4e4).steps === 25 && M.crvRes(1, 1e9).steps === 1, "해상도 극단");

console.log(`driver-sims: ${n} checks passed`);
