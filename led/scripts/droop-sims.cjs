#!/usr/bin/env node
/* Copyright (c) 2026 geniuskey and LEDBook contributors. MIT.
   8장 효율 저하: 전류와 온도(chapters/droop.html) 시뮬레이터 회귀 검사.
   장 HTML의 model 블록을 잘라 LD.led 문맥에서 실행하고, 본문·LX 노트·해볼 것·퀴즈가 인용하는 수치와
   슬라이더 극단값(NaN·무한·효율 범위·반복 수렴/폭주 처리)을 확인한다. 외부 패키지 없음. */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const { M } = models("droop", ["eqe", "mech", "ebl", "well", "lamp", "size", "hot", "vf", "wl"],
  ["EQE_MAX", "eqeAt", "sameLightI", "MECH", "mechIQE", "mechRatio", "mechFitErr", "eblPhi", "eblPoint", "wellPoint",
    "LAMP", "lampLED", "lampG", "lampCfg", "lampSolve", "SIZE", "sizeSolve", "sizeCost", "sizeGrid", "sizeOpt",
    "lx1Ratio", "redPoint", "redRatio", "VFM", "vfSteady", "vfCool", "vfCoolAt", "vfPulse", "wlQ", "wlAt", "wlPoint"]);
let n = 0;
const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const fin = (o, m) => { for (const k in o) if (typeof o[k] === "number") ok(Number.isFinite(o[k]), `${m}.${k} finite (${o[k]})`); };
const in01 = (v, m) => ok(v >= 0 && v <= 1 && Number.isFinite(v), `${m} in [0,1]: ${v}`);

/* 1. EQE(J): 최대 0.773(8.5 mA), 350 mA 0.652·드룹 15.6 %·오제 22.7 %, 1.5 A 0.544·29.6 %·35.7 %, 85 °C 0.586, 같은 빛 295 mA(19 %) */
{
  near(M.EQE_MAX, 0.773, 0.0005, "EQE max");
  const a = M.eqeAt(0.35), b = M.eqeAt(1.5);
  near(a.eqe, 0.652, 0.0005, "EQE 350 mA"); near(a.droop, 0.156, 0.0005, "droop 350"); near(a.auger, 0.227, 0.0005, "Auger 350");
  near(b.eqe, 0.544, 0.0005, "EQE 1.5 A"); near(b.droop, 0.296, 0.0005, "droop 1.5 A"); near(b.auger, 0.357, 0.0005, "Auger 1.5 A");
  near(M.eqeAt(0.35, 85).eqe, 0.586, 0.0005, "EQE 350 mA 85 °C");
  near(M.sameLightI(0.35), 0.295, 0.0005, "same light at peak EQE"); near(0.35 / M.sameLightI(0.35), 1.19, 0.005, "19 % more current");
  near(M.eqeAt(0.0085).eqe, 0.773, 0.001, "8.5 mA near peak");
  for (const I of [0, 1e-6, 1e-3, 1.5, 10]) for (const T of [-40, 25, 150]) { const e = M.eqeAt(I, T); fin(e, `eqe ${I} ${T}`); in01(e.eqe, "eqe"); }
}

/* 2. 원인별 모델: 85 °C·350 mA 비 0.894 / 0.734 / 0.645 / 1.030, 정공 모델 최대 오차 ~0.004(1–190 A/cm²) */
{
  near(M.mechRatio("auger", 0.35, 85), 0.894, 0.0005, "Auger 85");
  near(M.mechRatio("leak", 0.35, 85), 0.734, 0.0005, "leak 85");
  near(M.mechRatio("defect", 0.35, 85), 0.645, 0.0005, "defect 85");
  near(M.mechRatio("hole", 0.35, 85), 1.030, 0.0005, "hole 85");
  near(M.mechRatio("auger", 0.35, 85), M.lx1Ratio(0.35, 85), 1e-9, "Auger model = lxPoint");
  ok(M.mechFitErr("leak", 0.1, 1000) < 1e-9 && M.mechFitErr("defect", 0.1, 1000) < 1e-9, "leak/defect identical at 25 °C");
  near(M.mechFitErr("hole", 1, 190), 0.004, 0.0006, "hole fit max error");
  for (const T of [45, 85, 125]) { ok(M.mechRatio("hole", 0.35, T) > 1, "hole > 1 at " + T); for (const k of ["auger", "leak", "defect"]) ok(M.mechRatio(k, 0.35, T) < 1, k + " < 1"); }
  near(M.mechRatio("hole", 1.5, 85), 1.073, 0.0005, "hole 1.5 A 85");
  for (const k of ["auger", "leak", "defect", "hole"]) for (const J of [0, 1e-6, 0.1, 1000, 1e5]) for (const T of [-40, 25, 150]) in01(M.mechIQE(k, J, T), `mech ${k} ${J} ${T}`);
  for (const k of ["auger", "leak", "defect", "hole"]) for (const I of [0.05, 1.5]) for (const T of [25, 125]) ok(Number.isFinite(M.mechRatio(k, I, T)), "ratio finite");
}

