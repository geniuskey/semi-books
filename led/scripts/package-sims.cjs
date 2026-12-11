#!/usr/bin/env node
/* 12장 패키지·광학·열(chapters/package.html) 시뮬레이터 회귀 검사. 외부 패키지 없음. */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const { M } = models("package", ["net", "fam", "attach", "spread", "trans", "optic", "beam"], [
  "PK", "PK_EFF", "PK_LER", "pkQth", "pkLED", "pkPsi", "pkStack", "pkLayers", "pkNet", "pkG", "pkSolve", "pkTemps",
  "FAM", "famPoint", "ATT", "attPoint", "spreadR", "spreadOpt", "trLadder", "trStep", "trAt", "trStructure",
  "OPT", "optLEE", "optMC", "optDomeMin", "beamM", "beamDist"]);
let n = 0;
const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const fin = (v, m) => ok(Number.isFinite(v), `${m}: ${v}`);

/* 백색 변환·열소광(1장·LX 표) */
near(M.PK_EFF, 0.737, 0.001, "청색 1 W당 백색 0.737 W");
near(M.PK_LER, 353, 1.5, "LX-W LER 353");
near(M.pkQth(85), 0.97, 1e-9, "형광체 열소광 85 °C 0.97");
ok(M.pkQth(-1000) === 1 && M.pkQth(5000) === 0, "열소광 범위 0–1");

/* 층별 열저항(LX 노트·그림 12-3) */
const net = M.pkNet({}), st = net.st, R = (i) => st[i].R;
near(R(0), 0.048, 0.002, "GaN·Ag"); near(R(1), 0.877, 0.005, "AuSn 범프");
near(R(0) + R(1), 0.925, 0.01, "칩+범프 약 0.9(8장 분해)");
near(st[2].r1, 0.613, 0.005, "AlN 1차원 0.61"); near(st[2].rs, 1.24, 0.01, "AlN 퍼짐 1.24"); near(R(2), 1.853, 0.01, "AlN 1.85");
near(R(3), 0.216, 0.005, "솔더 0.22"); near(R(2) + R(3), 2.07, 0.01, "세라믹+솔더 2.07(약 2.1)");
near(net.Rj, 3.0, 0.01, "R_th,j-sp 2.99 ≈ LX 3.0");
near(R(4), 2.85, 0.01, "구리 박 퍼짐 2.85"); near(st[4].r1, 0.004, 0.001, "구리 1차원 0.004"); near(st[4].Bi, 0.13, 0.005, "구리 Bi 0.13");
near(R(5), 1.60, 0.005, "절연층 1.60"); near(R(6), 0.51, 0.005, "Al 0.51"); near(R(7), 0.037, 0.002, "TIM 0.04");
near(net.Rb, 5.0, 0.01, "보드 5.00 ≈ LX 5.0");
near(net.Rspread, 4.59, 0.02, "퍼짐 몫 4.6"); near(net.Rj + net.Rb, 7.99, 0.02, "층 합 8.0");
near(M.pkNet({ cer: "alo" }).Rj, 13.5, 0.05, "Al₂O₃ R_j-sp 13.5");
near(M.pkNet({ cer: "alo" }).st[2].R, 12.36, 0.05, "Al₂O₃ 세라믹 층 12.4");
near(M.pkNet({ dk: 8 }).Rb, 2.93, 0.02, "절연층 k 8 → 보드 2.9");
near(M.pkNet({ cu: 70 }).Rb, 3.89, 0.02, "2 oz 구리 → 보드 3.9");
near(0.5e-3 / (170 * 4.8e-6), 0.613, 0.001, "식 예: AlN 0.61");
ok(0.5e-3 / (0.2 * 4.8e-6) > 500, "실리콘 봉지재 같은 두께 520 K/W");

