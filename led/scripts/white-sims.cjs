#!/usr/bin/env node
/* 11장 백색 LED와 형광체(chapters/white.html) 시뮬레이터 회귀 검사. 외부 패키지 없음.
   장 스크립트의 model 블록을 잘라 실행하고, 본문·LX 노트·해볼 것·퀴즈가 인용하는 수치와 입력 극단값을 확인한다. */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const ctx = models("white", ["white", "cri", "mix", "mc", "bin", "angle", "therm"],
  ["whiteAt", "stokesOf", "convForCCT", "phosQ", "criOf", "TCS", "reflect", "w80At", "W80", "W90", "qdAt", "routeOf", "LXW_XY",
   "mcLayer", "macSteps", "binXY", "binSpread", "stepsPerPct", "MAC", "angleColor", "ANG", "thermAt"]);
const M = ctx.M, L = ctx.LD.led;
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
const fin = (v, m) => ok(typeof v === "number" && Number.isFinite(v), `${m} finite: ${v}`);

/* 1. LX-W 기준값과 열 장부 */
const w = M.whiteAt(0.817);
near(w.cct, 4995, 10, "LX-W CCT"); near(w.duv, 0.003, 0.0003, "LX-W Duv"); near(w.ler, 353, 1, "LER"); near(w.lm, 163.5, 0.3, "lm");
near(w.lmW, 158.4, 0.3, "lm/W"); near(w.Wout, 0.463, 0.001, "white W"); near(w.eff, 0.737, 0.001, "eff");
near(w.stokes, 0.105, 0.001, "Stokes W"); near(w.qeLoss, 0.020, 0.001, "QE loss W"); near(w.pkgLoss, 0.040, 0.001, "pkg loss W"); near(w.heat, 0.165, 0.002, "phosphor heat");
near(w.Popt * 0.817, 0.514, 0.001, "absorbed"); near(w.Popt * 0.817 * (450 / 565) * 0.95, 0.389, 0.001, "yellow W"); near(w.Popt * 0.183, 0.115, 0.001, "remaining blue");
near(w.blueShare, 0.228, 0.001, "blue share");
near(M.stokesOf(450, 565).ratio, 0.796, 0.001, "Stokes ratio"); near(M.stokesOf(450, 630).ratio, 0.714, 0.001, "red Stokes"); near(M.stokesOf(405, 620).ratio, 0.653, 0.001, "UV→red");
near(M.stokesOf(450, 565).Ee, 2.194, 0.002, "565 nm eV"); near(0.95 * 450 / 565, 0.757, 0.001, "yellow per W absorbed");
near(M.phosQ(85), 0.97, 1e-9, "quench 85 °C (ch01)");

/* 2. 형광체 양 → 색 */
near(M.convForCCT(6500), 0.741, 0.002, "conv 6500 K"); near(M.convForCCT(4000), 0.937, 0.002, "conv 4000 K");
const w1 = M.whiteAt(1); near(w1.cct, 3711, 10, "c=1 CCT"); near(w1.duv, 0.042, 0.001, "c=1 Duv");
const w9 = M.whiteAt(0.9); near(w9.cct, 4214, 10, "c=0.9 CCT"); near(w9.duv, 0.0203, 0.0005, "c=0.9 Duv"); near(w9.ler, 396, 1, "c=0.9 LER"); near(w9.lm, 179, 1, "c=0.9 lm");
ok(M.whiteAt(0.741).lm < w.lm && w.lm < M.whiteAt(0.937).lm, "lm rises with conv in this range");
for (const c of [0, 0.001, 0.5, 1, -1, 2]) { const r = M.whiteAt(c); for (const k of ["x", "y", "cct", "duv", "ler", "lm", "heat"]) fin(r[k], `whiteAt(${c}).${k}`); ok(r.eff <= 1 && r.eff >= 0, "eff range " + c); }
const b = L.xyz(L.lineE(450, 20)); near(b.x, 0.156, 0.002, "blue x"); near(b.y, 0.018, 0.002, "blue y");

/* 3. 연색 지수(교육용) */
const c0 = M.criOf(L.whiteSpec().s);
near(c0.Ra, 71.0, 0.1, "LX-W Ra"); near(c0.R9, -10, 1, "LX-W R9"); ok(c0.R[5] <= Math.min(...c0.R), "R6 worst"); near(c0.R[4], 60, 1, "R5");
near(M.criOf(L.whiteSpec().s, { k: 1.43 }).Ra, 61.7, 0.3, "more saturated set ~62");
for (const T of [2700, 3000, 4000, 6500]) near(M.criOf((l) => L.planck(l, T)).Ra, 100, 0.01, "blackbody Ra " + T);
for (const k of [0.3, 1.6]) { const r = M.criOf(L.whiteSpec().s, { k }); fin(r.Ra, "Ra k=" + k); r.R.forEach((v) => fin(v, "Ri")); }
for (const c of [0, 1]) fin(M.criOf(M.whiteAt(c).s).Ra, "Ra extreme conv " + c);
ok(Number.isNaN(M.criOf(() => 0).Ra), "zero spectrum → NaN guarded");
for (let i = 0; i < 9; i++) for (const l of [360, 555, 830]) { const r = M.reflect(i, l, 1.6); ok(r >= 0 && r <= 1, "reflectance range"); }