/* 3. EBL(6장 eblLeak와 같은 모델): Φ_B(0.2) 0.477, 누설 0.11 % / 3.0 %(85), IQE 0.766 / 0.671(누설 없이 0.689), 고온/저온 0.871;
      x=0 Φ_B 0.331·28 %·IQE 0.567, 85 °C 94 %·0.052, x=0.1 2.4 % / 32 % */
{
  near(M.eblPhi(0.2), 0.477, 0.001, "Φ_B Al 0.2"); near(M.eblPhi(0), 0.331, 0.001, "Φ_B no EBL");
  let e = M.eblPoint(0.2, 0.35, 25); near(e.leak * 100, 0.11, 0.006, "leak x0.2 25"); near(e.iqe, 0.766, 0.0005, "IQE with EBL"); near(e.vR, 6e6, 0.1e6, "v_R 25 °C");
  const e85 = M.eblPoint(0.2, 0.35, 85); near(e85.leak * 100, 3.0, 0.05, "leak x0.2 85"); near(e85.iqe, 0.671, 0.0005, "IQE x0.2 85"); near(e85.iqe0, 0.689, 0.0005, "IQE 85 no leak");
  near(e85.iqe / e.iqe * 450 / 452.4, 0.871, 0.0005, "hot/cold with leak");
  e = M.eblPoint(0, 0.35, 25); near(e.leak, 0.28, 0.005, "leak no EBL"); near(e.iqe, 0.567, 0.0005, "IQE no EBL"); near(e.iqe0, 0.767, 0.0005, "IQE no leak");
  e = M.eblPoint(0, 0.35, 85); near(e.leak, 0.94, 0.005, "leak no EBL 85"); near(e.iqe, 0.052, 0.0005, "IQE no EBL 85");
  near(M.eblPoint(0.1, 0.35, 25).leak * 100, 2.4, 0.05, "leak x0.1 25"); near(M.eblPoint(0.1, 0.35, 85).leak * 100, 32, 0.6, "leak x0.1 85");
  for (const x of [0, 0.3]) for (const I of [0, 0.01, 1.5]) for (const T of [25, 125]) {
    const p = M.eblPoint(x, I, T); fin(p, "ebl"); in01(p.leak, "leak"); in01(p.iqe, "iqe"); ok(p.iqe <= p.iqe0 + 1e-12, "leak only lowers IQE");
    if (I > 0) near(p.leak + p.rad + p.srh + p.auger, 1, 1e-6, "fractions sum to 1");
  }
}

/* 4. 우물: d_eff 9 nm 0.839, 15 nm 0.864·EQE 0.734, 6 nm 0.815, QCSE 0.551, 최대점 8.5 → 42 mA */
{
  near(M.wellPoint(3, 1, 0.35, false).iqe, 0.767, 0.0005, "LX-1");
  near(M.wellPoint(3, 3, 0.35, false).iqe, 0.839, 0.0005, "3 wells");
  const w5 = M.wellPoint(3, 5, 0.35, false); near(w5.iqe, 0.864, 0.0005, "5 wells"); near(w5.eqe, 0.734, 0.0005, "5 wells EQE");
  near(w5.iqePk, 0.909, 0.0005, "peak IQE unchanged");
  near(M.wellPoint(6, 1, 0.35, false).iqe, 0.815, 0.0005, "6 nm well"); near(M.wellPoint(6, 1, 0.35, true).iqe, 0.551, 0.0005, "6 nm + QCSE");
  near(M.wellPoint(3, 1, 0.35).Ipk * 1000, 8.5, 0.05, "peak 8.5 mA"); near(w5.Ipk * 1000, 42, 0.5, "peak 42 mA");
  for (const t of [2, 6]) for (const N of [1, 5]) for (const I of [0, 0.05, 1.5]) for (const q of [false, true]) { const w = M.wellPoint(t, N, I, q); fin(w, "well"); in01(w.iqe, "well iqe"); }
}

