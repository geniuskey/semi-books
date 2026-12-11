#!/usr/bin/env node
/* 2장 빛을 재는 법(chapters/light.html) 시뮬레이터 회귀 검사. 외부 패키지 없음.
   장 스크립트의 model 블록을 잘라 실행하고, 본문·LX 노트·해볼 것·퀴즈가 인용하는 수치와 입력 극단값을 확인한다. */
"use strict";
const assert = require("assert");
const fs = require("fs"), path = require("path");
const { models } = require("./core-sims.cjs");
const html = fs.readFileSync(path.join(__dirname, "..", "chapters", "light.html"), "utf8");
const ctx = models("light", ["photon", "vision", "chroma", "spec", "rgb", "beam", "floor", "lum", "meas"],
  ["photonE", "photonRate", "photonUmol", "electronRate", "eqeOf", "Vs", "Vm", "Km", "monoEff", "visionOf", "LOCUS", "CH", "locXY", "dominant", "inLocus",
   "specResult", "lineAmp", "PRESET", "rgbWhite", "beamF", "beamSolid", "beamOf", "coneSr", "LAMP", "floorE", "floorStats", "lampsFor",
   "lumOf", "discE", "pointE", "farDist", "goniFlux", "sphereM", "sphereE"]);
const M = ctx.M, L = ctx.LD.led;
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const fin = (v, m) => ok(typeof v === "number" && Number.isFinite(v), `${m} finite: ${v}`);
const has = (s) => ok(html.includes(s), "text cites: " + s);

/* 1. 광자 */
const p = L.lxPoint(0.35);
near(M.photonE(450).eV, 2.755, 0.001, "450 nm eV"); near(M.photonE(625).eV, 1.98, 0.005, "625 nm eV"); near(M.photonE(530).eV, 2.34, 0.005, "530 nm eV");
near(M.photonE(275).eV, 4.51, 0.005, "275 nm eV"); near(M.photonE(850).eV, 1.46, 0.005, "850 nm eV"); near(M.photonE(450).J, 4.41e-19, 0.01e-19, "450 nm J");
near(M.photonRate(1, 450) / 1e18, 2.27, 0.01, "1 W blue photons"); near(M.photonUmol(1, 450), 3.76, 0.01, "µmol/s");
near(M.photonRate(1, 275) / 1e18, 1.38, 0.01, "275 nm"); near(M.photonRate(1, 625) / 1e18, 3.15, 0.01, "625 nm"); near(M.photonRate(1, 850) / 1e18, 4.28, 0.01, "850 nm");
near(M.photonRate(p.Popt, 450) / 1e18, 1.42, 0.01, "LX-1 photons"); near(M.electronRate(0.35) / 1e18, 2.18, 0.01, "electrons");
near(M.eqeOf(p.Popt, 450, 0.35), 0.652, 0.001, "EQE LX-1"); near(M.eqeOf(0.313, 625, 0.35), 0.45, 0.005, "EQE LX-R"); near(M.eqeOf(0.018, 275, 0.1), 0.04, 0.001, "EQE LX-UV");
near(M.photonRate(p.Popt, 450) * p.iqe / p.eqe / 1e18, 1.67, 0.02, "generated photons"); // 1.68 in figure (rounded from 1.676)
near(p.eqe * L.nm2eV(450) / p.V, 0.609, 0.001, "WPE = EQE hv/qV");
for (const l of [250, 1000]) for (const P of [1e-6, 10]) for (const I of [0.001, 1.5]) { fin(M.photonRate(P, l), "rate"); fin(M.eqeOf(P, l, I), "eqe"); }
ok(M.photonRate(0, 450) === 0 && M.eqeOf(1, 450, 0) === 0, "zero inputs");

/* 2. V(λ), V′(λ), S/P */
near(683 * L.V(555), 683, 2, "555 nm 683"); near(M.monoEff(450, 1), 22.7, 0.3, "450 nm photopic"); near(M.monoEff(450, 0), 773, 3, "450 nm scotopic");
near(M.monoEff(625, 0), 8.5, 0.5, "625 nm scotopic"); near(M.Km(0), 1700, 1e-9, "K scotopic"); near(M.Km(1), 683, 1e-9, "K photopic");
near(L.V(450), 0.033, 0.001, "V(450) Wyman"); near(L.V(625), 0.32, 0.01, "V(625)"); near(M.Vs(507), 0.99, 0.01, "V′ peak"); near(M.Vs(450), 0.455, 1e-6, "V′(450)"); near(M.Vs(625), 0.005, 0.0005, "V′(625)");
const w = L.whiteSpec(), bb = (l) => L.planck(l, 2700);
near(M.visionOf(w.s).sp, 1.70, 0.01, "S/P LX-W"); near(M.visionOf(L.lineE(625, 18)).sp, 0.045, 0.002, "S/P LX-R"); near(M.visionOf(L.lineE(450, 20)).sp, 30, 1, "S/P LX-1"); near(M.visionOf(bb).sp, 1.33, 0.01, "S/P 2700 K");
near(M.visionOf(bb).lerP, 114, 1, "blackbody 2700 visible LER");
for (const l of [380, 555, 780, 300, 900]) for (const m of [0, 0.5, 1]) { const e = M.monoEff(l, m); ok(Number.isFinite(e) && e >= 0, "monoEff " + l + " " + m); }
ok(M.Vs(379) === 0 && M.Vs(781) === 0 && M.Vs(780) > 0, "V′ range ends");