/* 4. LX-W80·LX-W90 */
const a = M.w80At(M.W80.yp), a9 = M.w80At(M.W90.yp);
near(a.redShare, 0.256, 0.001, "W80 red share"); near(a.conv, 0.845, 0.001, "W80 conv"); near(a.ler, 326, 1, "W80 LER");
near(a.cri.Ra, 81.9, 0.1, "W80 Ra"); near(a.cri.R9, 38, 1, "W80 R9"); near(a.lm, 148.9, 0.2, "W80 lm"); near(1 - a.lm / w.lm, 0.089, 0.001, "W80 loss");
near(a.lmW, 144, 0.5, "W80 lm/W"); near(a.eff, 0.727, 0.001, "W80 eff"); near(1 - a.ler / w.ler, 0.077, 0.002, "W80 LER drop");
near(a9.redShare, 0.351, 0.001, "W90 red share"); near(a9.cri.Ra, 88.8, 0.1, "W90 Ra"); near(a9.cri.R9, 64, 1, "W90 R9"); near(a9.lm, 141.4, 0.2, "W90 lm"); near(1 - a9.lm / w.lm, 0.135, 0.001, "W90 loss");
const ax = L.xyz(a.s), axc = L.cctDuv(ax.x, ax.y); near(axc.cct, 4995, 10, "W80 same CCT"); near(axc.duv, 0.003, 0.0003, "W80 same Duv");
const a650 = M.w80At(550, 650); ok(a650.cri.R9 > a.cri.R9 && a650.lm < a.lm, "650 nm red: R9 up, lm down");
near(M.w80At(565).redShare, 0, 1e-6, "565 = LX-W"); near(M.w80At(565).lm, w.lm, 0.2, "565 lm = LX-W");
for (const yp of [530, 565]) for (const rp of [610, 660]) { const m = M.w80At(yp, rp); ok(m.ok, `w80 ok ${yp}/${rp}`); fin(m.lm, "w80 lm"); fin(m.cri.Ra, "w80 Ra"); }

/* 5. 세 길 */
const ry = M.routeOf("yag"), ru = M.routeOf("uv"), rg = M.routeOf("rgb"), rw = M.routeOf("w80");
near(ry.lmWel, 158, 0.5, "YAG lm/W el"); near(ry.cri.Ra, 71.0, 0.1, "YAG Ra");
near(ru.ler, 303, 1, "UV LER"); near(ru.cri.Ra, 93.5, 0.2, "UV Ra"); near(ru.lmWel, 102, 0.6, "UV lm/W"); near(ru.eff, 0.612, 0.002, "UV eff");
near(rg.ler, 314, 1, "RGB LER"); near(rg.lmWel, 105, 0.6, "RGB lm/W"); near(rg.cri.Ra, 55.7, 0.2, "RGB Ra");
near(rw.lmWel, 144, 0.6, "W80 route lm/W");
for (const r of [ry, ru, rg, rw]) { near(r.cct, 4995, 10, "route CCT"); near(r.duv, 0.003, 0.0003, "route Duv"); }

/* 6. 양자점 */
const q = M.qdAt(530, 630, 30, 0.9); near(q.ler, 294, 1, "QD LER"); near(q.lm, 125, 0.6, "QD lm"); near(q.cri.Ra, 53.8, 0.2, "QD Ra"); near(q.cri.R9, -116, 1, "QD R9");
near(M.qdAt(530, 630, 80, 0.9).cri.Ra, 93, 0.5, "QD 80 nm Ra"); near(M.qdAt(530, 630, 80, 0.9).ler, 297, 1.5, "QD 80 nm LER");
const q545 = M.qdAt(545, 630, 30, 0.9); ok(q545.ler > q.ler && q545.cri.R[4] < q.cri.R[4], "green 545: LER up, R5 worse");
for (const g of [515, 555]) for (const r of [600, 660]) for (const fw of [20, 110]) for (const qe of [0.5, 1]) { const m = M.qdAt(g, r, fw, qe); if (m.ok) { fin(m.lm, "qd lm"); fin(m.cri.Ra, "qd Ra"); ok(m.conv >= 0 && m.conv <= 1.0001, "qd conv range " + m.conv); } }