/* 5. LX-Lamp 자기 가열: 40 → 84.07 → 85.18 → 85.21, 4번, g′ 0.025, 히트싱크 81.0, 솔더점 83.9, 1,700 lm, 34.0 V, 11.9 W,
      칩 0.429 W + 형광체 0.160 W, dQ/dT 약 +0.3 mW/K, R_j 30 → 97.2, 100 → 130, ~410 폭주, R_hs 30 → 306, 50 폭주, 정전압 g′ 0.51·13번·9 K/W 폭주 */
{
  const s = M.lampSolve();
  ok(s.status === "ok" && s.iters === 4, "converges in 4"); near(s.path[1], 84.07, 0.005, "first step"); near(s.path[2], 85.18, 0.005, "2nd");
  near(s.T, 85.21, 0.005, "Tj"); near(s.gain, 0.025, 0.001, "loop gain");
  near(s.g.Ths, 81.0, 0.05, "heatsink"); near(s.g.Tsp, 83.9, 0.05, "solder point"); near(s.lm, 1700, 2, "1,700 lm"); near(s.Vstr, 34.0, 0.05, "string V");
  near(s.Pled, 11.9, 0.05, "LED power"); near(s.lm / s.Pled, 143, 0.5, "143 lm/W"); near(s.g.led.Qc, 0.429, 0.001, "chip heat"); near(s.g.led.Qph, 0.160, 0.001, "phosphor heat");
  near(s.g.led.lm, 142, 0.5, "142 lm per LED"); near(s.g.led.V, 2.83, 0.001, "VF 85");
  const a = M.lampLED(0.35, 84.2), b = M.lampLED(0.35, 86.2);
  near((b.Qc - a.Qc) / 2 * 1000, 0.43, 0.01, "dQc/dT"); near(((b.Qc + b.Qph) - (a.Qc + a.Qph)) / 2 * 1000, 0.3, 0.03, "dQ/dT");
  near(M.lampSolve({ Rj: 30 }).T, 97.2, 0.05, "Rj 30"); near(M.lampSolve({ Rj: 100 }).T, 130, 0.5, "Rj 100");
  ok(M.lampSolve({ Rj: 400 }).status === "ok" && M.lampSolve({ Rj: 410 }).status === "runaway", "Rj runaway ~410");
  near(M.lampSolve({ Rhs: 30 }).T, 306, 0.5, "Rhs 30"); ok(M.lampSolve({ Rhs: 50 }).status === "runaway", "Rhs 50 runaway");
  const cv = M.lampSolve({ mode: "cv" }); ok(cv.status === "ok" && cv.iters === 13, "cv 13 iterations"); near(cv.gain, 0.51, 0.01, "cv gain");
  ok(M.lampSolve({ mode: "cv", Rhs: 8 }).status === "ok" && M.lampSolve({ mode: "cv", Rhs: 9 }).status === "runaway", "cv runaway at 9 K/W");
  // 극단: 모든 슬라이더 끝
  for (const mode of ["cc", "cv"]) for (const I of [0.05, 1]) for (const Rj of [1, 1000]) for (const Rhs of [1, 100]) for (const Ta of [0, 60]) {
    const r = M.lampSolve({ mode, I, Rj, Rhs, Ta });
    ok(["ok", "runaway", "slow"].includes(r.status) && r.path.every(Number.isFinite), `lamp ${mode} ${I} ${Rj} ${Rhs} ${Ta}`);
    if (r.status !== "runaway") { ok(r.T >= Ta - 1e-9 && r.T <= M.LAMP.Tmax, "Tj in range"); ok(Number.isFinite(r.lm) && r.lm >= 0, "lm"); }
  }
  ok(M.lampSolve({ I: 0 }).T === 40, "zero current: Tj = Ta");
}