/* LX-Lamp 반복(LX 노트·퀴즈) */
const s = M.pkSolve({});
ok(s.status === "ok", "LX-Lamp 수렴");
near(s.path[1], 84.07, 0.005, "1단계 84.07"); ok(s.path.length - 1 === 4, "4단계에 수렴(8장과 같음)"); near(s.path[2], 85.18, 0.01, "2단계 85.18"); near(s.path[3], 85.21, 0.01, "3단계 85.21");
near(s.T, 85.2, 0.05, "T_j 85.2"); near(s.Ths, 81.0, 0.05, "히트싱크 81.0"); near(s.Tsp, 83.9, 0.05, "솔더점 83.9");
near(s.led.Qc, 0.429, 0.001, "칩 열 0.429"); near(s.led.Qph, 0.160, 0.001, "형광체 열 0.160"); near(s.Qtot, 7.07, 0.01, "12개 7.07 W");
near(s.led.V, 2.83, 0.005, "V_F 2.83"); near(s.led.lm, 141.7, 0.3, "LED 1개 141.7 lm"); near(s.led.white, 0.402, 0.002, "백색 0.40 W");
near(s.lm, 1700, 3, "1,700 lm"); near(s.lmLum, 1530, 3, "기구 1,530 lm"); near(s.Vstr, 34.0, 0.05, "스트링 34.0 V");
near(s.Pled, 11.9, 0.05, "LED 11.9 W"); near(s.Pin, 12.9, 0.05, "입력 12.9 W"); near(s.sys, 118, 1, "118 lm/W");
{ // 8장(droop.html)의 LX-Lamp 반복이 주인: 같은 출발점·기준·경로
  const D = models("droop", ["eqe", "lamp"], ["lampSolve"]).M.lampSolve();
  ok(D.path.length === s.path.length, "8장과 반복 수 같음"); s.path.forEach((t, k) => near(t, D.path[k], 1e-9, "8장과 같은 경로 " + k));
}
const sStack = M.pkSolve({ Rj: net.Rj, Rb: net.Rb });
near(sStack.T, 85.2, 0.05, "층 모델 R로도 85.2");
const hsShare = (s.Ths - 40) / (s.T - 40); near(hsShare, 0.9, 0.01, "상승의 90 %가 히트싱크");
near(12 * 5.8, 69.6, 1e-9, "LED 하나에서 본 히트싱크 69.6");
const half = M.pkSolve({ Rhs: 2.9 }); near(half.T, 64, 1, "R_hs 반 → 64 °C"); near(s.T - half.T, 21, 1, "약 21 K 하강");
near(half.lm / s.lm, 1.05, 0.01, "광속 약 5 % 증가");
near(M.pkSolve({ cer: "alo", Rj: M.pkNet({ cer: "alo" }).Rj }).T, 90, 1.5, "Al₂O₃ T_j 약 90");
near(M.pkSolve({ I: 0.7 }).T, 150, 1, "0.7 A → 약 150 °C");
near(M.pkSolve({ I: 0.7 }).lm / s.lm, 1.5, 0.03, "0.7 A 광속 1.5배");
near(M.pkSolve({ Rhs: 20 }).T, 196, 1, "R_hs 20 → 약 196 °C");
{ const Tn = (o) => { const r = M.pkNet(o); return M.pkSolve({ Rj: r.Rj, Rb: r.Rb }).T; }, T0 = Tn({});
  near(Tn({ cu: 70 }) - T0, -0.67, 0.05, "퀴즈: 구리 2 oz −0.7 K"); near(Tn({ cov: 0.35 }) - T0, -0.11, 0.03, "퀴즈: 덮임률 35 % −0.1 K");
  ok(Math.abs(Tn({ tc: 0.3 }) - T0) < 0.05, "퀴즈: 세라믹 0.3 mm 거의 0"); }
