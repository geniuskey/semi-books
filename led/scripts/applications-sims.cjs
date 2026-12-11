#!/usr/bin/env node
/* 17장 응용과 산업(chapters/applications.html) 시뮬레이터 회귀 검사.
   장의 /* model:<이름> *\/ 블록을 잘라 LD.led(core:led) 문맥에서 실행하고, 본문·그림·LX 노트·해볼 것·퀴즈가 인용하는 수치와
   입력 양 끝에서 NaN·음수·무한·범위를 벗어난 효율이 없는지 확인한다. 외부 패키지 없음. */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const { M } = models("applications", ["tco", "haitz", "ppf", "ppfd", "vlc", "adb", "dim", "global", "next"],
  ["TCO_LAMPS", "tcoCum", "payback", "tcoRun", "hzFlux", "hzCost", "hzDouble", "hzYearFor", "umolPerW", "umolLine", "hortSource", "hortFixture",
   "ppfdGrid", "dli", "vlcChip", "vlcH", "vlcF3", "shannon", "vlcLink", "VLC", "adbRun", "seeDist", "ADB", "dimImage", "dimRun", "globalSave", "nextChain"]);
let n = 0;
const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const fin = (v, m) => ok(Number.isFinite(v) && v >= 0, `${m}: finite ≥ 0 (${v})`);

/* 1. 총소유비용(그림 17-2, LX 노트, 해볼 것, 퀴즈 1) */
const T = M.tcoRun(6, 150, 10, M.TCO_LAMPS);
ok(T.hrs === 21900, "10년 × 6 h = 21,900 h");
ok(T.r[0].lamps === 22 && T.r[1].lamps === 3 && T.r[2].lamps === 1, "램프 22·3·1개");
near(T.r[0].elec, 328500, 1, "백열 전기 328,500원"); near(T.r[0].total, 350500, 1, "백열 합 350,500원");
near(T.r[1].elec, 75555, 1, "형광 전기 75,555원"); near(T.r[1].total, 90555, 1, "형광 합 9.06만 원");
near(T.r[2].elec, 42377, 1, "LED 전기 42,377원"); near(T.r[2].total, 57377, 1, "LED 합 5.74만 원");
near(T.r[0].elec / T.r[0].total, 0.94, 0.005, "백열 비용의 94 %가 전기");
near(T.r[0].total - T.r[2].total, 293123, 1, "차이 약 29만 원");
near(12.9 * 21900 / 1000, 283, 0.5, "LED 283 kWh"); near(100 * 21900 / 1000, 2190, 1e-9, "백열 2,190 kWh");
ok(T.pbIncH === 1001, "백열 대비 회수 1,001 h"); near(T.pbIncD, 167, 0.5, "약 167일");
ok(T.pbCflH === 6601, "형광 대비 회수 6,601 h"); near(T.pbCflD / 365, 3.0, 0.05, "약 3.0년");
near(1530 / 12.9, 118.6, 0.1, "LX-Lamp 약 118 lm/W"); near(1500 / 23, 65, 0.3, "CFL 약 65 lm/W");
const L32 = M.TCO_LAMPS.map((l) => Object.assign({}, l)); L32[2].life = 32000;
ok(M.tcoRun(6, 150, 10, L32).r[2].total === T.r[2].total, "드라이버 수명 32,000 h여도 10년·6 h에선 같다");
ok(M.tcoRun(12, 150, 10, L32).r[2].lamps === 2, "하루 12 h면 두 번째 기구");
ok(M.tcoRun(6, 300, 10, M.TCO_LAMPS).pbCflH < T.pbCflH, "요금 300원이면 회수 단축");
for (const [h, w, y] of [[0, 150, 10], [24, 400, 20], [24, 50, 1], [1, 50, 20]]) {
  const r = M.tcoRun(h, w, y, M.TCO_LAMPS); r.r.forEach((q) => fin(q.total, `TCO ${h}/${w}/${y}`));
  ok(r.pbIncH === Infinity || r.pbIncH >= 0, "payback 범위");
}
const expensive = M.TCO_LAMPS.map((l) => Object.assign({}, l)); expensive[2].price = 60000; expensive[2].life = 5000;
ok(Number.isFinite(M.tcoRun(1, 50, 1, expensive).r[2].total), "극단 LED 값·짧은 수명");

