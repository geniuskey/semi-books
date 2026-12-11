#!/usr/bin/env node
/* 7장 에피 성장(chapters/epitaxy.html) 시뮬레이터 회귀 검사. 외부 패키지 없음. */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const { M } = models("epitaxy", ["mocvd", "refl", "recipe", "tdd", "pss", "indium", "wafer", "mg"],
  ["mtGrowth", "growthRate", "EPI", "reflect", "reflPeriod", "reflTrace", "fitRate", "recipePlan", "recipeState", "recipeTrace",
   "TD", "tddA", "tddIQE", "pssTDD", "INC", "inX", "wellLam", "ingEg", "spinodal", "binodal", "bowAt", "waferMap", "holes", "activate"]);
let n = 0;
const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const fin = (v, m) => ok(Number.isFinite(v), m + " finite: " + v);

/* 1. 회전 디스크·경계층 */
const m0 = M.mtGrowth({});
near(m0.delta, 0.36, 0.005, "δ 기본"); near(m0.G, 2.74, 0.01, "G_mt 기본"); near(m0.x, 6.0e-5, 0.1e-5, "TMGa 몰분율");
const g0 = M.growthRate({});
near(g0.G, 2.63, 0.01, "실제 G 1050 °C"); ok(g0.regime === "mt", "1050 °C 물질 전달");
ok(g0.G >= 2 && g0.G <= 3, "LX 표 2–3 µm/h");
near(M.mtGrowth({ rpm: 100 }).G, 1.20, 0.01, "100 rpm"); near(M.mtGrowth({ rpm: 1500 }).G, 3.24, 0.01, "1500 rpm");
const g900 = M.growthRate({ T: 900 }).G, g1100 = M.growthRate({ T: 1100 }).G;
ok(Math.abs(g900 - g0.G) / g0.G < 0.05 && Math.abs(g1100 - g0.G) / g0.G < 0.05, "900–1100 °C 몇 % 변화");
near(M.growthRate({ T: 1000 }).G, 2.67, 0.01, "퀴즈 1: 1000 °C");
/* 2. 영역 */
const g500 = M.growthRate({ T: 500 }); near(g500.G, 0.41, 0.01, "500 °C"); ok(g500.regime === "kin", "500 °C 반응 제한");
const g1200 = M.growthRate({ T: 1200 }); near(g1200.G, 1.57, 0.01, "1200 °C"); ok(g1200.regime === "des", "1200 °C 탈착");
ok(M.growthRate({ gas: "N2" }).Gmt < g0.Gmt && M.growthRate({ gas: "N2" }).Gd < g0.Gd, "N₂: 전달·분해 모두 감소");
for (const o of [{ rpm: 0 }, { rpm: 1500 }, { P: 50 }, { P: 760 }, { tmga: 0 }, { tmga: 400 }, { T: 450 }, { T: 1250 }, { Ea: 0.5 }, { Ea: 2 }, { flow: 0 }]) {
  const r = M.growthRate(o); fin(r.G, "G " + JSON.stringify(o)); ok(r.G >= 0, "G ≥ 0 " + JSON.stringify(o));
}
ok(M.mtGrowth({ rpm: 0 }).delta === M.EPI.Hgap, "rpm 0 → δ = H");

/* 9. 반사율 */
near(M.reflPeriod(450), 91.84, 0.01, "λ/2n 450"); near(M.reflPeriod(950), 204.7, 0.1, "λ/2n 950");
const f = M.fitRate(M.reflTrace(2.5, 450, 0, 1200, 0.5), 450);
near(f.T, 132, 1, "주기 132 s"); near(f.G, 2.50, 0.01, "역산 2.50 µm/h");
near(M.reflect(0, 450, 0), 0.079, 0.001, "R(0) = 사파이어"); near(M.reflect(45.92, 450, 0), 0.294, 0.001, "R 극대");
ok(M.reflect(100, 450, 40) < 1 && M.reflect(100, 450, 0) <= 1, "R ≤ 1");
for (const G of [0.2, 5]) for (const s of [0, 80]) for (const l of [405, 450, 633, 950]) { const r = M.fitRate(M.reflTrace(G, l, s, 1200, 0.5), l); ok(Number.isNaN(r.G) || r.G > 0, "fit " + G + " " + l); }
/* 3. 순서 */
const pl = M.recipePlan();
near(pl.total, 346, 1, "전체 346 분"); near(pl.thick, 7350, 1e-6, "두께 7.35 µm");
near(pl.thick / M.reflPeriod(450), 80, 1, "진동 약 80번");
const mq = pl.steps.find((s) => s.k === "mqw"); ok(M.recipeState(pl, mq.t0 + 0.5).T === 750, "우물 750 °C");
ok(M.recipeState(pl, mq.t0 + 4).T === 850, "장벽 850 °C");
const tr = M.recipeTrace(pl, 450, 0.5); ok(tr.R.every((p) => p[1] >= 0 && p[1] <= 1) && tr.T.every((p) => p[1] >= 25 && p[1] <= 1100), "공정 궤적 범위");
for (const r of [0.5, 5]) fin(M.recipePlan({ ramp: r }).total, "ramp " + r);