/* 3–4. LER, 스펙트럼, 백색 */
const S = (k, P) => M.specResult(M.PRESET[k], P == null ? 1 : P);
near(S("white").ler, 353, 1, "LX-W LER"); near(S("white", 0.463).lm, 163, 0.6, "LX-W 163 lm"); near(S("white").x, 0.3455, 0.001, "LX-W x"); near(S("white").y, 0.3584, 0.001, "LX-W y");
near(S("white").cct, 5000, 30, "LX-W CCT"); near(S("white").duv, 0.003, 0.001, "LX-W Duv");
near(S("blue").ler, 25.4, 0.3, "LX-1 LER"); near(S("blue", p.Popt).lm, 16.0, 0.2, "LX-1 16 lm"); near(S("green").ler, 682, 2, "555 nm LER");
near(p.Popt * w.eff, 0.463, 0.001, "white 0.463 W"); near(w.eff, 0.737, 0.001, "conv eff"); near(p.Popt * w.eff * L.ler(w.s) / p.Pel, 158, 0.6, "158 lm/W");
near(0.313 * L.ler(L.lineE(625, 18)), 68, 1, "LX-R 68 lm"); near(0.246 * L.ler(L.lineE(530, 30)), 139, 1.5, "LX-G 139 lm"); near(L.ler(L.lineE(530, 30)), 566, 2, "LX-G LER"); near(L.ler(L.lineE(625, 18)), 218, 2, "LX-R LER");
ok(L.ler(L.lineE(555, 60)) < L.ler(L.lineE(555, 2)), "widening 555 lowers LER"); ok(L.ler(L.lineE(450, 60)) > L.ler(L.lineE(450, 20)), "widening 450 raises LER");
near(L.ler(w.s) / L.ler(L.lineE(450, 20)), 14, 0.3, "LER ×14");
const rgb = M.rgbWhite([450, 530, 625], [20, 30, 18], { T: 5000 });
ok(rgb.ok, "RGB in gamut"); near(rgb.ler, 310, 1, "RGB 310"); near(rgb.frac[0], 0.22, 0.01, "B frac"); near(rgb.frac[1], 0.38, 0.01, "G frac"); near(rgb.frac[2], 0.40, 0.01, "R frac");
ok(rgb.frac[0] + rgb.frac[2] > 0.6, "B+R > 60 %");
near(M.rgbWhite([450, 540, 610], [20, 30, 18], { T: 5000 }).ler, 372, 1, "540/610 → 372");
ok(M.rgbWhite([450, 530, 625], [20, 30, 18], { T: 2700 }).ler > rgb.ler, "2700 K higher LER");
ok(!M.rgbWhite([450, 570, 590], [20, 30, 18], { T: 8000 }).ok, "570/590 at 8000 K → out of gamut");
near(M.rgbWhite([450, 570, 590], [20, 30, 18], { T: 2700 }).ler, 497, 5, "570/590 at 2700 K ≈ 500");
const rp = M.specResult(M.PRESET.rgb, 1); near(rp.x, 0.3449, 0.002, "RGB preset white x"); near(rp.y, 0.3519, 0.002, "RGB preset white y");
for (const pk of [440, 650]) for (const fw of [1, 120]) for (const hh of [0, 1]) {
  const r = M.specResult([{ pk, fw, w: hh / M.lineAmp(pk, fw) }], 2); ok(hh === 0 ? r.lm === 0 : Number.isFinite(r.ler) && r.ler >= 0 && r.ler <= 683.5 && Number.isFinite(r.x), "spec extreme " + pk + "/" + fw + "/" + hh);
}
for (const b of [440, 490]) for (const g of [500, 570]) for (const r of [590, 650]) for (const T of [2700, 8000]) for (const k of [0.2, 3]) {
  const x = M.rgbWhite([b, g, r], [20 * k, 30 * k, 18 * k], { T }); ok(Number.isFinite(x.ler) && x.ler >= 0 && x.ler <= 683.5, "rgb extreme");
}