/* 2. 하이츠 */
near(M.hzDouble(20), 2.31, 0.005, "배증 2.31년"); near(M.hzDouble(10), 3.01, 0.005, "반감 3.0년");
near(M.hzYearFor(163), 2008, 0.5, "LX-W 163 lm = 2008 추세점");
near(M.hzYearFor(163, 10), 2020, 0.5, "×10이면 2020년"); near(M.hzYearFor(163, 10) - M.hzYearFor(163), 12, 0.5, "12년 늦다");
near(M.hzDouble(10), 3.01, 0.005, "×10 배증 3.0년");
near(M.hzFlux(1968), 1e-3, 1e-12, "1 mlm 1968"); ok(M.hzFlux(2020) > 1000, "2020년대 추세 수천 lm");
for (const f of [5, 40]) for (const y of [1968, 2025]) { fin(M.hzFlux(y, f), "flux"); fin(M.hzCost(y, f), "cost"); }

/* 3. PPF */
near(M.umolLine(450), 3.76, 0.005, "450 nm 3.76 µmol/J"); near(M.umolLine(625), 5.22, 0.01, "625 nm 5.22");
near(M.umolLine(660), 5.52, 0.01, "660 nm 5.52"); near(M.umolLine(730), 6.10, 0.01, "730 nm 6.10");
near(M.umolLine(625) / M.umolLine(450), 1.39, 0.005, "적/청 1.39배");
near(1e6 / (6.62607015e-34 * 2.99792458e8 * 6.02214076e23) / 1e9, 1 / 119.6, 1e-5, "λ/119.6");
const hb = M.hortSource("rb", 0, 25), hr = M.hortSource("rb", 1, 25), hm = M.hortSource("rb", 0.8, 25), hw = M.hortSource("white", 0, 25);
near(hb.eff, 2.29, 0.01, "LX-1 2.29 µmol/J"); near(hr.eff, 2.20, 0.01, "LX-R 2.20"); near(hm.eff, 2.21, 0.01, "혼합 2.21");
near(hw.eff, 2.02, 0.01, "LX-W 2.02"); near(hw.ler, 353, 1, "LX-W LER 353");
near(M.hortSource("rb", 1, 85).eff, 1.58, 0.01, "LX-R 85 °C 1.58");
near(M.hortFixture("rb", 0.8, 25), 1.83, 0.005, "기구 1.83"); near(M.hortFixture("rb", 0.8, 85), 1.36, 0.01, "기구 85 °C 1.36");
near(1 - M.hortFixture("rb", 0.8, 85) / M.hortFixture("rb", 0.8, 25), 0.26, 0.01, "26 % 감소");
near(M.hortFixture("white", 0, 85), 1.56, 0.01, "LX-W 기구 85 °C 1.56");
for (const r of [0, 0.5, 1]) for (const t of [25, 85]) { const s = M.hortSource("rb", r, t); ok(s.wpe > 0 && s.wpe < 1 && s.eff > 0, "PPF 범위"); }

/* 4. PPFD */
const ef = 1.83, G = M.ppfdGrid(2, 0.5, 100 * ef, 1.2);
near(G.avg, 264, 2, "평균 PPFD 약 264"); near(G.uni, 0.45, 0.01, "균일도 0.45"); near(G.util, 0.52, 0.01, "도달률 52 %");
near(M.dli(G.avg, 16), 15.2, 0.1, "DLI 15.2");
const G3 = M.ppfdGrid(2, 0.3, 100 * ef, 1.2), G10 = M.ppfdGrid(2, 1.0, 100 * ef, 1.2), G1 = M.ppfdGrid(1, 0.5, 400 * ef, 1.2);
near(G3.util, 0.72, 0.01, "0.3 m 도달률 72 %"); near(G3.uni, 0.29, 0.01, "0.3 m 균일도 0.29");
near(G10.uni, 0.65, 0.01, "1.0 m 균일도 0.65"); near(G10.util, 0.26, 0.01, "1.0 m 도달률 26 %");
near(G1.uni, 0.22, 0.01, "기구 1개 균일도 0.22");
for (const [k, h, p] of [[1, 0.2, 20], [4, 1.5, 300 * 3.5], [4, 0.2, 1050], [1, 1.5, 0]]) { const g = M.ppfdGrid(k, h, p, 1.2); fin(g.avg, "ppfd"); ok(g.util <= 1 && g.uni <= 1, "ppfd 비율 ≤ 1"); }