// 극단 입력
for (const o of [{ I: 0.05 }, { I: 1.5 }, { I: 1.5, Rhs: 20, Rb: 30, Rj: 30, Ta: 60 }, { Rhs: 0.5, Rb: 0.5, Rj: 0.5, Ta: 0 }, { I: 0 }]) {
  const r = M.pkSolve(o); fin(r.T, "반복 T " + JSON.stringify(o)); fin(r.lm, "광속 " + JSON.stringify(o)); ok(r.lm >= 0 && r.T >= (o.Ta == null ? 40 : o.Ta) - 1e-9, "물리 범위 " + JSON.stringify(o));
}
ok(M.pkSolve({ I: 1.5, Rhs: 20, Rb: 30, Rj: 30, Ta: 60 }).status !== "slow", "극단에서 결론(수렴 또는 폭주)");
/* 그림 12-3·LX 노트의 단계별 온도 강하, 루프 이득, 기구 열·빛 수지 */
near(s.T - s.Tsp, 1.3, 0.05, "R_j-sp 강하 1.3 K"); near(s.Tsp - s.Ths, 2.9, 0.05, "보드 강하 2.9 K"); near(s.Ths - 40, 41, 0.1, "히트싱크 41 K"); near(s.T - 40, 45, 0.3, "상승 45 K");
near(40 + 5.8 * 7.07, 81.0, 0.05, "식 81.0"); near(81.0 + 5.0 * 0.589, 83.9, 0.05, "식 83.9"); near(83.9 + 3.0 * 0.429, 85.2, 0.05, "식 85.2");
ok(Math.abs(s.path[3] - s.T) < 0.01, "세 번 만에 0.01 K 안");
{ const q = (T) => { const l = M.pkLED(0.35, T); return l.Qc + l.Qph; }, dQ = (q(86) - q(84)) / 2;
  near(dQ * 1e3, 0.3, 0.1, "1 K당 발열 약 0.3 mW"); near(dQ * (12 * 5.8 + 5.0) + (M.pkLED(0.35, 86).Qc - M.pkLED(0.35, 84).Qc) / 2 * 3.0, 0.025, 0.01, "루프 이득 약 0.025(8장)"); }
near(s.Pin - s.Pled, 1.0, 0.1, "드라이버 손실 약 1.0 W"); near(12 * s.led.white * 0.9, 4.4, 0.1, "기구 밖 빛 약 4.4 W");
near(s.Pin - 12 * s.led.white * 0.9, 8.5, 0.15, "입력 중 열 약 8.5 W");
near(M.pkLED(0.35, 25).Qph, 0.165, 0.003, "형광체 열 25 °C 0.165 W(11장)"); near(M.pkLED(0.35, 25).lm, 163, 1, "25 °C 163 lm");
const temps = M.pkTemps(st, s.led.Qc, s.led.Qph, s.Tsp);
near(temps[0][0], s.T, 0.05, "층 온도 맨 위 = T_j"); near(temps[7][1], s.Ths, 0.05, "층 온도 맨 아래 = T_hs");
for (const k of [{ dk: 0.3, dt: 200 }, { dk: 8, dt: 30, cu: 105 }, { cer: "alo", tc: 1.5 }, { tc: 0.2 }]) { const r = M.pkNet(k); fin(r.Rj + r.Rb, "층 구조 " + JSON.stringify(k)); ok(r.st.every((x) => x.R > 0), "R > 0"); }

/* 패키지 형태 비교 */
const fam = (id, fr = 1, Ta = 40, rs = 1) => M.famPoint(M.FAM.find((f) => f.id === id), fr, Ta, rs);
near(fam("t5").lm, 9.2, 0.5, "포탄형 9 lm"); near(fam("plcc").lm, 43.5, 1, "PLCC 44 lm"); near(fam("cer").lm, 154.5, 1, "세라믹 155 lm"); near(fam("cob").lm, 1504, 10, "COB 1,500 lm");
for (const f of M.FAM) { const p = M.famPoint(f, 1, 40, 1); ok(p.lmW > 140 && p.lmW < 170, "정격 lm/W 145–165: " + f.id); ok(!p.over && !p.hot, "정격에서 한계 안: " + f.id); }
{ const rng = { t5: [150, 250, 5, 10], plcc: [15, 40, 20, 60], cer: [2, 6, 100, 300], cob: [0.2, 1, 1000, 20000], csp: [1, 3, 100, 250] };
  for (const f of M.FAM) { const r = rng[f.id], p = M.famPoint(f, 1, 40, 1), Rt = f.Rjc / f.n; ok(Rt >= r[0] && Rt <= r[1], "표 R_th 범위 " + f.id + " " + Rt); ok(p.lm >= r[2] && p.lm <= r[3], "표 광속 범위 " + f.id + " " + p.lm); } }