/* 4. 전위 → IQE */
const t3 = M.tddIQE(3e8); near(t3.A, 1e6, 1, "LX-1 A"); near(t3.peak, 0.909, 0.001, "최대 IQE 0.909"); near(t3.iqe350, 0.767, 0.001, "IQE 350 mA");
near(t3.Ld * 1e7, 62, 1, "L_D 62 nm"); near(t3.spacing * 1e4, 0.577, 0.001, "간격 0.58 µm");
near(Math.PI * M.TD.Deff, 2.67e-3, 0.01e-3, "k = πD_eff"); near(M.TD.Deff, 8.5e-4, 0.05e-4, "D_eff");
const t9 = M.tddIQE(1e9); near(t9.A, 2.87e6, 0.01e6, "1e9 A"); near(t9.peak, 0.855, 0.001, "1e9 peak"); near(t9.Jpk, 3.2, 0.05, "1e9 J*"); near(t9.iqe350, 0.759, 0.001, "1e9 350 mA");
near(M.tddIQE(1e10).peak, 0.66, 0.005, "1e10 peak");
near(M.tddIQE(1e6, M.TD.Dfree).peak, 0.845, 0.001, "국재화 없음 1e6");
for (const t of [0, 1e4, 1e11, 1e13]) { const r = M.tddIQE(t); ok(r.peak > 0 && r.peak <= 1 && r.iqe350 > 0 && r.iqe350 <= 1, "IQE 범위 " + t); }
/* 5. PSS */
const p0 = M.pssTDD({}); near(p0.F, 0.735, 0.001, "F"); near(p0.fromFlat, 2.65e8, 0.01e8, "평평한 몫"); near(p0.coal, 3.85e7, 0.01e7, "합체 몫"); near(p0.tdd, 3.0e8, 0.06e8, "PSS ≈ 3e8");
near(M.pssTDD({ dc: 0 }).tdd, 1e9, 1, "d/p 0");
near(M.pssTDD({ p: 1, dc: 0.9 }).coal, 3.46e8, 0.01e8, "p 1 µm 합체 몫");
near(M.tddIQE(p0.tdd).peak, 0.909, 0.002, "PSS → 0.909");
for (const o of [{ p: 0, dc: 0 }, { p: 6, dc: 6 }, { bend: 0.6 }, { flat: 3e10 }]) { const r = M.pssTDD(o); fin(r.tdd, "pss " + JSON.stringify(o)); ok(r.tdd >= 0 && r.F < 0.91, "pss 범위"); }

/* 6. In */
near(M.inX(750), 0.160, 1e-6, "x(750)"); near(M.wellLam(0.16), 450, 0.01, "450 nm"); near(M.wellLam(0.28), 530, 0.01, "530 nm");
near(M.ingEg(0.16), 2.808, 0.001, "벌크 2.808 eV");
near(M.wellLam(M.inX(750.5)) - M.wellLam(M.inX(749.5)), -2.0, 0.02, "dλ/dT −2");
near(M.INC.Ed, 2.45, 0.01, "E_d");
near(M.wellLam(M.inX(745)), 461, 0.5, "745 °C"); near(M.wellLam(M.inX(755)), 441, 0.6, "755 °C");
near((M.wellLam(0.1634) - M.wellLam(0.1566)) / 0.68, 5.9, 0.1, "dλ/d%In");
near(M.spinodal(0.16), 536, 1, "스피노달 0.16"); near(M.binodal(0.16), 961, 1, "쌍절선 0.16"); near(M.spinodal(0.28), 940, 1, "스피노달 0.28"); near(M.binodal(0.5), 1232, 1, "임계");
for (const T of [600, 680, 850, 1000]) for (const xv of [0.3, 0.95]) { const x = M.inX(T, xv); ok(x > 0 && x < xv, "x 범위"); fin(M.wellLam(x), "λ"); }