/* 5. 가시광 통신(LX 노트, 해볼 것, 퀴즈 4–6) */
const c350 = M.vlcChip(43.75, 0);
near(c350.f3 / 1e6, 54, 0.5, "LX-1 350 mA 54 MHz(4장)"); near(c350.tdiff * 1e9, 2.92, 0.01, "τ_diff 2.92 ns"); near(c350.n, 5.9e18, 0.05e18, "n 5.9e18");
near(c350.I, 0.35, 1e-9, "43.75 A/cm² = 350 mA");
near(M.vlcF3(c350.tdiff, "phos") / 1e6, 2.44, 0.03, "형광체 경로");
near(1 / (2 * Math.PI * M.VLC.tauP) / 1e6, 2.45, 0.01, "형광체 극점 2.45 MHz");
near(M.vlcF3(c350.tdiff, "white") / 1e6, 2.58, 0.02, "백색 2.58 MHz");
near(M.vlcF3(c350.tdiff, "mono") / 1e6, 54.4, 0.3, "청색 −3 dB = 칩");
near(M.vlcLink(43.75, 0, "mono", 20).C / 1e6, 362, 2, "C 362 Mb/s");
near(M.vlcLink(43.75, 0, "white", 20).C / 1e6, 17.2, 0.2, "백색 17 Mb/s");
const lb = M.vlcLink(43.75, 0, "blue", 20); near(lb.snr, 7.2, 0.05, "필터 SNR 7.2 dB"); near(lb.C / 1e6, 144, 1, "필터 144 Mb/s");
near(20 * Math.log10(0.23), -12.77, 0.01, "−12.8 dB");
near(M.vlcChip(43.75, 10).f3 / 1e6, 53, 0.5, "µLED 10 µm 같은 J 53 MHz");
near(M.vlcChip(43.75, 10).A, 4.1e7, 1e5, "A_eff 4.1e7");
near(M.vlcChip(1000, 10).f3 / 1e6, 373, 2, "µLED 1 kA/cm² 373 MHz"); near(M.vlcChip(1000, 10).I, 1e-3, 1e-12, "1 mA");
for (const I of [[0.01, 7.6], [0.1, 26.5], [0.7, 82.2], [1.5, 131]]) near(M.vlcChip(I[0] / 0.008, 0).f3 / 1e6, I[1], 0.6, "4장 표 " + I[0]);
for (const J of [0, 0.1, 5000]) for (const Lu of [0, 50, 10]) for (const m of ["mono", "white", "blue"]) { const k = M.vlcLink(J, Lu, m, 0); fin(k.B, "B"); fin(k.C, "C"); }
fin(M.vlcLink(5000, 10, "blue", 40).C, "최대 입력");

/* 6. 매트릭스 빔 */
const cars = [{ d: 60, x: -3.5 }, { d: 40, x: 0 }];
const A0 = M.adbRun(cars, 0.5, false), A1 = M.adbRun(cars, 0.5, true);
near(A0.cars[0].E, 11.2, 0.05, "60 m 11.2 lx"); near(A0.cars[1].E, 25.3, 0.1, "40 m 25 lx");
near(A1.cars[0].E, 0.11, 0.005, "60 m 0.11 lx"); near(A1.cars[1].E, 0.25, 0.005, "40 m 0.25 lx");
ok(A1.nOn === 17, "17/24 칸"); near(A1.keep, 0.71, 0.005, "71 %");
ok(!A1.cars[0].glare && A0.cars[0].glare, "눈부심 판정");
ok(M.adbRun([{ d: 20, x: -3.5 }], 0.5, true).nOn < M.adbRun([{ d: 60, x: -3.5 }], 0.5, true).nOn, "가까울수록 더 많이 끈다");
near(M.seeDist(40400, 1), 201, 1, "1 lx 약 200 m");
for (const d of [5, 20, 200]) for (const m of [0, 2]) { const r = M.adbRun([{ d, x: -3.5 }, { d, x: 0 }], m, true); r.cars.forEach((c) => fin(c.E, "adb E")); ok(r.nOn >= 0 && r.nOn <= 24, "칸 수"); }

/* 7. 국소 디밍 */
const moon = M.dimImage("moon", 64), gray = M.dimImage("gray", 64), text = M.dimImage("text", 64);
const D1 = M.dimRun(moon, 1, 1000), D16 = M.dimRun(moon, 16, 1000);
near(D1.power, 1, 1e-9, "글로벌 100 %"); near(D1.contrast, 1000, 1, "글로벌 1,000:1"); near(D1.halo, 1, 1e-9, "하늘 전부 후광");
near(D16.power, 0.084, 0.001, "256구역 8.4 %"); near(D16.contrast, 3050, 10, "약 3,050:1");
ok(D16.halo > 0 && D16.halo < 0.1, "남은 후광은 조금");
for (const z of [1, 4, 8, 16, 32]) near(M.dimRun(gray, z, 1000).power, 0.3, 1e-9, "회색 30 % 그대로 z=" + z);
for (const im of [moon, gray, text]) for (const z of [1, 32]) for (const cr of [500, 5000]) { const r = M.dimRun(im, z, cr); fin(r.power, "dim power"); ok(r.power <= 1 && r.halo <= 1, "dim 범위"); }