ok(M.FAM.find((f) => f.id === "cob").n === 36, "COB 칩 36개");
near(M.famPoint(M.FAM[0], 1, 40, 1).P, 0.06, 0.006, "포탄형 20 mA·0.06 W");
const dens = M.FAM.map((f) => M.famPoint(f, 1, 40, 1).lm / f.area); ok(dens[4] === Math.max(...dens), "CSP lm/mm² 최대");
const hot = M.FAM.map((f) => M.famPoint(f, 1, 40, 4).Tj - 40); ok(hot[3] === Math.max(...hot), "배율 4에서 COB가 가장 뜨거움");
for (const f of M.FAM) for (const fr of [0.1, 3]) for (const Ta of [0, 85]) for (const rs of [0.25, 4]) { const p = M.famPoint(f, fr, Ta, rs); fin(p.Tj, "fam Tj"); fin(p.lm, "fam lm"); ok(p.lm >= 0, "fam lm ≥ 0"); }

/* 다이 접합 */
const at = (o) => M.attPoint(o);
near(at({ flip: true, mat: "ausn", t: 10 }).Rchip, 0.925, 0.01, "플립칩 AuSn 칩+범프 0.93");
near(at({ flip: true, mat: "ausn", t: 10 }).Rj, 2.99, 0.01, "R_j-sp 2.99");
near(at({ flip: false, mat: "ausn", t: 10 }).Rchip, 4.96, 0.05, "수평형 약 5.0");
near(at({ flip: false, mat: "ausn", t: 10 }).Rj, 7.02, 0.05, "수평형 R_j-sp 7.0");
near(at({ flip: false, mat: "ausn", t: 10 }).Rj / 2.99, 2.35, 0.05, "2.3배");
near(M.pkSolve({ Rj: at({ flip: false, mat: "ausn", t: 10 }).Rj }).T, 87.0, 0.05, "수평형 LX-Lamp 87.0");
near(at({ flip: true, mat: "ausn", t: 10, voids: 0.5 }).Rj, 3.87, 0.02, "보이드 50 % 3.87");
near(at({ flip: true, mat: "sil", t: 10 }).Rj, 252, 2, "실리콘 범프 약 250");
near(M.pkSolve({ Rj: at({ flip: true, mat: "sil", t: 10 }).Rj }).T, 217.5, 0.6, "약 217 °C");
near(150e-6 / (35 * 1e-6), 4.29, 0.01, "사파이어 4.3 K/W");
near(1.5e-3 / (318 * Math.PI * Math.pow(12.5e-6, 2)), 9600, 200, "금선 약 9,600 K/W");
for (const flip of [true, false]) for (const mat of Object.keys(M.ATT)) for (const t of [2, 50]) for (const v of [0, 0.8]) { const r = at({ flip, mat, t, voids: v }); fin(r.Rj, "attach"); ok(r.Rj > 0, "attach R > 0"); }