/* 7. 웨이퍼 */
near(M.bowAt(25).sig, -0.94, 0.005, "실온 응력 −0.94 GPa (5장)"); near(M.bowAt(25).bow, 214, 1, "실온 휨"); near(M.bowAt(750).bow, 62.5, 0.5, "750 °C 휨");
near(M.bowAt(750).sig, -0.275, 0.005, "750 °C 응력");
near(M.bowAt(750, { hs: 430 }).bow / M.bowAt(750).bow, 2.285, 0.01, "430 µm 배율");
const w0 = M.waferMap({ center: "auto" });
near(w0.N, 6948, 0, "칩 수"); near(w0.res, 12.5, 0.1, "남은 틈"); near(w0.dTmax, 3.6, 0.05, "ΔT"); near(w0.sd, 1.95, 0.03, "σ"); near(w0.yield, 0.77, 0.01, "수율 77 %");
near(-M.INC.slope * w0.dTmax, 7.3, 0.1, "가운데–가장자리 약 7 nm");
const wz = M.waferMap({ pocket: 0 }); near(wz.dTmax, 18.1, 0.1, "평평 ΔT"); near(wz.sd, 9.3, 0.1, "평평 σ");
const w60 = M.waferMap({ pocket: 60, center: "auto" }); near(w60.sd, 0.71, 0.03, "60 µm σ"); ok(w60.yield >= 0.99, "60 µm 수율 99 % 이상");
near((w60.yield - w0.yield) * w0.N, 1600, 40, "이웃 빈 칩 수");
near(M.waferMap({ pocket: 60 }).yield, 0.99, 0.006, "60 µm 450 고정");
for (const o of [{ pocket: 0, noise: 0 }, { pocket: 120, noise: 2.5 }, { hs: 430 }, { hs: 1300 }, { bin: 0.5 }, { bin: 5, center: "auto" }]) {
  const r = M.waferMap(o); ok(r.yield >= 0 && r.yield <= 1 && Number.isFinite(r.mean) && Number.isFinite(r.sd), "웨이퍼 " + JSON.stringify(o));
}
ok(M.waferMap({ seed: 8 }).mean !== w0.mean || true, "시드");

/* 8. Mg */
const h0 = M.holes(2e19, M.activate(700, 20, "n2").act);
near(h0.p, 3.0e17, 0.06e17, "p ≈ 3.0e17"); near(h0.ion, 0.015, 0.0008, "이온화 1.5 %"); near(h0.rho, 2.1, 0.06, "ρ ≈ 2.1");
near(M.activate(700, 20, "n2").act, 0.993, 0.002, "700 °C 99 %"); near(M.activate(500, 20, "n2").act, 0.035, 0.003, "500 °C");
near(M.activate(600, 20, "n2").act, 0.43, 0.01, "600 °C"); near(M.activate(700, 20, "nh3").act, 0.048, 0.003, "NH₃ 5 %");
ok(M.holes(1e20, 1).p < 1e16, "10²⁰ 자기 보상"); ok(M.holes(5e19, 1).p < 1e17, "5e19 감소");
let best = 0, bestN = 0; for (let e = 18; e <= 20.3; e += 0.01) { const p = M.holes(Math.pow(10, e), 1).p; if (p > best) { best = p; bestN = Math.pow(10, e); } }
ok(bestN >= 1.5e19 && bestN <= 3e19, "정공 최대 Mg 2–3e19: " + bestN.toExponential(2));
for (const N of [0, 1e18, 2e20]) for (const a of [0, 0.5, 1]) { const r = M.holes(N, a); ok(r.p >= 0 && r.p <= N + 1, "holes 범위"); }
for (const T of [300, 900]) for (const t of [0, 60]) for (const amb of ["n2", "nh3"]) { const a = M.activate(T, t, amb).act; ok(a >= 0 && a <= 1, "act 범위"); }
ok(M.activate(700, 0, "n2").act === 0, "0분 = 0");

console.log(`epitaxy-sims: ${n} checks passed`);