/* 5. 주파장 */
const dom = (pk, fw, wp) => { const c = L.xyz(L.lineE(pk, fw)); return M.dominant(c.x, c.y, wp); };
near(dom(530, 30).lam, 533, 0.5, "LX-G λd"); near(dom(530, 30).purity, 0.93, 0.01, "LX-G purity"); near(dom(450, 20).lam, 452, 0.5, "LX-1 λd"); ok(dom(450, 20).purity > 0.99, "LX-1 purity ~1");
ok(dom(530, 100).purity < dom(530, 30).purity - 0.1, "wide line lower purity");
const P1 = M.dominant(0.22, 0.55); near(P1.lam, 520, 0.5, "fig P λd"); near(P1.purity, 0.45, 0.01, "fig P purity");
const Q1 = M.dominant(0.40, 0.20); ok(Q1.comp, "Q purple"); near(Q1.lam, 521, 0.5, "fig Q λc");
ok(Math.abs(dom(530, 30, M.CH.D65).lam - dom(530, 30).lam) > 0.05, "D65 differs");
ok(Number.isNaN(M.dominant(1 / 3, 1 / 3).lam), "white point → no λd");
ok(M.LOCUS[0].l === 440 && M.LOCUS[M.LOCUS.length - 1].l === 645, "locus 440–645");
for (let x = 0.05; x < 0.75; x += 0.05) for (let y = 0.02; y < 0.85; y += 0.05) if (M.inLocus(x, y)) { const d = M.dominant(x, y); ok(d.purity >= 0 && d.purity <= 1, "purity range"); }

/* 6. 배광 */
const lam = M.beamOf({ kind: "cos", n: 1 }, 163.5, 30);
near(lam.I0, 52.0, 0.1, "LX-W 52 cd"); near(lam.fwhm, 120, 0.3, "120°"); near(lam.cone, 0.25, 0.002, "±30° 25 %");
near(M.beamOf({ kind: "cos", n: 5 }, 163.5).I0, 156, 0.5, "n5 156 cd"); near(M.beamOf({ kind: "cos", n: 5 }, 163.5).fwhm, 59, 0.5, "n5 59°");
const n10 = M.beamOf({ kind: "cos", n: 10 }, 163.5, 30); near(n10.I0, 286, 1, "n10 286 cd"); near(n10.fwhm, 42, 0.5, "n10 42°"); near(n10.cone, 0.79, 0.01, "n10 79 %");
near(M.beamOf({ kind: "iso" }, 163.5).I0, 13.0, 0.05, "iso 13 cd"); near(M.beamOf({ kind: "bat", a: 2 }, 163.5).thPk, 45, 0.5, "batwing peak 45°");
near(M.beamSolid({ kind: "bat", a: 2 }), 2 * Math.PI, 0.001, "batwing Φ = 2πI₀"); near(M.beamSolid({ kind: "cos", n: 5 }), Math.PI / 3, 0.001, "cos5 Φ = πI₀/3");
near(M.coneSr(30), 0.842, 0.001, "30° sr"); near(M.coneSr(60), Math.PI, 1e-9, "60° π"); near(M.coneSr(90), 2 * Math.PI, 1e-9, "90° 2π");
for (const kind of ["cos", "bat", "iso"]) for (const nn of [1, 30]) for (const lm of [10, 1000]) for (const c of [5, 90]) {
  const r = M.beamOf({ kind, n: nn, a: 2 }, lm, c); ok([r.I0, r.Ipk, r.fwhm, r.cone].every(Number.isFinite) && r.cone >= 0 && r.cone <= 1.0001, "beam extreme");
}

/* 7. 바닥 조도 */
const F = (o) => M.floorStats(Object.assign({}, M.LAMP, o, { s: (o.R || M.LAMP.R) / (o.nx || M.LAMP.nx) }));
const one = Object.assign({}, M.LAMP, { nx: 1 });
near(M.floorE(0, 0, one), 122, 0.5, "1 lamp h2 122 lx"); near(M.floorE(0, 0, Object.assign({}, one, { h: 2.5 })), 78, 0.5, "h2.5 78");
near(M.floorE(0, 0, Object.assign({}, one, { h: 3 })), 54, 0.5, "h3 54"); near(M.floorE(0, 0, Object.assign({}, one, { h: 4 })), 30, 0.5, "h4 30");
near(M.floorE(0, 0, Object.assign({}, one, { h: 1 })), 487, 0.5, "h1 487"); near(M.floorE(2, 0, one), 30, 0.5, "r = h → E0/4");
near(F({}).I0, 487, 0.5, "I0 487"); near(F({}).avg, 171, 1, "2×2 avg 171"); near(F({}).onFloor, 0.45, 0.01, "u 0.45");
near(F({ nx: 3 }).avg, 369, 1.5, "3×3 369"); near(F({ nx: 4 }).avg, 646, 2, "4×4 646");
ok(F({ n: 3 }).avg > F({}).avg && F({ n: 3 }).U0 < F({}).U0, "narrow beam: avg↑ U0↓");
near(M.lampsFor(500, 16, 1530, 0.45), 11.6, 0.1, "≈12 lamps");
for (const h of [1, 4]) for (const nx of [1, 4]) for (const R of [2, 8]) for (const nn of [1, 10]) { const r = F({ h, nx, R, n: nn }); ok([r.avg, r.min, r.max, r.U0, r.onFloor].every(Number.isFinite) && r.onFloor <= 1 && r.U0 <= 1 && r.min >= 0, "floor extreme"); }