/* 열 퍼짐 */
const sp0 = M.spreadR({ a: 1, b: 3.5, t: 0.5, k: 170, h: 5000 });
near(sp0.r1, 0.24, 0.005, "1차원 0.24"); near(sp0.rs, 2.06, 0.01, "퍼짐 2.06"); near(sp0.rh, 16.3, 0.05, "바닥 16.3");
near(M.spreadOpt({ a: 1, b: 3.5, k: 170, h: 5000 }).t, 0.7, 0.05, "최적 약 0.7 mm");
near(M.spreadOpt({ a: 1, b: 3.5, k: 170, h: 1e5 }).t, 0.6, 0.05, "h 10⁵ 최적 약 0.6 mm");
near(M.spreadR({ a: 1, b: 3.5, t: 0.5, k: 170, h: 1e5 }).rh, 0.82, 0.01, "h 10⁵ 바닥 0.8");
ok(M.spreadR({ a: 1, b: 3.5, t: 0.5, k: 25, h: 5000 }).R - sp0.R > 2, "Al₂O₃ 수 K/W 증가");
near(M.spreadR({ a: 3, b: 3, t: 0.5, k: 170, h: 5000 }).rs, 0, 1e-12, "a = b면 퍼짐 0");
ok(M.pkPsi(0.999, 1, 1) < 1e-3 && M.pkPsi(1e-6, 0, Infinity) === 0, "ψ 양 끝");
for (const a of [0.2, 3]) for (const b of [1, 30]) for (const t of [0.05, 5]) for (const h of [1e3, 2e5]) for (const k of [25, 400]) { const r = M.spreadR({ a, b: Math.max(a, b), t, k, h }); fin(r.R, "spread"); ok(r.rs >= 0 && r.r1 > 0, "spread 부호"); }

/* 과도 응답 */
const tr = M.trStep({});
near(tr.TjSS, 85.2, 0.05, "정상 85.2"); near(tr.Tj[tr.Tj.length - 1], tr.TjSS, 0.5, "3×10⁴ s에서 정상 근처");
near(M.trAt(tr, "Tj", 1e-3) - 40, 0.38, 0.05, "1 ms 0.4 K"); near(M.trAt(tr, "Tj", 1) - 40, 4.1, 0.2, "1 s 4 K");
const rise = tr.TjSS - 40, tFind = (f) => tr.t.find((t, i) => tr.Tj[i] - 40 >= f * rise);
near(tFind(0.5) / 60, 18, 1.5, "50 % 약 18분"); near(tFind(0.9) / 60, 75, 5, "90 % 약 75분");
const rc = M.trStep({ Qph: 0, n: 200, t1: 1 }), chipR = 0.925 * 0.429;
near(chipR, 0.40, 0.01, "칩 단 0.40 K");
near(rc.t.find((t, i) => rc.Tj[i] - 40 >= 0.632 * chipR) * 1e3, 0.46, 0.06, "칩 단 63 % 약 0.46 ms");
const L0 = M.pkLayers({}); near(L0[0].C, 4.8e-4, 1e-9, "칩 C"); near(L0[2].C, 0.0148, 0.0002, "AlN C 0.015"); near(L0[6].C, 3.27, 0.01, "Al C 3.3");
near(0.925 * 4.8e-4 * 1e3, 0.44, 0.02, "칩 τ 약 0.45 ms"); near(1.853 * L0[2].C * 1e3, 27, 1, "세라믹 τ 27 ms"); near(5.8 * 270 / 60, 26, 0.2, "히트싱크 τ 26분");
const sf0 = M.trStructure(tr.lad), sf5 = M.trStructure(M.trStep({ voids: 0.5 }).lad);
near(sf5[sf5.length - 1][0] - sf0[sf0.length - 1][0], 0.88, 0.02, "보이드 50 % 구조 함수 0.9 K/W 밀림");
ok(sf0.every((p, i) => i === 0 || (p[0] >= sf0[i - 1][0] && p[1] >= sf0[i - 1][1])), "구조 함수 단조");
for (const o of [{ voids: 0.8, tim: 1, Csink: 45 }, { tim: 0.05, Csink: 1350 }]) { const r = M.trStep(o); ok(r.Tj.every(Number.isFinite), "과도 유한 " + JSON.stringify(o)); ok(r.Tj.every((v, i) => i === 0 || v >= r.Tj[i - 1] - 1e-9), "가열 곡선 단조"); }