/* 7. 몬테카를로 */
const mc = M.mcLayer({ t: 80, mua: 0.01, mus: 0.02, R: 0.8, n: 20000, keep: 30, seed: 7 });
near(mc.conv, 0.818, 0.005, "MC conv default"); near(mc.fBlue + mc.fYel + mc.fChip + mc.fQE, 1, 1e-9, "MC photon balance"); ok(mc.paths.length === 30, "kept paths");
ok(M.mcLayer({ t: 80, mua: 0.01, mus: 0, R: 0.8, n: 20000, seed: 7 }).conv < 0.75, "no scattering → less conversion");
ok(M.mcLayer({ t: 80, mua: 0.01, mus: 0.02, R: 0.95, n: 20000, seed: 7 }).fChip < mc.fChip, "R 0.95 → less chip loss");
for (const t of [10, 200]) for (const mua of [0.001, 0.04]) for (const s of [0, 6]) for (const R of [0.3, 0.98]) {
  const r = M.mcLayer({ t, mua, mus: mua * s, R, n: 500, seed: 3 }); ok(r.conv >= 0 && r.conv <= 1 && Math.abs(r.fBlue + r.fYel + r.fChip + r.fQE - 1) < 1e-9, "MC extremes");
}

/* 8. 빈닝 */
near(M.stepsPerPct(), 2.56, 0.02, "steps per 1 %"); const t0 = M.binXY(0.817, 450); near(t0.x, 0.3455, 0.0002, "bin target x"); near(t0.y, 0.3584, 0.0002, "bin target y");
near(Math.hypot(M.binXY(0.817 * 1.01, 450).x - t0.x, M.binXY(0.817 * 1.01, 450).y - t0.y), 0.0071, 0.0003, "1 % ≈ 0.007 xy");
const b1 = M.binSpread(1, 0, 2000, 11); near(b1.y3, 0.76, 0.01, "σ1 % 3-step yield");
const b2 = M.binSpread(2, 1.5, 2000, 11); near(b2.y3, 0.42, 0.015, "σ2 %/1.5 nm 3-step"); near(b2.y7, 0.82, 0.015, "σ2 %/1.5 nm 7-step");
ok(M.binSpread(0, 0, 100, 1).y1 === 1, "no spread → all in 1-step");
for (const [sc, sl] of [[4, 4], [0, 4], [4, 0]]) { const r = M.binSpread(sc, sl, 300, 5); ok(r.pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.n)), "bin finite"); }

/* 9. 각도별 색 */
const D = []; for (let d = 0; d <= 80; d += 2) D.push(d);
const at = (r, d) => r.pts.find((p) => p.deg === d);
const sl = M.angleColor(0.817, M.ANG.g.slab, D), cf = M.angleColor(0.817, M.ANG.g.conf, D), rm = M.angleColor(0.817, M.ANG.g.remote, D);
near(at(sl, 0).cct, 5741, 10, "slab 0°"); near(at(sl, 60).cct, 4743, 10, "slab 60°"); near(sl.duvMax, 0.0279, 0.0005, "slab Δu'v'");
near(at(cf, 0).cct, 5219, 10, "conf 0°"); near(at(cf, 60).cct, 4948, 10, "conf 60°"); near(cf.duvMax, 0.0082, 0.0005, "conf Δu'v'");
near(rm.duvMax, 0, 1e-9, "remote uniform"); near(at(rm, 0).cct, 4995, 10, "remote CCT"); near(sl.tau, 1.42, 0.01, "slab tau");
for (const c of [0.6, 0.95]) for (const g of [0, 0.3, 1]) { const r = M.angleColor(c, g, [0, 45, 80]); r.pts.forEach((p) => fin(p.cct, "angle cct")); fin(r.tau, "tau"); }

/* 10. 열소광 */
const th = M.thermAt(85); near(th.lm, 141.8, 0.3, "85 °C lm"); near(th.lmW, 143.2, 0.3, "85 °C lm/W"); near(th.cct, 5066, 10, "85 °C CCT"); near(th.duv, 0.0034, 0.0003, "85 °C Duv");
near(th.Popt / L.lxPoint(0.35).Popt, 0.894, 0.003, "chip hot/cold");
const th3 = M.thermAt(85, 0.0015); near(th3.lm, 133.0, 0.3, "strong quench lm"); near(th3.cct, 5207, 10, "strong quench CCT");
near(M.thermAt(150).lm, 118.2, 0.3, "150 °C lm"); near(M.thermAt(25).lm, 163.5, 0.3, "25 °C lm");
for (const T of [25, 150, 200]) for (const k of [0.0005, 0.0015]) { const r = M.thermAt(T, k); fin(r.lm, "therm lm"); fin(r.cct, "therm cct"); ok(r.q > 0 && r.q <= 1, "q range"); }

console.log(`white-sims: ${n} checks passed`);
