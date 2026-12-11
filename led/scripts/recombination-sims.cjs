#!/usr/bin/env node
/* 4장 재결합과 내부 양자 효율(chapters/recombination.html) 시뮬레이터 회귀 검사.
   장 HTML의 model 블록을 잘라 LD.led 문맥에서 실행하고, 본문·LX 노트·해볼 것·퀴즈가 인용하는 수치와
   슬라이더 극단값(NaN·무한·효율 범위·ODE 안정성)을 확인한다. 외부 패키지 없음. */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const { M } = models("recombination", ["ek", "mat", "srh", "auger", "abc", "mod", "trpl", "spec", "reabs"],
  ["EK_MAT", "ekInfo", "MAT_BC", "matIQE", "matPeak", "SRH_K", "srhCalc", "AUG", "augerMix", "abcPoint", "abcIQEn", "abcPeakInfo",
    "modAt", "modH", "trplSolve", "trplTime", "trplYield", "trplStats", "SPEC_LX", "specShape", "specAt", "RA_PRE", "reabs"]);
let n = 0;
const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const fin = (o, m) => { for (const k in o) if (typeof o[k] === "number") ok(Number.isFinite(o[k]), `${m}.${k} finite (${o[k]})`); };
const LX = { A: 1e6, B: 2e-11, C: 1e-30, d: 3e-7 };

/* 1. E–k: 광자 k ≈ 영역의 0.17 %, 열 전자 약 2 %, Si Δk ≈ 9.8e9, Si 광자 1.06 eV(약 1,170 nm) */
{
  const g = M.ekInfo("ingan", 300), s = M.ekInfo("si", 300), a = M.ekInfo("gaas", 300);
  near(g.rPh * 100, 0.17, 0.01, "InGaN photon k / zone %"); near(g.rTh * 100, 2.3, 0.2, "thermal k ~2 %");
  ok(g.rPh * 10 < g.rTh, "photon k 10x smaller than thermal spread");
  near(s.dk, 9.8e9, 0.1e9, "Si Δk"); near(s.Eph, 1.062, 0.001, "Si phonon-assisted photon"); near(s.lam, 1167, 5, "Si ~1,170 nm");
  near(g.lam, 450, 0.1, "InGaN 450 nm"); near(g.tauRad, 50e-9, 1e-12, "τrad 50 ns"); near(a.tauRad, 5e-9, 1e-12, "GaAs 5 ns"); near(s.tauRad, 1e-4, 1e-9, "Si 100 µs");
  near(a.B / s.B, 2e4, 1, "GaAs/Si B ~1e4"); near(g.kph, 3.4e7, 0.1e7, "photon k ~3e7");
  for (const k of ["ingan", "gaas", "si"]) for (const T of [1, 80, 500]) fin(M.ekInfo(k, T), "ek " + k + T);
}

/* 2. 재료 비교: A = 1e6 → 0.990 / 0.909 / 0.008, A = 1e3 → Si 0.20 */
{
  near(M.matPeak(1e6, "gaas").iqe, 0.990, 0.0005, "GaAs peak"); near(M.matPeak(1e6, "ingan").iqe, 0.909, 0.0005, "InGaN peak");
  near(M.matPeak(1e6, "si").iqe, 0.0078, 0.0002, "Si peak 0.008"); near(M.matPeak(1e3, "si").iqe, 0.20, 0.001, "Si 1 ms peak");
  ok(M.matPeak(1e8, "ingan").iqe < M.matPeak(1e8, "gaas").iqe, "InGaN collapses before GaAs");
  for (const k of ["gaas", "ingan", "si"]) for (const A of [1e2, 1e8]) for (const nn of [1e14, 1e20, 0]) { const v = M.matIQE(nn, A, k); ok(v >= 0 && v <= 1, "mat range"); }
}