/* 봉지재 광학 */
const od = M.optMC({ shape: "dome" }), of = M.optMC({ shape: "flat" });
near(od.eta, 0.99, 0.01, "돔 η 0.99"); near(od.total, 0.84, 0.01, "돔 패키지 밖 0.84");
near(of.eta, 0.93, 0.01, "평평 η 0.93"); near(M.optMC({ shape: "flat", Rf: 0.6 }).eta, 0.79, 0.01, "평평 R 0.6 → 0.79");
ok(M.optMC({ shape: "dome", Rd: 0.55 }).eta < od.eta - 0.01, "돔이 n·r보다 작으면 손실");
near(M.optDomeMin(1.41), 0.705, 0.001, "n·r = 0.71 mm");
near(1 - M.optMC({ shape: "dome", alpha: 0.1 }).eta / od.eta, 0.15, 0.02, "α 1 cm⁻¹ 약 15 % 손실");
near(M.optLEE(1), 0.74, 1e-9, "공기 LEE 0.74"); near(M.optLEE(1.41), 0.85, 1e-9, "1.41 LEE 0.85"); near(M.optLEE(1.53), 0.86, 1e-9, "1.53 LEE 0.86 (9장 표 최댓값)");
near(Math.pow(0.41 / 2.41, 2), 0.029, 0.001, "수직 프레넬 2.9 %");
near(Math.asin(1 / 1.41) * 180 / Math.PI, 45.2, 0.05, "실리콘 → 공기 임계각 45.2°");
near(Math.asin(1 / 2.45) * 180 / Math.PI, 24.1, 0.05, "GaN → 공기 24.1°"); near(Math.asin(1.41 / 2.45) * 180 / Math.PI, 35.1, 0.05, "GaN → 실리콘 35.1°");
near(5.8 * 270, 1570, 10, "히트싱크 τ 1,570 s"); near(0.3 * 900, 270, 1e-9, "Al 300 g 270 J/K");
for (const shape of ["dome", "flat", "none"]) for (const nn of [1.3, 1.6]) for (const Rd of [0.55, 2.5]) for (const Rf of [0.5, 0.98]) for (const al of [0, 0.3]) {
  const r = M.optMC({ shape, n: nn, Rd, Rf, alpha: al, N: 600 }); ok(r.eta >= 0 && r.eta <= 1 && r.total <= 1 && Number.isFinite(r.total), "광학 범위");
  ok(Math.abs(r.eta + r.absF + r.absV - 1) < 0.02 || shape === "none", "에너지 보존 " + shape);
}

/* 배광 */
const bl = M.beamDist({ mode: "lamb" });
near(bl.I0, 52.0, 0.1, "LX-W 52 cd (2장)"); near(bl.fwhm, 120, 0.5, "FWHM 120°"); near(bl.F, 163.5, 0.5, "광속 보존");
near(M.beamDist({ mode: "lamb", Phi: 141.8 }).I0, 45.1, 0.1, "85 °C 45.1 cd");
near(M.beamM(30), 20.0, 0.1, "30° → m 20.0");
const bt = M.beamDist({ mode: "tir", fwhm: 30 }); near(bt.I0, 492, 2, "TIR 30° 492 cd"); near(bt.I0 / bl.I0, 9.5, 0.1, "9.5배"); near(bt.F, 147, 0.5, "147 lm 나감"); near(bt.I0 / 4, 123, 0.5, "2 m 123 lx");
near(bl.I0 / 4, 13, 0.1, "램버시안 2 m 13 lx");
near(0.9 * 163.5 * 21 / (2 * Math.PI), 492, 1, "식 예 490 cd");
const br = M.beamDist({ mode: "refl", fwhm: 30, thc: 40 }); near(br.I0, 341, 2, "반사경 341 cd");
near(M.beamDist({ mode: "refl", fwhm: 30, thc: 20 }).I0, 486, 2, "반사경 θc 20° 486 cd");
near(M.beamDist({ mode: "tir", fwhm: 10 }).I0, 4300, 50, "10° 약 4,300 cd");
for (const mode of ["lamb", "tir", "refl"]) for (const fw of [6, 90]) for (const thc of [10, 70]) { const b = M.beamDist({ mode, fwhm: fw, thc, eta: 0.7 }); fin(b.I0, "beam I0"); ok(b.F <= 163.5 * 1.001 && b.F > 0, "광속 ≤ 입력 " + mode); }

console.log(`package-sims: ${n} checks passed`);