/* 6. 칩 크기: 0.5 / 1 / 2 mm² → 423 / 350 / 314 mA, 106 / 43.8 / 19.6 A/cm², 109 / 85 / 75 °C, IQE 0.58 / 0.69 / 0.76, 109 / 143 / 166 lm/W;
      초기 3,000원, 전기 약 58,000원; 최적 4.2 mm²(183), 3,000 h 1.2 mm², 400원/mm² 1.9 mm² */
{
  const s05 = M.sizeSolve(0.5), s1 = M.sizeSolve(1), s2 = M.sizeSolve(2);
  near(s05.I, 0.423, 0.001, "0.5 I"); near(s05.J, 106, 0.5, "0.5 J"); near(s05.Tj, 109, 0.5, "0.5 Tj"); near(s05.iqe, 0.58, 0.005, "0.5 iqe"); near(s05.lmW, 109, 0.5, "0.5 lm/W");
  near(s1.I, 0.350, 0.001, "1 I"); near(s1.J, 43.75, 0.1, "1 J"); near(s1.Tj, 85.2, 0.1, "1 Tj"); near(s1.iqe, 0.69, 0.005, "1 iqe"); near(s1.lmW, 143, 0.5, "1 lm/W");
  near(s2.I, 0.314, 0.001, "2 I"); near(s2.J, 19.6, 0.05, "2 J"); near(s2.Tj, 75, 0.6, "2 Tj"); near(s2.iqe, 0.76, 0.005, "2 iqe"); near(s2.lmW, 166, 0.5, "2 lm/W");
  near(s2.lmW / s1.lmW - 1, 0.16, 0.01, "+16 %");
  const c = M.sizeCost(s1, 30000, 100); near(c.init, 3000, 1e-9, "init"); near(c.elec, 58000, 500, "electricity");
  const g = M.sizeGrid(40);
  const o1 = M.sizeOpt(g, 30000, 100); near(o1.s.a, 4.2, 0.1, "opt area"); near(o1.s.lmW, 183, 1, "opt lm/W");
  near(M.sizeOpt(g, 3000, 100).s.a, 1.2, 0.05, "opt 3,000 h"); near(M.sizeOpt(g, 30000, 400).s.a, 1.9, 0.1, "opt 400 원");
  ok(M.sizeOpt(g, 0, 20) && M.sizeOpt(g, 60000, 500), "opt exists at extremes");
  for (const s of g) { if (s.feasible) { fin(s, "size " + s.a); in01(s.iqe, "size iqe"); } else ok(Number.isNaN(s.I), "infeasible marked"); }
  ok(!g[0].ok, "smallest chip infeasible (J or Tj limit)");
}

/* 7. 열 드룹: LX-1 0.894, 1.5 A 0.863, 125 °C 0.820, −40 °C 1.11; LX-R 25 °C IQE 0.800·누설 8.8 %·EQE 0.448, 85 °C IQE 0.581·누설 30 %·632.2 nm, 비 0.718, 누설 없이 0.924 */
{
  near(M.lx1Ratio(0.35, 85), 0.894, 0.0005, "LX-1 85"); near(M.lx1Ratio(1.5, 85), 0.863, 0.0005, "LX-1 1.5 A");
  near(M.lx1Ratio(0.35, 125), 0.820, 0.0005, "LX-1 125"); near(M.lx1Ratio(0.35, -40), 1.11, 0.005, "LX-1 −40");
  const r25 = M.redPoint(0.35, 25), r85 = M.redPoint(0.35, 85);
  near(r25.iqe, 0.800, 0.0005, "red IQE 25"); near(r25.leak, 0.088, 0.0005, "red leak 25"); near(r25.eqe, 0.45, 0.003, "red EQE (LX 0.45)");
  near(r85.iqe, 0.581, 0.0005, "red IQE 85"); near(r85.leak, 0.30, 0.005, "red leak 85"); near(r85.lam, 632.2, 1e-9, "red λ 85");
  near(M.redRatio(0.35, 85), 0.72, 0.003, "LX-R hot/cold 0.72"); near(M.redRatio(0.35, 85, true), 0.924, 0.0005, "red no leak");
  for (const T of [-40, 150]) for (const I of [0, 0.01, 1.5]) { fin(M.redPoint(I, T), "red"); in01(M.redPoint(I, T).iqe, "red iqe"); ok(Number.isFinite(M.lx1Ratio(I || 0.01, T)), "lx1 ratio"); }
  ok(M.redRatio(0, 85) === 0 && M.lx1Ratio(0, 85) === 0, "zero current ratio = 0, no NaN");
}