/* 3. SRH: σ 1e-15, vth 2e7, Nt 1e14 → τn = 0.5 µs, A = 1e6, τ = 1 µs; 얕은 준위 영역 kT ln(Nc/n) */
{
  const r = M.srhCalc(1e18, 1.2, 1e14);
  near(r.tn, 5e-7, 1e-12, "τn 0.5 µs"); near(r.Aeff, 1e6, 1e3, "A = 1e6"); near(r.tau, 1e-6, 1e-9, "τSRH 1 µs");
  near(M.srhCalc(1e18, 1.2, 1e15).Aeff / r.Aeff, 10, 0.01, "Nt ×10 → A ×10");
  near(M.srhCalc(1e18, 0.05, 1e14).tau / r.tau, 1, 0.3, "0.05 eV at 1e18: almost same");
  near(M.srhCalc(1e18, 0.15, 1e14).tau / r.tau, 1, 0.01, "quiz: 0.15 eV at 1e18 unchanged");
  near(M.srhCalc(1e18, 0.15, 1e14).n1, 6.7e15, 0.3e15, "quiz n1 ≈ 7e15");
  near(8.617333e-5 * 298.15 * Math.log(2.3e18 / 1e14), 0.258, 0.002, "shallow zone 0.26 eV at 1e14");
  ok(M.srhCalc(1e14, 0.1, 1e14).tau > 3 * M.srhCalc(1e14, 1.2, 1e14).tau, "shallow trap weaker at low n");
  near(1.4 / 0.092, 15.2, 0.1, "~15 LO phonons for 1.4 eV");
  for (const E of [0, 0.02, 1.37, 2.73, 2.755, 5]) for (const nn of [0, 1e12, 1e19]) for (const Nt of [1e12, 1e17]) {
    const s = M.srhCalc(nn, E, Nt); fin(s, "srh"); ok(s.tau > 0 && s.f >= 0 && s.f <= 1, "srh range");
  }
}

/* 4. 오제 추첨기: 350 mA(n = 5.9e18) 76.7 / 0.6 / 22.7 %, n = 1e18 → 4.5 % 둘, C ×3 → 약 43 %, B/C = 2e19, 포논 30개 */
{
  const a = M.augerMix(5.908e18, 1e-30);
  near(a.rad, 0.767, 0.001, "rad 76.7 %"); near(a.srh, 0.0065, 0.0005, "srh 0.6 %"); near(a.auger, 0.227, 0.001, "auger 22.7 %");
  const p = M.augerMix(1e18, 1e-30); near(p.srh, 0.0455, 0.0005, "srh 4.5 %"); near(p.auger, p.srh, 1e-12, "srh = auger at n*");
  near(M.augerMix(10 ** 18.77, 1e-30).rad, 0.767, 0.002, "slider default 18.77");
  near(M.abcPoint(43.75, { ...LX, C: 3e-30 }).auger, 0.43, 0.005, "C×3 auger ~43 %");
  near(a.nEq, 2e19, 1e15, "B/C"); ok(a.phonons === 30, "30 phonons"); near(a.tauA, 1 / (1e-30 * 5.908e18 ** 2), 1e-12, "τAug");
  for (const nn of [0, 1e16, 1e20]) for (const C of [1e-31, 1e-28]) { const m = M.augerMix(nn, C); ok(m.rad >= 0 && m.rad <= 1 && Math.abs(m.rad + m.srh + m.auger - 1) < 1e-9, "auger mix sums to 1"); }
}