/* 8. 휘도 */
near(M.lumOf(163.5, 1e-6) / 1e7, 5.2, 0.05, "LX-W 5.2e7 cd/m²"); near(M.lumOf(1530, Math.PI * 0.01) / 1e4, 1.55, 0.01, "lamp 1.55e4");
near(M.lumOf(163.5, 1e-6) / 1e4, 5200, 50, "×5000 fluorescent"); near(1.6e9 / M.lumOf(163.5, 1e-6), 30, 1.5, "sun /30");
const Ad = Math.PI * 0.01, Ld = M.lumOf(1530, Ad);
near(M.discE(Ld, Ad, 0.2) / M.pointE(1530, 0.2), 0.80, 0.005, "0.2 m −20 %"); near(M.farDist(Ad, 0.01), 0.995, 0.005, "1 % distance ≈ 1 m");
near(M.farDist(Ad, 0.01) / 0.2, 5, 0.03, "5× diameter");
near(M.discE(M.lumOf(163.5, 1e-6), 1e-6, 1), M.pointE(163.5, 1), 1e-3, "far field independent of area");
for (const lm of [1, 1e4]) for (const A of [1e-7, 1]) for (const d of [0.01, 10]) { fin(M.lumOf(lm, A), "L"); fin(M.discE(M.lumOf(lm, A), A, d), "discE"); ok(M.discE(M.lumOf(lm, A), A, d) <= M.pointE(lm, d) + 1e-9, "disc ≤ point"); }

/* 9. 측정 */
const lamO = { kind: "cos", n: 1 }, I0l = 163.5 / M.beamSolid(lamO);
const g10 = M.goniFlux(lamO, I0l, 10, 0, 7); near(g10.flux, 164.4, 0.1, "10° goni"); ok(g10.N === 9, "9 points"); near(g10.flux / 163.5 - 1, 0.005, 0.001, "+0.5 %");
near(M.goniFlux(lamO, I0l, 30, 0, 7).flux / 163.5 - 1, 0.047, 0.002, "30° +4.7 %");
const nO = { kind: "cos", n: 10 }, I0n = 163.5 / M.beamSolid(nO);
near(M.goniFlux(nO, I0n, 10, 0, 7).flux / 163.5 - 1, 0.014, 0.001, "n10 10° +1.4 %"); near(M.goniFlux(nO, I0n, 30, 0, 7).flux / 163.5 - 1, 0.18, 0.005, "n10 30° +18 %");
near(M.sphereM(0.98, 0.02), 24.7, 0.05, "M 24.7"); near(M.sphereM(0.97, 0.02), 19.6, 0.05, "M 19.6"); near(1 - M.sphereM(0.97, 0.02) / M.sphereM(0.98, 0.02), 0.21, 0.01, "−21 %");
near(M.sphereE(163.5, 0.25, 0.98, 0.02), 5150, 10, "wall 5150 lx");
for (const st of [1, 30]) for (const z of [0, 0.05]) for (const k of [lamO, nO, { kind: "bat", a: 2 }]) { const g = M.goniFlux(k, 50, st, z, 7); fin(g.flux, "goni"); ok(g.flux > 0, "goni > 0"); }
for (const r of [0.8, 0.99]) for (const f of [0.005, 0.1]) { const m = M.sphereM(r, f); ok(Number.isFinite(m) && m > 0 && m < 1 / f, "M range"); }

/* 본문 인용 문자열 */
["0.629 W", "16 lm", "163 lm", "158 lm/W", "52 cd", "487 cd", "122 lx", "1,530 lm", "2.18 × 10¹⁸", "1.42 × 10¹⁸", "2.27 × 10¹⁸", "3.76 µmol/s", "353 lm/W", "5.2 × 10⁷", "24.7", "19.6", "Wyman"].forEach(has);
console.log(`light-sims: ${n} checks passed`);