/* 8. V_F 방법: 1 mA 2.474 / 2.354 V, 120 mV → 85 °C; DC 1.5 A 76.1 °C, t_d 10 µs −0.26 K, 1 µs −18 K, 1 ms −2.9 K; 350 mA 32.4 °C;
      펄스 1.5 A 10 µs 1 % → 25.5 °C, 1 ms 50 % → 51.5 °C */
{
  near(M.VFM.V1, 2.474, 1e-9, "V1"); near(M.VFM.V1 + M.VFM.K * 60, 2.354, 1e-9, "85 °C sense V"); near(25 + -0.120 / M.VFM.K, 85, 1e-9, "quiz 120 mV");
  near(M.VFM.st[0].R + M.VFM.st[1].R, 3.0, 1e-9, "Rth,j-sp = 3.0");
  near(M.vfSteady(1.5).Tj, 76.1, 0.05, "DC 1.5 A"); near(M.vfSteady(0.35).Tj, 32.4, 0.05, "DC 350 mA");
  near(M.vfCool(1.5, 1e-5).err, -0.26, 0.01, "td 10 µs"); near(M.vfCool(1.5, 1e-6).err, -18, 0.5, "td 1 µs"); near(M.vfCool(1.5, 1e-3).err, -2.9, 0.05, "td 1 ms");
  near(M.vfPulse(1.5, 1e-5, 0.01).Tend, 25.5, 0.05, "pulse cold"); near(M.vfPulse(1.5, 1e-3, 0.5).Tend, 51.5, 0.05, "pulse 1 ms 50 %");
  near(M.vfPulse(1.5, 1e-3, 1).Tend, M.vfSteady(1.5).Tj, 1e-3, "duty 100 % = DC");
  for (const I of [0.1, 1.5]) for (const w of [1e-5, 1]) for (const u of [0.01, 1]) {
    const p = M.vfPulse(I, w, u); ok(Number.isFinite(p.Tend) && p.Tend >= 25 && p.Tend <= M.vfSteady(I).Tj + 1e-6, "pulse range");
    for (const t of [0, w / 2, w, p.P * 0.99]) ok(Number.isFinite(p.at(t)) && p.at(t) >= 25 - 1e-9, "pulse waveform");
  }
  for (const td of [1e-6, 1e-2]) fin(M.vfCool(0.1, td), "cool");
}

/* 9. 파장: DC 350 mA 85.2 °C·452.4 nm, 펄스 450.6, 1 mA DC 455.5, 700 mA DC 150 °C·454.4, QCSE 10 mA → 350 mA 3 nm */
{
  near(M.wlQ(0.01) - M.wlQ(0.35), 3, 1e-9, "QCSE 3 nm"); near(M.wlAt(0.01, 25), 453.0, 1e-9, "10 mA 453.0");
  let p = M.wlPoint(0.35, 40, "dc"); near(p.Tj, 85.2, 0.05, "DC Tj"); near(p.lam, 452.4, 0.02, "DC λ");
  near(M.wlPoint(0.35, 40, "pulse").lam, 450.6, 1e-9, "pulse λ");
  near(M.wlPoint(0.001, 40, "dc").lam, 455.5, 0.06, "1 mA DC");
  p = M.wlPoint(0.7, 40, "dc"); near(p.Tj, 150, 0.5, "700 mA Tj"); near(p.lam, 454.4, 0.05, "700 mA λ");
  for (const I of [0, 1e-3, 0.7]) for (const Ta of [0, 60]) for (const m of ["dc", "pulse"]) { const q = M.wlPoint(I, Ta, m); fin(q, "wl"); }
}

console.log(`droop-sims: ${n} checks passed`);