/* 5. ABC 본진과 조건 → 결과 표 */
{
  const k = M.abcPeakInfo(LX), r = M.abcPoint(43.75, LX);
  near(k.iqe, 0.909, 0.0005, "peak IQE"); near(k.n, 1e18, 1e12, "n*"); near(k.J, 1.06, 0.005, "J*"); near(k.I * 1e3, 8.46, 0.02, "I* 8.5 mA");
  near(r.iqe, 0.767, 0.0005, "IQE 350 mA"); near(r.n, 5.9e18, 0.02e18, "n 350 mA"); near(r.auger, 0.227, 0.001, "auger"); near(r.srh, 0.0065, 0.0005, "srh");
  near(r.auger / (1 - r.iqe), 0.97, 0.005, "97 % of loss is Auger");
  near(0.35 / 1.602176634e-19, 2.18e18, 0.01e18, "pairs/s"); near(0.35 / 1.602176634e-19 * 1, 2.2e18, 0.05e18, "lead 2.2e18");
  near((1 - r.iqe) * 0.35 * 2.755, 0.225, 0.001, "0.225 W heat");
  const row = (q, pk, J, iq, m) => { const a = M.abcPeakInfo(q); near(a.iqe, pk, 0.0006, m + " peak"); near(a.J, J, J * 0.03, m + " J*"); near(M.abcPoint(43.75, q).iqe, iq, 0.0006, m + " @43.75"); };
  row({ ...LX, A: 1e7 }, 0.760, 12.7, 0.727, "A×10"); near(M.abcPeakInfo({ ...LX, A: 1e7 }).n, 3.16e18, 0.01e18, "A×10 n*");
  row({ ...LX, B: 1e-11 }, 0.833, 0.58, 0.576, "B/2"); row({ ...LX, C: 3e-30 }, 0.852, 0.38, 0.565, "C×3");
  near(M.abcPeakInfo({ ...LX, C: 3e-30 }).n, 5.8e17, 0.05e17, "C×3 n*");
  row({ ...LX, d: 15e-7 }, 0.909, 5.3, 0.864, "d×5");
  const L = require("./core-sims.cjs").core(), h = L.abcAt(85);
  row(h, 0.822, 2.4, 0.689, "85 °C"); near(M.abcPeakInfo(h).n, 1.6e18, 0.06e18, "85 °C n*");
  near(M.abcPoint(43.75, h).srh, 0.019, 0.001, "85 °C SRH 1.9 %");
  near(43.75 / M.abcPeakInfo(LX).J, 41, 1, "operating point ~40x peak J");
  for (const J of [0, -1, 1e-6, 1e3, 1e5]) for (const q of [LX, { A: 1e9, B: 1e-12, C: 1e-28, d: 1e-7 }, { A: 1e4, B: 1e-9, C: 1e-32, d: 3e-6 }]) {
    const p = M.abcPoint(J, q); fin(p, "abc"); ok(p.iqe >= 0 && p.iqe <= 1, "abc iqe range");
    ok(M.abcIQEn(Math.max(0, J) * 1e15, q) >= 0 && M.abcIQEn(Math.max(0, J) * 1e15, q) <= 1, "iqe(n) range");
  }
}

/* 6. 변조: 350 mA τ 6.5 ns, τdiff 2.92 ns, 54 MHz; 10 mA 7.6, 100 mA 26.5, 700 mA 82, 1.5 A 131 MHz; d 15 nm → 22 MHz; YAG 2.4 MHz */
{
  const m = M.modAt(0.35);
  near(m.tau * 1e9, 6.49, 0.01, "τ 6.5 ns"); near(m.tdiff * 1e9, 2.924, 0.003, "τdiff 2.92 ns"); near(m.f3 / 1e6, 54.4, 0.1, "f3dB 54 MHz");
  near(M.modAt(0.01).f3 / 1e6, 7.64, 0.05, "10 mA"); near(M.modAt(0.1).f3 / 1e6, 26.5, 0.1, "100 mA"); near(M.modAt(0.7).f3 / 1e6, 82.2, 0.2, "700 mA");
  near(M.modAt(1.5).f3 / 1e6, 130.9, 0.3, "1.5 A"); near(M.modAt(0.35, { ...LX, d: 15e-7 }).f3 / 1e6, 21.8, 0.1, "d 15 nm ~22 MHz");
  near(1 / (2 * Math.PI * 65e-9) / 1e6, 2.45, 0.01, "YAG 65 ns ~2.4 MHz");
  near(M.modH(m.f3, m.tdiff), Math.SQRT1_2, 1e-12, "|H| at f3dB");
  near(1e6 + 2 * 2e-11 * 5.908e18, 2.37e8, 0.01e8, "quiz A+2Bn"); near(3 * 1e-30 * 5.908e18 ** 2, 1.05e8, 0.01e8, "quiz 3Cn²");
  ok(M.modAt(1.0).f3 > M.modAt(0.1).f3, "faster at higher current");
  for (const I of [0, 1e-3, 1.5, 10]) for (const d of [1e-7, 3e-6]) { const r = M.modAt(I, { ...LX, d }); fin(r, "mod"); ok(r.f3 > 0, "f3 positive"); }
  // B만 있으면 τdiff = τ/2
  const q = { A: 1e-9, B: 2e-11, C: 1e-40, d: 3e-7 }, r = M.modAt(0.35, q); near(r.tdiff / r.tau, 0.5, 1e-3, "B-only τdiff = τ/2");
}