/* 8. 전 세계 절감 */
const S = M.globalSave({ pen: 0.5 });
near(S.base, 4200, 1e-6, "4,200 TWh"); near(S.save, 1210, 1, "1,210 TWh"); near(S.frac, 0.043, 0.0005, "4.3 %"); near(S.co2Mt, 545, 1, "545 Mt");
near(S.full, 2420, 1, "전부 LED 2,420 TWh"); near(S.full / 28000, 0.086, 0.0005, "8.6 %");
near(M.globalSave({ pen: 0.5, effOld: 80 }).save, 676, 1, "형광등 위주면 676 TWh");
for (const o of [{ pen: 0 }, { pen: 1, effOld: 90, effLed: 80 }, { twh: 40000, share: 0.25, pen: 1, effOld: 20, effLed: 200 }]) { const r = M.globalSave(o); ok(Number.isFinite(r.save) && r.now >= 0, "global 범위"); }

/* 9. 남은 손실(그림 17-9, LX 노트) */
const B0 = M.nextChain({});
near(B0.Pel, 1.033, 0.001, "1.033 W"); near(B0.volt, 0.068, 0.001, "전압 0.068"); near(B0.nonrad, 0.225, 0.001, "비복사 0.225");
near(B0.trap, 0.111, 0.001, "흡수 0.111"); near(B0.blue, 0.629, 0.001, "청색 0.629"); near(B0.wpe, 0.609, 0.001, "WPE 0.609");
near(B0.phosLoss, 0.165, 0.001, "형광체 0.165"); near(B0.white, 0.463, 0.001, "백색 0.463"); near(B0.lmW, 158, 0.6, "158 lm/W"); near(B0.ler, 353, 0.6, "LER 353");
const fr = (q, k) => q[k] / q.Pel;
near(fr(B0, "volt"), 0.066, 0.0005, "6.6 %"); near(fr(B0, "nonrad"), 0.218, 0.0005, "21.8 %"); near(fr(B0, "trap"), 0.107, 0.0006, "10.7 %");
near(fr(B0, "phosLoss"), 0.160, 0.0005, "16.0 %"); near(fr(B0, "white"), 0.449, 0.0005, "44.9 %");
near(M.nextChain({ cScale: 0.25 }).wpe, 0.729, 0.001, "C/4 0.729"); near(M.nextChain({ cScale: 0.25 }).lmW, 190, 0.6, "190 lm/W");
near(M.nextChain({ lee: 0.95 }).wpe, 0.681, 0.001, "LEE 0.95 0.681"); near(M.nextChain({ lee: 0.95 }).lmW, 177, 0.6, "177 lm/W");
near(M.nextChain({ rs: 0.1 }).wpe, 0.639, 0.001, "Rs 0.1 0.639"); near(M.nextChain({ rs: 0.1 }).lmW, 166, 0.6, "166 lm/W");
const B3 = M.nextChain({ cScale: 0.25, lee: 0.95, rs: 0.1 });
near(B3.wpe, 0.856, 0.001, "셋 다 0.856"); near(B3.lmW, 223, 0.6, "223 lm/W");
near(fr(B3, "volt"), 0.020, 0.001, "2.0 %"); near(fr(B3, "nonrad"), 0.080, 0.001, "8.0 %"); near(fr(B3, "trap"), 0.045, 0.001, "4.5 %");
near(fr(B3, "phosLoss"), 0.225, 0.001, "22.5 %"); near(fr(B3, "white"), 0.631, 0.001, "63.1 %");
ok(B3.phosLoss > B3.nonrad && B3.phosLoss > B3.trap && B3.phosLoss > B3.volt, "개선 후 최대 손실은 형광체");
near(B0.ler * 0.737, 260, 1, "상한 260 lm/W"); near(B3.lmW / (B0.ler * 0.737), 0.86, 0.005, "상한의 86 %");
for (const o of [{ cScale: 0.1, lee: 0.98, rs: 0.05 }, { cScale: 1, lee: 0.7, rs: 1 }]) { const q = M.nextChain(o); ok(q.wpe > 0 && q.wpe < 1 && q.volt + q.nonrad + q.trap + q.blue - q.Pel < 1e-9, "next 범위·보존"); }

console.log(`applications-sims: ${n} checks passed`);