/* 7. TRPL: n0 = 1e19 초기 τPL 1.7 ns, 꼬리 0.5 µs; A 1e7 → 50 ns; ODE와 구적이 일치; n0 = 1e20 안정 */
{
  const s = M.trplStats(1e19, LX);
  near(s.tau0 * 1e9, 1.66, 0.01, "τPL0 ~1.7 ns"); near(s.tail, 5e-7, 1e-12, "tail 0.5 µs");
  near(M.trplStats(1e19, { ...LX, A: 1e7 }).tail, 5e-8, 1e-12, "A 1e7 → 50 ns");
  ok(M.trplStats(1e19, { ...LX, A: 1e7 }).yld < s.yld, "PL yield drops with A");
  // ODE vs quadrature 1/e time
  const sol = M.trplSolve(1e19, LX, 3 * s.tE);
  let tE = null; for (let i = 1; i < sol.length; i++) { const a = (sol[i - 1][1] / 1e19) ** 2, b = (sol[i][1] / 1e19) ** 2; if (b <= Math.exp(-1)) { tE = sol[i - 1][0] + (a - Math.exp(-1)) / (a - b) * (sol[i][0] - sol[i - 1][0]); break; } }
  near(tE, s.tE, s.tE * 0.01, "ODE vs quadrature 1/e");
  // 거의 지수(n0 = 1e16): 1/e 시간 ≈ 1/(2(A+Bn0)) 근처
  const lo = M.trplStats(1e16, LX); ok(lo.tE / lo.tau0 < 1.2, "near-exponential at low n0");
  ok(s.tE / s.tau0 > 1.3, "non-exponential at 1e19");
  for (const n0 of [1e16, 1e20, 1e21]) for (const A of [1e5, 1e8]) for (const T of [1e-9, 1e-5]) {
    const p = { ...LX, A }, out = M.trplSolve(n0, p, T);
    ok(out.length > 10 && out.length < 25000, "steps bounded");
    ok(out.every((q) => Number.isFinite(q[1]) && q[1] > 0 && q[1] <= n0 * (1 + 1e-9)), "ODE stable & monotone n0=" + n0);
    for (let i = 1; i < out.length; i++) if (out[i][1] > out[i - 1][1] * (1 + 1e-12)) { ok(false, "monotone decay"); break; }
    const st = M.trplStats(n0, p); fin(st, "trpl stats"); ok(st.yld >= 0 && st.yld <= 1, "yield range");
  }
}

/* 8. 스펙트럼: 1.8 kT, 46 meV ≈ 7.6 nm, 2d 0.7 kT, LX-1 450 nm·20 nm, 85 °C 452.4 nm·21.1 nm, 122 meV */
{
  const t = M.specShape({ Eg: 2.723, T: 25, sig: 0, N: 2000 });
  near(t.fwhmKT, 1.795, 0.01, "bulk 1.8 kT"); near(t.fwhmE * 1000, 46, 0.5, "46 meV"); near(t.peakE - 2.723, t.kT / 2, 0.001, "peak Eg + kT/2");
  near(M.specAt(25, 0, "3d").fwhmNm, 7.6, 0.15, "σ=0 7.6 nm"); near(M.specAt(25, 0, "3d").fwhmKT, 1.80, 0.02, "σ=0 1.80 kT");
  near(M.specShape({ Eg: 2.723, T: 25, sig: 0, dos: "2d", N: 2000 }).fwhmKT, 0.70, 0.02, "2d 0.7 kT");
  const s = M.specAt(25, 0.045, "3d"), h = M.specAt(85, 0.045, "3d");
  near(s.peakNm, 450, 0.1, "LX peak 450"); near(s.fwhmNm, 20.1, 0.1, "LX FWHM 20.1"); near(s.fwhmE * 1000, 123, 1.5, "~122 meV");
  near(h.peakNm, 452.4, 0.1, "85 °C 452.4"); near(h.fwhmNm, 21.1, 0.1, "85 °C 21.1 nm"); near((h.peakNm - s.peakNm) / 60, 0.04, 0.002, "dλ/dT 0.04");
  near(0.045 * 2.3548 * 1000, 106, 0.5, "Gaussian FWHM 106 meV"); near(122.5 / 46.1, 2.7, 0.06, "~2.7x of 1.8kT");
  near(1239.84 / 440 - 1239.84 / 460, 0.1225, 0.001, "20 nm = 122 meV");
  for (const T of [-40, 150]) for (const sig of [0, 0.08]) for (const d of ["3d", "2d"]) { const r = M.specAt(T, sig, d); ok(Number.isFinite(r.peakNm) && r.fwhmNm > 0 && r.I.every(Number.isFinite), "spec finite"); }
}

/* 9. 재흡수: LX-1 기본 T1 ≈ 0.98(흡수 약 2 %), Stokes 0이면 더 흡수, GaAs 10 µm는 크게 줄고 적색 이동, 재활용 */
{
  const P = M.RA_PRE.ingan, base = { Eg: P.Eg, sig: P.sig, stokes: P.stokes, Eu: P.Eu, a0: P.a0, L: 0.012, iqe: 0.77 };
  const r = M.reabs(base);
  near(r.T1, 0.96, 0.005, "LX-1 T1 ~0.96"); near(1 - r.T1, 0.04, 0.005, "absorption ~4 %"); near(r.out, 0.99, 0.003, "recycled ~0.99"); near(1 - r.out, 0.01, 0.003, "net ~1 %");
  near(M.reabs({ ...base, stokes: 0 }).T1, 0.91, 0.005, "Stokes 0 → 0.91");
  ok(M.reabs({ ...base, stokes: 0 }).T1 < r.T1, "no Stokes → more absorption");
  const G = M.RA_PRE.gaas, g = M.reabs({ Eg: G.Eg, sig: G.sig, stokes: 0, Eu: G.Eu, a0: G.a0, L: 10, iqe: 0.77 });
  near(g.T1, 0.02, 0.005, "GaAs 10 µm T1 ~0.02"); near(g.after.peakNm - g.before.peakNm, 10, 1, "GaAs red shift ~10 nm");
  const g99 = M.reabs({ Eg: G.Eg, sig: G.sig, stokes: 0, Eu: G.Eu, a0: G.a0, L: 10, iqe: 0.99 }), g50 = M.reabs({ Eg: G.Eg, sig: G.sig, stokes: 0, Eu: G.Eu, a0: G.a0, L: 10, iqe: 0.5 });
  near(g99.out, 0.64, 0.01, "IQE 0.99 → 0.64"); near(g50.out, 0.03, 0.006, "IQE 0.5 → 0.03"); ok(g99.out > g.out && g.out > g50.out, "recycling monotone");
  for (const L of [0, 1e-3, 100]) for (const Eu of [0.004, 0.06]) for (const q of [0, 1]) for (const st of [0, 0.15]) for (const k of ["ingan", "gaas"]) {
    const p = M.RA_PRE[k], x = M.reabs({ Eg: p.Eg, sig: p.sig, stokes: st, Eu, a0: p.a0, L, iqe: q });
    ok(x.T1 >= 0 && x.T1 <= 1 && x.out >= 0 && x.out <= 1 + 1e-12 && Number.isFinite(x.after.peakNm), `reabs range L=${L} q=${q} ${k}`);
  }
}

console.log(`recombination-sims: ${n} checks passed`);
