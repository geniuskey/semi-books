/* Copyright (c) 2026 geniuskey. MIT. */
/* 공용 시뮬레이터 키트(SimKit). 책의 js/common.js 바로 뒤에 defer 없이 싣는다:
     <script src="../../shared/js/sim-kit.js" data-kit="PW"></script>   ← data-kit은 그 책의 전역 객체 이름
   하는 일
   1) chart가 없는 책(구형 키트)에 K.chart를 심는다. v2 키트를 가진 책의 chart는 건드리지 않는다.
   2) 구형 키트의 캔버스 글자에서 V_DD·T_e·1e-7 같은 표기를 아래·위첨자로 그린다.
   3) 그래프 위에 십자선과 값 상자를 겹친 캔버스로 띄운다(원래 그림은 다시 그리지 않는다).
   4) 해설(.sim-note)의 "해볼 것 ① ② ③"을 단계 목록으로 나눈다.
   5) 물리 장면을 그리는 도구 SimKit.* (입자, 광선, 재질, 웨이퍼, 히트맵, 플라스마, 루프)를 제공한다. */
(function () {
  "use strict";
  const NS = window[document.currentScript.dataset.kit];
  if (!NS) return;
  const K = (window.SimKit = { ns: NS });
  const V2 = !!NS.parseRich;
  const proto = CanvasRenderingContext2D.prototype, rawFill = proto.fillText, rawMeasure = proto.measureText;
  K.color = NS.color; K.palette = NS.palette; K.isDark = NS.isDark; K.onTheme = NS.onTheme; K.fmt = NS.fmt;
  K.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  K.lerp = (a, b, t) => a + (b - a) * t;
  K.approach = (x, target, dt, tau = 0.12) => target + (x - target) * Math.exp(-dt / Math.max(1e-4, tau));
  K.ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  /** 시드 고정 난수: 다시 그려도 같은 그림이 나온다. const rnd = SimKit.rng(7); rnd() */
  K.rng = function (seed) { let a = seed >>> 0; return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* ------------------------------------------------------------ color utils */
  /** 색에 투명도: K.alpha('#0e9384', .2), K.alpha('rgb(1,2,3)', .5), K.alpha('accent', .2)(CSS 변수 이름) */
  K.alpha = function (c, a) {
    c = String(c || "").trim();
    if (/^[a-z][a-z0-9-]*$/i.test(c) && !/^(rgb|hsl)/i.test(c)) { const v = K.color(c); if (v) c = v; }
    if (c[0] === "#") {
      const h = c.length <= 5 ? c.slice(1).split("").map((x) => x + x).join("") : c.slice(1);
      return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`;
    }
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (m) return `rgba(${m[1].split(/[ ,/]+/).filter(Boolean).slice(0, 3).join(",")},${a})`;
    return c;
  };
  /** 두 색 섞기(#hex/rgb): K.mix(a, b, t) */
  K.mix = function (a, b, t) {
    const p = (c) => { const m = K.alpha(c, 1).match(/rgba\((\d+),(\d+),(\d+)/); return m ? [+m[1], +m[2], +m[3]] : [128, 128, 128]; };
    const A = p(a), B = p(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`;
  };

  /* ------------------------------------------------------------ canvas drawing utils */
  /** 둥근 사각형 경로(채우기/선은 호출자가): K.rrect(ctx,x,y,w,h,r); ctx.fill() */
  K.rrect = function (ctx, x, y, w, h, r = 6) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  };
  /** 화살표: K.arrow(ctx, x0,y0, x1,y1, {color, width, head, dash, both}) */
  K.arrow = function (ctx, x0, y0, x1, y1, o = {}) {
    const col = o.color || K.color("text-dim"), lw = o.width || 1.5, hd = o.head || 4 + lw * 2.2;
    const a = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 0.5) return;
    ctx.save();
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw; ctx.lineCap = "round";
    ctx.setLineDash(o.dash || []);
    const sh = Math.min(hd * 0.8, len / 2);
    ctx.beginPath();
    ctx.moveTo(x0 + (o.both ? Math.cos(a) * sh : 0), y0 + (o.both ? Math.sin(a) * sh : 0));
    ctx.lineTo(x1 - Math.cos(a) * sh, y1 - Math.sin(a) * sh); ctx.stroke();
    ctx.setLineDash([]);
    const head = (x, y, ang) => {
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x - hd * Math.cos(ang - 0.42), y - hd * Math.sin(ang - 0.42));
      ctx.lineTo(x - hd * 0.62 * Math.cos(ang), y - hd * 0.62 * Math.sin(ang));
      ctx.lineTo(x - hd * Math.cos(ang + 0.42), y - hd * Math.sin(ang + 0.42));
      ctx.closePath(); ctx.fill();
    };
    head(x1, y1, a);
    if (o.both) head(x0, y0, a + Math.PI);
    ctx.restore();
  };

  /**
   * 서식 텍스트(아래·위첨자): "V_DD", "C_{BL}", "10^{-9}", "I_on/I_off", "cm^-3". 밑줄 문자 그대로는 "\_".
   *   K.text(ctx, "V_t = 0.5 V", x, y, {align, baseline, font, color, halo, weight, size}) → 그린 폭(px)
   * align/baseline/font/color를 주지 않으면 ctx의 현재 값을 쓴다. halo: 배경색 테두리로 선·격자 위에서도 읽히게.
   */
  const RICH_RE = /[_^]/;
  const SUBCH = /[A-Za-z0-9Ͱ-Ͽ′'*]/;
  function parseRich(str) {
    const out = [];
    let buf = "", i = 0;
    const flush = () => { if (buf) out.push({ t: buf, k: 0 }); buf = ""; };
    while (i < str.length) {
      const c = str[i];
      if (c === "\\" && (str[i + 1] === "_" || str[i + 1] === "^")) { buf += str[i + 1]; i += 2; continue; }
      if (c === "_" || c === "^") {
        let j = i + 1, t = "", braced = false;
        if (str[j] === "{") {
          const e = str.indexOf("}", j);
          if (e > j) { t = str.slice(j + 1, e); j = e + 1; braced = true; }
        } else {
          if (c === "^" && /[+\-−]/.test(str[j] || "")) { t += str[j]; j++; }
          // 숫자로 시작하면 숫자만(화학식 Si_3N_4), 아니면 글자·숫자 묶음(V_DD, t_ox, V_t0)
          const digitsOnly = /[0-9]/.test(str[j] || "");
          while (j < str.length && (digitsOnly ? /[0-9]/.test(str[j]) : SUBCH.test(str[j]))) { t += str[j]; j++; }
        }
        // 부호 하나만 있는 위첨자(n^+, p^-, ^{+})도 받는다. 아래첨자는 중괄호로 감쌀 때만.
        if (t && (braced || c === "^" || !/^[+\-−]$/.test(t))) { flush(); out.push({ t: c === "^" ? t.replace(/^-/, "−") : t, k: c === "_" ? 1 : -1 }); i = j; continue; }
      }
      buf += c; i++;
    }
    flush();
    return out;
  }
  K.parseRich = parseRich;
  function richRuns(ctx, str) {
    const base = ctx.font, m = base.match(/(\d*\.?\d+)px/), size = m ? parseFloat(m[1]) : 12;
    const small = m ? base.replace(m[0], (size * 0.74).toFixed(2) + "px") : base;
    const runs = RICH_RE.test(str) ? parseRich(str) : [{ t: str, k: 0 }];
    let w = 0;
    runs.forEach((r) => { ctx.font = r.k ? small : base; r.w = rawMeasure.call(ctx, r.t).width; r.f = ctx.font; w += r.w; });
    ctx.font = base;
    return { runs, w, size };
  }
  function applyTextOpts(ctx, o) {
    if (o.font) ctx.font = o.font;
    else if (o.size || o.weight || o.mono) {
      const fam = o.mono ? K.fontMono() : K.fontSans();
      ctx.font = `${o.weight || 400} ${o.size || 12}px ${fam}`;
    }
    if (o.color) ctx.fillStyle = o.color;
    if (o.align) ctx.textAlign = o.align;
    if (o.baseline) ctx.textBaseline = o.baseline;
  }
  K.text = function (ctx, str, x, y, o = {}) {
    str = String(str);
    ctx.save();
    applyTextOpts(ctx, o);
    const align = ctx.textAlign;
    const { runs, w, size } = richRuns(ctx, str);
    let sx = align === "center" ? x - w / 2 : align === "right" || align === "end" ? x - w : x;
    ctx.textAlign = "left";
    const dyOf = (k) => (k === 1 ? size * 0.3 : k === -1 ? -size * 0.42 : 0);
    if (o.halo) {
      ctx.save();
      ctx.strokeStyle = o.halo === true ? K.color("canvas-bg") : o.halo;
      ctx.lineWidth = o.haloWidth || 3.5; ctx.lineJoin = "round";
      let hx = sx;
      runs.forEach((r) => { ctx.font = r.f; ctx.strokeText(r.t, hx, y + dyOf(r.k)); hx += r.w; });
      ctx.restore();
    }
    runs.forEach((r) => { ctx.font = r.f; rawFill.call(ctx, r.t, sx, y + dyOf(r.k)); sx += r.w; });
    ctx.restore();
    return w;
  };
  /** 서식 텍스트 폭(px): K.textWidth(ctx, "V_DD", {size}) */
  K.textWidth = function (ctx, str, o = {}) {
    ctx.save(); applyTextOpts(ctx, o);
    const w = richRuns(ctx, String(str)).w;
    ctx.restore();
    return w;
  };
  /** 상자 폭에 맞춰 줄바꿈해 그린다(공백 기준). 그린 줄 수를 돌려준다. K.wrapText(ctx, s, x, y, maxW, lineH, maxLines) */
  K.wrapText = function (ctx, text, x, y, maxW, lineH, maxLines = 9) {
    const words = String(text).split(/(\s+)/); let line = "", n = 0;
    const flush = () => { K.text(ctx, line.trim(), x, y + n * lineH); n++; line = ""; };
    for (const w of words) {
      if (K.textWidth(ctx, line + w) <= maxW || !line) { line += w; continue; }
      if (n >= maxLines - 1) { line += w; break; }
      flush(); line = w.replace(/^\s+/, "");
    }
    if (line && n < maxLines) flush();
    return n;
  };
  /** 캔버스 글꼴 패밀리(CSS 변수 --font, --mono) */
  let famSans = "", famMono = "";
  K.fontSans = () => famSans || (famSans = getComputedStyle(document.documentElement).getPropertyValue("--font").trim() || "sans-serif");
  K.fontMono = () => famMono || (famMono = getComputedStyle(document.documentElement).getPropertyValue("--mono").trim() || "monospace");
  /** ctx.font 문자열: K.font(12, 600) / K.font(11, 400, true) → 모노 */
  /**
   * ctx.font 문자열. 두 가지 호출 형식을 모두 받는다.
   *   K.font(12, 600) / K.font(11, 400, true) → (크기, 굵기, 모노)
   *   K.font(11, true) / K.font(12, false, 700) → (크기, 모노, 굵기) — 예전 형식
   */
  K.font = function (size = 12, a, b) {
    let weight = 400, mono = false;
    if (typeof a === "boolean") { mono = a; if (b != null) weight = b; }
    else { if (a != null) weight = a; mono = !!b; }
    return `${weight} ${size}px ${mono ? K.fontMono() : K.fontSans()}`;
  };
  /** 둥근 배지(라벨 상자): K.badge(ctx, "ACT", x, y, {bg, fg, border, align:'center', pad, r, size, weight, mono}) → {w,h} */
  K.badge = function (ctx, str, x, y, o = {}) {
    ctx.save();
    ctx.font = K.font(o.size || 11, o.weight || 600, !!o.mono);
    const pad = o.pad != null ? o.pad : 6, h = (o.size || 11) + 8;
    const w = K.textWidth(ctx, str) + pad * 2;
    const align = o.align || "center";
    const bx = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    const by = y - h / 2;
    K.rrect(ctx, bx, by, w, h, o.r != null ? o.r : h / 2);
    ctx.fillStyle = o.bg || K.color("bg-elev"); ctx.fill();
    if (o.border !== false) { ctx.strokeStyle = o.border || K.color("border"); ctx.lineWidth = 1; ctx.stroke(); }
    ctx.fillStyle = o.fg || K.color("text"); ctx.textBaseline = "middle"; ctx.textAlign = "left";
    K.text(ctx, str, bx + pad, y + 0.5);
    ctx.restore();
    return { w, h, x: bx, y: by };
  };

  /* ------------------------------------------------------------ chart */
  const supExp = (e) => String(e).replace("-", "−");
  /** 숫자 → 서식 문자열(지수는 10^{n}): K.num(4.9e-9) → "4.9×10^{−9}" */
  K.num = function (v, digits = 3) {
    if (!isFinite(v)) return "—";
    const s = K.fmt(v, digits);
    const m = s.match(/^(-?[\d.]+)e([+-]?\d+)$/);
    if (!m) return s.replace(/^-/, "−");
    const mant = Number(m[1]), e = Number(m[2]);
    return (mant === 1 ? "" : mant === -1 ? "−" : String(mant).replace("-", "−") + "×") + "10^{" + supExp(e) + "}";
  };
  function logTickFmt(v) {
    const e = Math.floor(Math.log10(v) + 1e-9), mant = Number((v / Math.pow(10, e)).toPrecision(2));
    if (e >= -2 && e <= 4) return String(Number(v.toPrecision(3)));
    return (mant === 1 ? "" : mant + "×") + "10^{" + supExp(e) + "}";
  }
  function linTickFmt(v) {
    if (v === 0) return "0";
    const a = Math.abs(v);
    if (a >= 1e5 || a < 1e-3) {
      const e = Math.floor(Math.log10(a) + 1e-9), m = Number((v / Math.pow(10, e)).toPrecision(3));
      return (m === 1 ? "" : m === -1 ? "−" : String(m).replace("-", "−") + "×") + "10^{" + supExp(e) + "}";
    }
    return String(Number(v.toPrecision(4))).replace("-", "−");
  }
  function niceTicks(a, b, log, n, room) {
    if (log) {
      const la = Math.log10(a), lb = Math.log10(b);
      const out = [];
      const span = lb - la;
      let step = 1;
      if (room && span / step > room) step = Math.ceil(span / room);
      for (let e = Math.ceil(la - 1e-9); e <= lb + 1e-9; e++) if (e % step === 0 || step === 1) out.push(Math.pow(10, e));
      if (out.length < 3 && span <= 2.5) {
        // 한두 자리 범위: 1·2·5 눈금
        const extra = [];
        for (let e = Math.floor(la) - 1; e <= Math.ceil(lb); e++) [1, 2, 5].forEach((m) => { const v = m * Math.pow(10, e); if (v >= a * (1 - 1e-9) && v <= b * (1 + 1e-9)) extra.push(v); });
        return extra.sort((p, q) => p - q);
      }
      return out;
    }
    const span = b - a, raw = span / (n || 5), mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= (n || 5) + 0.5) || raw;
    const out = []; for (let v = Math.ceil(a / step - 1e-9) * step; v <= b + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
    return out;
  }
  function minorLogTicks(a, b) {
    const out = [];
    for (let e = Math.floor(Math.log10(a)); e <= Math.ceil(Math.log10(b)); e++) for (let m = 2; m <= 9; m++) { const v = m * Math.pow(10, e); if (v > a && v < b) out.push(v); }
    return out;
  }
  K.ticks = niceTicks;

  K.chart = function (ctx, box, opts) {
    const P = K.palette();
    const dpr = (ctx.getTransform && ctx.getTransform().a) || 1;
    const W = ctx.canvas.width / dpr, H = ctx.canvas.height / dpr;
    if (!box) box = { x: 58, y: 16, w: W - 58 - 18, h: H - 16 - 46 };
    const [x0, x1] = opts.x, [y0, y1] = opts.y;
    const lx = (v) => (opts.logX ? Math.log10(v) : v);
    const ly = (v) => (opts.logY ? Math.log10(v) : v);
    const X = (v) => box.x + ((lx(v) - lx(x0)) / (lx(x1) - lx(x0))) * box.w;
    const Y = (v) => box.y + box.h - ((ly(v) - ly(y0)) / (ly(y1) - ly(y0))) * box.h;
    const invX = (px) => { const u = lx(x0) + ((px - box.x) / box.w) * (lx(x1) - lx(x0)); return opts.logX ? Math.pow(10, u) : u; };
    const invY = (py) => { const u = ly(y0) + ((box.y + box.h - py) / box.h) * (ly(y1) - ly(y0)); return opts.logY ? Math.pow(10, u) : u; };
    const powFmt = (v) => { const e = Math.floor(Math.log10(v) + 1e-9), mant = Number((v / Math.pow(10, e)).toPrecision(2)); return (mant === 1 ? "" : mant + "×") + "10^{" + supExp(e) + "}"; };
    const logFmtFor = (a, b) => { const e0 = Math.floor(Math.log10(a) + 1e-9), e1 = Math.ceil(Math.log10(b) - 1e-9); return e0 < -2 || e1 > 4 ? powFmt : logTickFmt; };
    const xFmt = opts.xFmt ? (v) => pretty(opts.xFmt(v)) : (opts.logX ? logFmtFor(x0, x1) : linTickFmt), yFmt = opts.yFmt ? (v) => pretty(opts.yFmt(v)) : (opts.logY ? logFmtFor(y0, y1) : linTickFmt);
    const T = ctx.getTransform(), clear = Math.abs(T.e) < 1 && Math.abs(T.f) < 1;  // 옮겨 그린 판이 아니면 캔버스 크기에 맞춰 이름표를 당긴다
    const crisp = (v) => Math.round(v) + 0.5;
    const series = opts.series || [];
    const colorOf = (s, i) => s.color || P.series[i % P.series.length];
    const monoF = K.font(11, 400, true), sansF = K.font(12, 400);
    ctx.save();
    ctx.font = monoF;
    ctx.lineWidth = 1;
    // 그림 영역 바탕: 위에서 아래로 옅어지는 면
    const back = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
    back.addColorStop(0, K.alpha(P.accent, K.isDark() ? 0.07 : 0.035)); back.addColorStop(1, K.alpha(P.accent, 0));
    ctx.fillStyle = back; ctx.fillRect(box.x, box.y, box.w, box.h);
    // 띠는 그림 영역 밖으로 넘치지 않게 자른다
    const clampX = (v) => Math.max(box.x, Math.min(box.x + box.w, v)), clampY = (v) => Math.max(box.y, Math.min(box.y + box.h, v));
    const bandLabels = [];  // 띠 이름은 선·곡선 위에 오도록 맨 나중에 그린다
    (opts.bands || []).forEach((b) => {
      const a = clampX(X(b.x0)), c = clampX(X(b.x1));
      if (Math.abs(c - a) < 0.5) return;
      ctx.fillStyle = b.color || K.alpha(P.accent, 0.08); ctx.fillRect(Math.min(a, c), box.y, Math.abs(c - a), box.h);
      if (b.label) { const bot = b.labelPos === "bottom"; bandLabels.push({ t: b.label, x: (a + c) / 2, y: bot ? box.y + box.h - 4 : box.y + 4, align: "center", base: bot ? "bottom" : "top", color: b.labelColor || P.dim }); }
    });
    (opts.hbands || []).forEach((b) => {
      const a = clampY(Y(b.y0)), c = clampY(Y(b.y1));
      if (Math.abs(c - a) < 0.5) return;
      ctx.fillStyle = b.color || K.alpha(P.accent, 0.08); ctx.fillRect(box.x, Math.min(a, c), box.w, Math.abs(c - a));
      if (b.label) bandLabels.push({ t: b.label, x: box.x + 6, y: Math.min(a, c) + 3, align: "left", base: "top", color: b.labelColor || P.dim });
    });
    // grid + ticks
    const xt = Array.isArray(opts.xTicks) ? opts.xTicks : niceTicks(x0, x1, opts.logX, opts.xTicks || 6, Math.max(2, box.w / 46));
    const yt = Array.isArray(opts.yTicks) ? opts.yTicks : niceTicks(y0, y1, opts.logY, opts.yTicks || 5, Math.max(2, box.h / 22));
    if (opts.grid !== false) {
      ctx.strokeStyle = P.grid;
      if (opts.minor !== false) {
        ctx.save(); ctx.globalAlpha = 0.5;
        if (opts.logX && Math.log10(x1 / x0) <= 9) minorLogTicks(x0, x1).forEach((v) => { const px = crisp(X(v)); ctx.beginPath(); ctx.moveTo(px, box.y); ctx.lineTo(px, box.y + box.h); ctx.stroke(); });
        if (opts.logY && Math.log10(y1 / y0) <= 9) minorLogTicks(y0, y1).forEach((v) => { const py = crisp(Y(v)); ctx.beginPath(); ctx.moveTo(box.x, py); ctx.lineTo(box.x + box.w, py); ctx.stroke(); });
        ctx.restore();
      }
      // 로그 축에서 눈금을 건너뛰어 표시하면 격자는 모든 자릿수에 긋는다.
      const xg = opts.logX && !Array.isArray(opts.xTicks) ? niceTicks(x0, x1, true, 6, 0) : xt;
      const yg = opts.logY && !Array.isArray(opts.yTicks) ? niceTicks(y0, y1, true, 5, 0) : yt;
      ctx.strokeStyle = P.grid;
      xg.forEach((v) => { const px = X(v); if (px < box.x - 1 || px > box.x + box.w + 1) return; ctx.beginPath(); ctx.moveTo(crisp(px), box.y); ctx.lineTo(crisp(px), box.y + box.h); ctx.stroke(); });
      yg.forEach((v) => { const py = Y(v); if (py < box.y - 1 || py > box.y + box.h + 1) return; ctx.beginPath(); ctx.moveTo(box.x, crisp(py)); ctx.lineTo(box.x + box.w, crisp(py)); ctx.stroke(); });
    }
    ctx.fillStyle = P.dim; ctx.strokeStyle = P.axis;
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    xt.forEach((v) => { const px = X(v); if (px < box.x - 1 || px > box.x + box.w + 1) return; ctx.beginPath(); ctx.moveTo(crisp(px), box.y + box.h); ctx.lineTo(crisp(px), box.y + box.h + 4); ctx.stroke(); K.text(ctx, xFmt(v), px, box.y + box.h + 7); });
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    let yTickW = 0;
    yt.forEach((v) => { const py = Y(v); if (py < box.y - 1 || py > box.y + box.h + 1) return; ctx.beginPath(); ctx.moveTo(box.x - 4, crisp(py)); ctx.lineTo(box.x, crisp(py)); ctx.stroke(); yTickW = Math.max(yTickW, K.text(ctx, yFmt(v), box.x - 7, py)); });
    ctx.strokeStyle = P.axis;
    ctx.beginPath(); ctx.moveTo(crisp(box.x), box.y); ctx.lineTo(crisp(box.x), crisp(box.y + box.h)); ctx.lineTo(box.x + box.w, crisp(box.y + box.h)); ctx.stroke();
    // axis labels
    ctx.fillStyle = P.dim; ctx.font = sansF;
    if (opts.xLabel) { ctx.textAlign = "center"; ctx.textBaseline = "bottom"; K.text(ctx, opts.xLabel, box.x + box.w / 2, clear ? Math.min(box.y + box.h + 40, H - 3) : box.y + box.h + 40); }
    if (opts.yLabel) {
      // 눈금 숫자가 넓어 세로 이름이 들어갈 자리가 없으면 축 위쪽에 가로로 쓴다
      const yx = box.x - 7 - yTickW - 10, flat = clear && yx < 9 && box.y >= 13;
      if (flat) { ctx.textAlign = "left"; ctx.textBaseline = "bottom"; K.text(ctx, opts.yLabel, box.x + 2, box.y - 2, { size: 11 }); }
      else { ctx.save(); ctx.translate(Math.max(9, Math.min(box.x - 44, yx)), box.y + box.h / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = "center"; ctx.textBaseline = "middle"; K.text(ctx, opts.yLabel, 0, 0); ctx.restore(); }
    }
    // clip plot area
    ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y - 2, box.w + 2, box.h + 4); ctx.clip();
    const valid = (x, y) => isFinite(y) && isFinite(x) && !(opts.logY && y <= 0) && !(opts.logX && x <= 0);
    series.forEach((s, i) => {
      if (!s.data || !s.data.length) return;
      const col = colorOf(s, i);
      if (s.fill) {
        const base = Y(opts.logY ? y0 : K.clamp(0, y0, y1));
        ctx.beginPath();
        let first = null, last = null;
        s.data.forEach(([x, y]) => { if (!valid(x, y)) return; const px = X(x), py = Y(y); if (!first) { first = px; ctx.moveTo(px, py); } else ctx.lineTo(px, py); last = px; });
        if (first != null) {
          ctx.lineTo(last, base); ctx.lineTo(first, base); ctx.closePath();
          if (s.fill === true) { const g = ctx.createLinearGradient(0, box.y, 0, box.y + box.h); g.addColorStop(0, K.alpha(col, 0.26)); g.addColorStop(1, K.alpha(col, 0.03)); ctx.fillStyle = g; }
          else ctx.fillStyle = s.fill;
          ctx.fill();
        }
      }
      if (s.line !== false) {
        ctx.strokeStyle = col;
        ctx.lineWidth = s.width || 2; ctx.setLineDash(s.dash || []);
        ctx.lineJoin = "round"; ctx.lineCap = s.dash ? "butt" : "round";
        ctx.beginPath();
        let started = false;
        s.data.forEach(([x, y]) => { if (!valid(x, y)) { started = false; return; } const px = X(x), py = Y(y); started ? ctx.lineTo(px, py) : ctx.moveTo(px, py); started = true; });
        if (!s.dash && ctx.lineWidth >= 1.8) { const lw = ctx.lineWidth; ctx.save(); ctx.globalAlpha *= 0.11; ctx.lineCap = "butt"; ctx.lineWidth = lw + 5; ctx.stroke(); ctx.restore(); }
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (s.dots) {
        ctx.fillStyle = col;
        s.data.forEach(([x, y]) => { if (!valid(x, y)) return; ctx.beginPath(); ctx.arc(X(x), Y(y), s.dots, 0, Math.PI * 2); ctx.fill(); });
      }
    });
    ctx.font = K.font(11.5, 600);
    (opts.vlines || []).forEach((l) => { const px = X(l.x); ctx.strokeStyle = l.color || P.faint; ctx.setLineDash(l.dash || [4, 4]); ctx.lineWidth = l.width || 1.2; ctx.beginPath(); ctx.moveTo(px, box.y); ctx.lineTo(px, box.y + box.h); ctx.stroke(); ctx.setLineDash([]); if (l.label) { ctx.fillStyle = l.color || P.dim; const right = px > box.x + box.w * 0.82; ctx.textAlign = right ? "right" : "left"; ctx.textBaseline = "top"; K.text(ctx, l.label, px + (right ? -4 : 4), box.y + 4, { halo: true }); } });
    (opts.hlines || []).forEach((l) => { const py = Y(l.y); ctx.strokeStyle = l.color || P.faint; ctx.setLineDash(l.dash || [4, 4]); ctx.lineWidth = l.width || 1.2; ctx.beginPath(); ctx.moveTo(box.x, py); ctx.lineTo(box.x + box.w, py); ctx.stroke(); ctx.setLineDash([]); if (l.label) { ctx.fillStyle = l.color || P.dim; const left = l.align === "left"; ctx.textAlign = left ? "left" : "right"; const below = l.labelPos === "below" || py < box.y + 16; ctx.textBaseline = below ? "top" : "bottom"; K.text(ctx, l.label, left ? box.x + 4 : box.x + box.w - 4, below ? py + 3 : py - 3, { halo: true }); } });
    const ptLabels = [];
    (opts.points || []).forEach((p) => {
      const px = X(p.x), py = Y(p.y);
      if ((p.r || 4) >= 4) { ctx.fillStyle = K.alpha(p.color || P.accent, 0.18); ctx.beginPath(); ctx.arc(px, py, (p.r || 4) + 5, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = p.color || P.accent; ctx.beginPath(); ctx.arc(px, py, p.r || 4, 0, Math.PI * 2); ctx.fill();
      if (p.ring !== false) { ctx.lineWidth = 1.5; ctx.strokeStyle = P.bg; ctx.stroke(); }
      if (p.label) ptLabels.push([p, px, py]);
    });
    ctx.restore();
    bandLabels.forEach((l) => K.text(ctx, l.t, l.x, l.y, { font: K.font(11, 600), color: l.color, align: l.align, baseline: l.base, halo: true }));
    // 점 라벨은 그림 영역 자르기 밖에서 그린다(위 가장자리 근처 점의 라벨이 잘리지 않게), 캔버스 안으로 당긴다
    ptLabels.forEach(([p, px, py]) => {
      if (px < box.x - 1 || px > box.x + box.w + 1 || py < box.y - 1 || py > box.y + box.h + 1) return;
      ctx.font = K.font(11.5, 600);
      const right = px > box.x + box.w * 0.78, below = py - 5 - 15 < 2;
      ctx.fillStyle = p.labelColor || P.text; ctx.textAlign = right ? "right" : "left"; ctx.textBaseline = below ? "top" : "bottom";
      K.text(ctx, p.label, px + (right ? -7 : 7), below ? py + 5 : py - 5, { halo: true });
    });

    // legend
    // after: 곡선·선 다음, 범례·hover 상자 전에 덧그리기(덧그림이 hover 상자를 덮지 않게)
    if (opts.after) { ctx.save(); try { opts.after(ctx, { X, Y, invX, invY, box }); } finally { ctx.restore(); } }
    const lg = opts.legend;
    let legendRect = null;
    if (lg) {
      const items = [];
      series.forEach((s, i) => { if (s.label && s.legend !== false) items.push({ label: s.label, color: colorOf(s, i), dash: s.dash, width: s.width, type: s.legendType || (s.line === false ? (s.dots ? "dot" : "box") : "line") }); });
      ((lg && lg.items) || []).forEach((it) => items.push(it));
      const lpos = typeof lg === "string" ? lg : (lg.pos || "auto");
      const swatch = (it, ix, iy, sw) => {
        ctx.strokeStyle = it.color; ctx.fillStyle = it.color;
        if (it.type === "dot") { ctx.beginPath(); ctx.arc(ix + sw / 2, iy, 3.5, 0, Math.PI * 2); ctx.fill(); }
        else if (it.type === "box") { K.rrect(ctx, ix + 2, iy - 5, sw - 4, 10, 2); ctx.fillStyle = K.alpha(it.color, 0.35); ctx.fill(); ctx.lineWidth = 1; ctx.stroke(); }
        else { ctx.lineWidth = Math.min(3, it.width || 2); ctx.setLineDash(it.dash || []); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(ix, iy); ctx.lineTo(ix + sw, iy); ctx.stroke(); ctx.setLineDash([]); }
      };
      if (items.length && lpos === "above") {
        // 그림 영역 위 바깥에 한 줄(넘치면 여러 줄)로, 오른쪽 정렬. 호출자가 box 위에 줄당 ~18px을 비워 둔다.
        ctx.font = K.font(11.5, 500);
        const sw = 16, gap = 14, rh = 17;
        const ws = items.map((it) => sw + 5 + K.textWidth(ctx, it.label));
        const lines = [[]]; let lineW = 0;
        ws.forEach((w, k) => { if (lines[lines.length - 1].length && lineW + gap + w > box.w) { lines.push([]); lineW = 0; } lineW += (lines[lines.length - 1].length ? gap : 0) + w; lines[lines.length - 1].push(k); });
        ctx.textAlign = "left"; ctx.textBaseline = "middle";
        let minX = Infinity;
        lines.forEach((ln, r) => {
          const tw = ln.reduce((a, k, j) => a + ws[k] + (j ? gap : 0), 0);
          let ix = box.x + box.w - tw; minX = Math.min(minX, ix);
          const iy = box.y - 9 - (lines.length - 1 - r) * rh;
          ln.forEach((k) => { swatch(items[k], ix, iy, sw); ctx.fillStyle = P.text; K.text(ctx, items[k].label, ix + sw + 5, iy); ix += ws[k] + gap; });
        });
        legendRect = { x: minX, y: box.y - 9 - (lines.length - 1) * rh - rh / 2, w: box.x + box.w - minX, h: lines.length * rh };
      } else if (items.length) {
        ctx.font = K.font(11.5, 500);
        const cols = Math.max(1, (lg && lg.cols) || 1), rows = Math.ceil(items.length / cols), rh = 17, pad = 8, sw = 18;
        const colW = Math.max(...items.map((it) => K.textWidth(ctx, it.label))) + sw + 6;
        const lw = cols * colW + (cols - 1) * 12 + pad * 2, lh = rows * rh + pad + 2;
        const pos = lpos;
        const cand = { tr: [box.x + box.w - lw - 6, box.y + 6], tl: [box.x + 6, box.y + 6], br: [box.x + box.w - lw - 6, box.y + box.h - lh - 6], bl: [box.x + 6, box.y + box.h - lh - 6] };
        let at = cand[pos];
        if (!at) {
          // 자동: 데이터가 가장 적게 지나가는 모서리
          let best = Infinity;
          ["tr", "tl", "br", "bl"].forEach((k) => {
            const [cx, cy] = cand[k]; let n = 0;
            const inBox = (px, py) => px >= cx - 4 && px <= cx + lw + 4 && py >= cy - 4 && py <= cy + lh + 4;
            series.forEach((s) => {
              const d = s.data || [];
              d.forEach(([x, y], j) => { if (j % 2 && d.length > 200) return; if (!valid(x, y)) return; if (inBox(X(x), Y(y))) n++; });
              // 점이 적은 시리즈(직선·꺾은선)는 선분 위도 표본을 찍어 본다
              if (d.length > 1 && d.length < 60 && s.line !== false) for (let j = 1; j < d.length; j++) {
                const [x0, y0] = d[j - 1], [x1, y1] = d[j];
                if (!valid(x0, y0) || !valid(x1, y1)) continue;
                const ax = X(x0), ay = Y(y0), bx = X(x1), by = Y(y1), m = Math.min(24, Math.ceil(Math.hypot(bx - ax, by - ay) / 12));
                for (let t = 1; t < m; t++) if (inBox(ax + ((bx - ax) * t) / m, ay + ((by - ay) * t) / m)) n++;
              }
            });
            const hit = (px, py) => px >= cx - 4 && px <= cx + lw + 4 && py >= cy - 4 && py <= cy + lh + 4;
            const hitR = (x0, y0, x1, y1) => x1 >= cx - 4 && x0 <= cx + lw + 4 && y1 >= cy - 4 && y0 <= cy + lh + 4;
            const lf = { font: K.font(11.5, 600) };
            // 선 라벨은 글자 폭 전체로 겹침을 본다(선 위치만 보면 긴 라벨을 범례가 가린다)
            (opts.vlines || []).forEach((l) => {
              if (!l.label) return;
              const px = X(l.x), tw = K.textWidth(ctx, l.label, lf), right = px > box.x + box.w * 0.82;
              if (hitR(right ? px - 4 - tw : px + 4, box.y + 3, right ? px - 4 : px + 4 + tw, box.y + 19)) n += 40;
            });
            (opts.hlines || []).forEach((l) => {
              if (!l.label) return;
              const py = Y(l.y), tw = K.textWidth(ctx, l.label, lf), left = l.align === "left", below = l.labelPos === "below" || py < box.y + 16;
              const x0 = left ? box.x + 4 : box.x + box.w - 4 - tw;
              if (hitR(x0, below ? py + 2 : py - 17, x0 + tw, below ? py + 17 : py - 2)) n += 40;
            });
            (opts.bands || []).forEach((b) => {
              if (!b.label) return;
              const a = Math.max(box.x, Math.min(box.x + box.w, X(b.x0))), c = Math.max(box.x, Math.min(box.x + box.w, X(b.x1))), tw = K.textWidth(ctx, b.label, { font: K.font(11, 600) });
              const bot = b.labelPos === "bottom", ty = bot ? box.y + box.h - 18 : box.y + 3;
              if (hitR((a + c) / 2 - tw / 2, ty, (a + c) / 2 + tw / 2, ty + 15)) n += 40;
            });
            (opts.points || []).forEach((p) => { if (hit(X(p.x), Y(p.y))) n += 20; });
            if (n < best) { best = n; at = cand[k]; }
          });
        }
        const [lx0, ly0] = at;
        legendRect = { x: lx0, y: ly0, w: lw, h: lh };
        K.rrect(ctx, lx0, ly0, lw, lh, 7);
        ctx.fillStyle = K.alpha(P.bg, 0.9); ctx.fill();
        ctx.strokeStyle = P.border; ctx.lineWidth = 1; ctx.stroke();
        ctx.textAlign = "left"; ctx.textBaseline = "middle";
        items.forEach((it, k) => {
          const c = Math.floor(k / rows), r = k % rows;
          const ix = lx0 + pad + c * (colW + 12), iy = ly0 + pad / 2 + 1 + r * rh + rh / 2;
          swatch(it, ix, iy, sw);
          ctx.fillStyle = P.text; K.text(ctx, it.label, ix + sw + 6, iy);
        });
      }
    }

    ctx.restore();
    record(ctx, { X, Y, invX, invY, box, opts, series, colorOf, valid, lx, ly });
    return { X, Y, invX, invY, box, legend: legendRect };
  };

  /* ------------------------------------------------------------ rich text on legacy canvases */
  const SUP = { "-": "⁻", "−": "⁻", "+": "", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
  const EXP = /(^|[^\w.])([−-]?\d+(?:\.\d+)?)e([+-]?\d{1,3})(?!\w)/g;
  // 한두 글자 기호 뒤의 밑줄(V_DD, T_e, ΔV_s)과 숫자 뒤 지수만 서식으로 본다. sim_id 같은 이름은 그대로 둔다.
  const SYM = /(^|[^A-Za-z0-9_\\])[Δδ∆]?[A-Za-zΑ-Ωα-ωϕ]{1,2}_(\{|[A-Za-z0-9])|\d\^[{\-−+\d]/;
  /** "4.9e-9" → "4.9×10^{−9}" (캔버스 서식 문자열) */
  function pretty(s) {
    return String(s).replace(EXP, (m, a, x, e) => `${a}${x === "1" ? "" : x + "×"}10^{${String(Number(e)).replace("-", "−")}}`);
  }
  /** "4.9e-9" → "4.9×10⁻⁹" (HTML·텍스트) */
  function plainExp(s) {
    return String(s).replace(EXP, (m, a, x, e) => `${a}${x === "1" ? "" : x + "×"}10${String(Number(e)).replace(/./g, (c) => SUP[c])}`)
      .replace(/10\^([−-]?\d+(?:\.\d+)?)(?!\d)/g, (m, e) => "10" + e.replace(/./g, (c) => (c === "." ? "·" : SUP[c])));
  }
  K.pretty = pretty; K.plainExp = plainExp;

  function enrich(ctx) {
    if (ctx._simkit) return;
    ctx._simkit = true;
    const prep = (s) => { s = String(s); const p = s.indexOf("e") > 0 ? pretty(s) : s; return p !== s || SYM.test(s) ? p : null; };
    ctx.fillText = function (s, x, y, max) {
      const p = prep(s);
      if (p == null) return max == null ? rawFill.call(ctx, s, x, y) : rawFill.call(ctx, s, x, y, max);
      K.text(ctx, p, x, y);
    };
    ctx.measureText = function (s) {
      const p = prep(s), m = rawMeasure.call(ctx, s);
      if (p == null) return m;
      return { width: K.textWidth(ctx, p), actualBoundingBoxAscent: m.actualBoundingBoxAscent, actualBoundingBoxDescent: m.actualBoundingBoxDescent, actualBoundingBoxLeft: m.actualBoundingBoxLeft, actualBoundingBoxRight: m.actualBoundingBoxRight };
    };
  }

  /* ------------------------------------------------------------ hover readout (overlay canvas) */
  function record(ctx, spec) {
    const cv = ctx.canvas;
    spec.m = ctx.getTransform();
    if (!cv._skCharts) { cv._skCharts = []; attachHover(cv); }
    // 같은 자리에 다시 그린 그래프는 갈아 끼운다(애니메이션·판이 여러 개인 캔버스)
    const k = cv._skCharts.findIndex((c) => Math.abs(c.box.x - spec.box.x) < 2 && Math.abs(c.box.y - spec.box.y) < 2 && Math.abs(c.m.e - spec.m.e) < 2 && Math.abs(c.m.f - spec.m.f) < 2);
    if (k >= 0) cv._skCharts[k] = spec; else cv._skCharts.push(spec);
    if (cv._skHover) cv._skHover();
  }
  function attachHover(cv) {
    let over = null, ptr = null, raf = 0;
    const paint = () => {
      raf = 0;
      if (!ptr) { if (over) over.style.display = "none"; return; }
      if (!over) {
        over = document.createElement("canvas");
        over.className = "sk-hover"; over.setAttribute("aria-hidden", "true");
        cv.insertAdjacentElement("afterend", over);
      }
      const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
      over.style.cssText = `display:block;left:${cv.offsetLeft}px;top:${cv.offsetTop}px;width:${w}px;height:${h}px`;
      if (over.width !== Math.round(w * dpr) || over.height !== Math.round(h * dpr)) { over.width = Math.round(w * dpr); over.height = Math.round(h * dpr); }
      const o = over.getContext("2d");
      o.setTransform(dpr, 0, 0, dpr, 0, 0); o.clearRect(0, 0, w, h);
      const c = cv._skCharts.find((s) => { const q = local(s); return s.opts.hover !== false && q.x >= s.box.x && q.x <= s.box.x + s.box.w && q.y >= s.box.y && q.y <= s.box.y + s.box.h; });
      if (c) { const q = local(c), k = cv.width / Math.max(1, w); o.setTransform((c.m.a / k) * dpr, 0, 0, (c.m.d / k) * dpr, (c.m.e / k) * dpr, (c.m.f / k) * dpr); drawHover(o, c, q); }
    };
    const local = (s) => { const k = cv.width / Math.max(1, cv.clientWidth); return { x: (ptr.x * k - s.m.e) / s.m.a, y: (ptr.y * k - s.m.f) / s.m.d }; };
    const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };
    cv._skHover = () => { if (ptr) ask(); };
    cv.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); ptr = { x: e.clientX - r.left, y: e.clientY - r.top }; ask(); });
    const off = () => { ptr = null; ask(); };
    cv.addEventListener("pointerleave", off); cv.addEventListener("pointercancel", off);
  }
  function drawHover(ctx, c, q) {
    const { box, opts, series, valid, lx, ly } = c, P = K.palette(), xv = c.invX(q.x), named = series.some((s) => s.label), vals = [];
    series.forEach((s, i) => {
      const d = s.data;
      if (s.hover === false || !d || d.length < 2 || (named && !s.label)) return;
      let lo = 0, hi = d.length - 1; const asc = d[hi][0] >= d[0][0];
      if (xv < Math.min(d[0][0], d[hi][0]) || xv > Math.max(d[0][0], d[hi][0])) return;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if ((d[mid][0] <= xv) === asc) lo = mid; else hi = mid; }
      const [ax, ay] = d[lo], [bx, by] = d[hi];
      if (!valid(ax, ay) || !valid(bx, by)) return;
      const t = lx(bx) === lx(ax) ? 0 : (lx(xv) - lx(ax)) / (lx(bx) - lx(ax));
      vals.push({ label: s.label || "", color: c.colorOf(s, i), y: opts.logY ? Math.pow(10, ly(ay) + t * (ly(by) - ly(ay))) : ay + t * (by - ay) });
    });
    if (!vals.length) return;
    ctx.save();
    ctx.strokeStyle = P.dim; ctx.globalAlpha = 0.7; ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(q.x, box.y); ctx.lineTo(q.x, box.y + box.h); ctx.stroke();
    ctx.restore();
    vals.forEach((v) => { const py = c.Y(v.y); if (py < box.y - 2 || py > box.y + box.h + 2) return; ctx.beginPath(); ctx.arc(q.x, py, 4, 0, Math.PI * 2); ctx.fillStyle = v.color; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = P.bg; ctx.stroke(); });
    const shown = vals.slice(0, 7), head = K.num(xv, 3), row = (v) => (v.label ? v.label + "  " : "") + K.num(v.y, 3);
    const tw = Math.max(K.textWidth(ctx, head, { size: 11.5, weight: 700 }), ...shown.map((v) => K.textWidth(ctx, row(v), { size: 11.5, weight: 500 }) + 14)) + 16, th = 20 + shown.length * 16;
    let tx = q.x + 12; if (tx + tw > box.x + box.w + 14) tx = q.x - 12 - tw;
    tx = Math.max(2, tx);
    const ty = K.clamp(q.y - th / 2, box.y, Math.max(box.y, box.y + box.h - th));
    K.rrect(ctx, tx, ty, tw, th, 7); ctx.fillStyle = K.alpha(P.bg, 0.94); ctx.fill(); ctx.strokeStyle = P.border; ctx.lineWidth = 1; ctx.stroke();
    K.text(ctx, head, tx + 8, ty + 11, { size: 11.5, weight: 700, color: P.text, align: "left", baseline: "middle" });
    shown.forEach((v, k) => { const ry = ty + 27 + k * 16; ctx.fillStyle = v.color; ctx.beginPath(); ctx.arc(tx + 12, ry, 3.5, 0, Math.PI * 2); ctx.fill(); K.text(ctx, row(v), tx + 22, ry, { size: 11.5, weight: 500, color: P.text, align: "left", baseline: "middle" }); });
  }

  /* ------------------------------------------------------------ install into a legacy kit */
  // aspect·height·minHeight·maxHeight에 폭을 받는 함수를 쓸 수 있게 한다(좁은 화면에서 판을 쌓을 때). 모든 책에 적용한다.
  const canvas0 = NS.canvas;
  NS.canvas = function (el, draw, opts) {
    const cv = typeof el === "string" ? document.querySelector(el) || document.getElementById(el) : el;
    if (!V2 && cv && cv.getContext) enrich(cv.getContext("2d"));
    const src = opts || {}, keys = ["aspect", "height", "minHeight", "maxHeight"].filter((k) => typeof src[k] === "function");
    if (!keys.length) return canvas0.call(NS, el, draw, opts);
    const o = Object.create(Object.getPrototypeOf(src), Object.getOwnPropertyDescriptors(src));
    keys.forEach((k) => {
      const f = src[k];
      Object.defineProperty(o, k, { configurable: true, enumerable: true, get: () => f(Math.max(200, Math.floor(o.width || cv.parentElement.clientWidth || 600))) });
    });
    return canvas0.call(NS, el, draw, o);
  };
  if (!V2) NS.chart = K.chart;
  // 값 표시의 1e-7·T_e 표기 정리는 모든 책에 적용한다
  {
    const stat0 = NS.stat, range0 = NS.range;
    NS.stat = function (id, html) {
      stat0.call(NS, id, typeof html === "string" ? plainExp(html) : html);
      const el = document.getElementById(id);
      if (el && el.textContent.indexOf("_") > 0) subscripts(el);
    };
    NS.range = function (id, fmt, cb) { return range0.call(NS, id, fmt ? (v) => plainExp(fmt(v)) : fmt, cb); };
  }

  /* ------------------------------------------------------------ scene toolkit */
  /**
   * 보일 때만 도는 애니메이션. step(dt, t)에서 상태를 바꾸고 cv.redraw()가 뒤따른다.
   *   const cv = NS.canvas(...); const loop = SimKit.animate(cv, (dt, t) => { phase += dt; });
   * 동작 줄이기 설정이면 자동으로 돌지 않는다. 슬라이더를 움직이면 정지 화면이 갱신되도록 onInput에서 cv.redraw()를 부른다.
   */
  K.still = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  K.animate = function (cv, step) {
    const loop = NS.loop(cv.canvas, (dt, t) => { step(dt, t); cv.redraw(); });
    if (K.still) loop.stop();
    return loop;
  };
  /** 장면 바탕(옅은 음영 + 둥근 모서리). kind: 'light'(기본) | 'vacuum'(어두운 진공·암실) */
  K.stage = function (ctx, x, y, w, h, kind) {
    const P = K.palette(), dark = kind === "vacuum", g = ctx.createLinearGradient(0, y, 0, y + h);
    if (dark) { g.addColorStop(0, "#111a2e"); g.addColorStop(1, "#060a14"); }
    else { g.addColorStop(0, K.alpha(P.accent, K.isDark() ? 0.09 : 0.05)); g.addColorStop(1, K.alpha(P.text, K.isDark() ? 0.05 : 0.025)); }
    K.rrect(ctx, x, y, w, h, 10); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = dark ? "rgba(255,255,255,.08)" : P.border; ctx.lineWidth = 1; ctx.stroke();
  };
  // 재질: [라이트 위, 아래, 경계, 다크 위, 아래, 경계]
  const MAT = {
    si: ["#aab3c5", "#8791a6", "#69738a", "#5d6880", "#434d63", "#7d89a3"], poly: ["#e58a86", "#cf6561", "#a84541", "#b05a57", "#86403d", "#d98682"],
    oxide: ["#cfe5fa", "#a6cdf0", "#6ea6d6", "#345a80", "#264564", "#5f93c4"], nitride: ["#b9e3cf", "#8ccdb0", "#55a383", "#2f6a54", "#234f3f", "#5cab8b"],
    metal: ["#d5dae2", "#a9b2bf", "#7d8795", "#7c8798", "#596474", "#a5b0c0"], cu: ["#eeb083", "#cf8150", "#a65f33", "#b06f45", "#824c2c", "#dc9a6d"],
    al: ["#e4e9f0", "#bfc8d4", "#909cab", "#8e9aab", "#667182", "#b4bfce"], w: ["#8b93a1", "#666e7d", "#494f5c", "#6b7484", "#4a5160", "#929cad"],
    resist: ["#f3a9bd", "#dd7391", "#b54c6c", "#a84a66", "#7c344b", "#d9809a"], gan: ["#d9b8ee", "#ba8add", "#9160b8", "#7a4e9d", "#573673", "#ac80cf"],
    sic: ["#a9d6b0", "#7bb886", "#528f5e", "#3f7a4b", "#2d5937", "#6fb37c"], n: ["#a9c8f7", "#7ba7ea", "#4a7bc6", "#35598f", "#264169", "#6b97d8"],
    p: ["#f7b8b0", "#e98e84", "#c1625a", "#8f423b", "#69302b", "#d67f76"], glass: ["#dff0f3", "#bfdfe5", "#86b8c2", "#2f525b", "#223d44", "#5f929d"],
    mold: ["#5b6270", "#3d434f", "#2b303a", "#3a404c", "#262b35", "#5f6777"], water: ["#c4e6f7", "#8fcbeb", "#58a3cb", "#22567a", "#173d58", "#4c93bd"],
  };
  /** 재질색 [위, 아래, 경계]: SimKit.mat('oxide') */
  K.mat = (m) => { const c = MAT[m] || MAT.si; return K.isDark() ? c.slice(3) : c.slice(0, 3); };
  /** 재질 블록: SimKit.block(ctx, x, y, w, h, 'oxide', {r, label, alpha, edge}) */
  K.block = function (ctx, x, y, w, h, m, o = {}) {
    if (!(w > 0 && h > 0)) return;
    const [a, b, e] = K.mat(m), g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, a); g.addColorStop(1, b);
    ctx.save(); if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    K.rrect(ctx, x, y, w, h, o.r || 0); ctx.fillStyle = g; ctx.fill();
    if (o.edge !== false) { ctx.strokeStyle = e; ctx.lineWidth = 1; ctx.stroke(); }
    if (o.label && h > 13) K.text(ctx, o.label, x + w / 2, y + h / 2, { size: o.size || 11.5, weight: 650, align: "center", baseline: "middle", color: m === "mold" || m === "w" || K.isDark() ? "#f3f6fb" : "#1a2233" });
    ctx.restore();
  };
  /** 빛 번짐: SimKit.glow(ctx, x, y, r, color, alpha) */
  K.glow = function (ctx, x, y, r, color, a = 0.6) {
    if (!(r > 0)) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, K.alpha(color, a)); g.addColorStop(0.45, K.alpha(color, a * 0.3)); g.addColorStop(1, K.alpha(color, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  };
  /** 입체 구(원자·이온·입자): SimKit.ball(ctx, x, y, r, color, {glow, label}) */
  K.ball = function (ctx, x, y, r, color, o = {}) {
    if (!(r > 0)) return;
    if (o.glow) K.glow(ctx, x, y, r * 3.2, color, o.glow === true ? 0.45 : o.glow);
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, K.mix(color, "#ffffff", 0.65)); g.addColorStop(0.55, K.mix(color, "#ffffff", 0.08)); g.addColorStop(1, K.mix(color, "#000000", 0.28));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    if (o.label) K.text(ctx, o.label, x, y + 0.5, { size: o.size || Math.max(8, r * 1.25), weight: 700, color: "#fff", align: "center", baseline: "middle" });
  };
  /** 광선·빔: 넓은 번짐 + 밝은 심. SimKit.beam(ctx, x0, y0, x1, y1, color, {width, alpha}) */
  K.beam = function (ctx, x0, y0, x1, y1, color, o = {}) {
    const w = o.width || 2, a = o.alpha == null ? 1 : o.alpha;
    ctx.save(); ctx.lineCap = "round";
    [[w * 5, 0.1], [w * 2.6, 0.2], [w, 0.95]].forEach(([lw, al]) => { ctx.strokeStyle = K.alpha(color, al * a); ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); });
    ctx.restore();
  };
  // 색 지도: 지각적으로 고른 순차 지도와 0을 가운데 둔 발산 지도
  const CMAP = {
    viridis: ["#440154", "#414487", "#2a788e", "#22a884", "#7ad151", "#fde725"], inferno: ["#05040f", "#420a68", "#932667", "#dd513a", "#fca50a", "#fcffa4"],
    ice: ["#f2f8fd", "#b9d9ef", "#6fadd8", "#3179b6", "#134b86", "#08264f"], diverge: ["#2166ac", "#78b0d6", "#dfeaf1", "#f7e2d6", "#e58368", "#b2182b"],
  };
  /** 0~1 → 색: SimKit.cmap('viridis', t) → [r,g,b] */
  K.cmap = function (name, t) {
    const c = CMAP[name] || CMAP.viridis, u = K.clamp(isFinite(t) ? t : 0, 0, 1) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(u)), f = u - i;
    const h = (s, k) => parseInt(s.slice(1 + 2 * k, 3 + 2 * k), 16);
    return [0, 1, 2].map((k) => Math.round(h(c[i], k) + (h(c[i + 1], k) - h(c[i], k)) * f));
  };
  /** 2차원 분포: fn(u, v)는 0~1 좌표에서 0~1 값(범위 밖 null이면 투명). SimKit.heat(ctx, {x,y,w,h}, fn, {map, nx, ny}) */
  K.heat = function (ctx, box, fn, o = {}) {
    const nx = o.nx || 120, ny = o.ny || Math.max(2, Math.round((nx * box.h) / box.w)), off = document.createElement("canvas");
    off.width = nx; off.height = ny;
    const c = off.getContext("2d"), im = c.createImageData(nx, ny);
    const lut = Array.from({ length: 256 }, (_, i) => K.cmap(o.map || "viridis", i / 255));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const v = fn((i + 0.5) / nx, (j + 0.5) / ny), p = 4 * (j * nx + i);
      if (v == null || !isFinite(v)) continue;
      const q = lut[Math.round(K.clamp(v, 0, 1) * 255)];
      im.data[p] = q[0]; im.data[p + 1] = q[1]; im.data[p + 2] = q[2]; im.data[p + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    ctx.save(); ctx.imageSmoothingEnabled = o.smooth !== false; ctx.imageSmoothingQuality = "high"; ctx.drawImage(off, box.x, box.y, box.w, box.h); ctx.restore();
  };
  /** 색 막대: SimKit.colorbar(ctx, x, y, w, h, 'viridis', ['0', '1.2'], '세기') — 세로, 위가 큰 값 */
  K.colorbar = function (ctx, x, y, w, h, map, ends, title) {
    const g = ctx.createLinearGradient(0, y + h, 0, y), P = K.palette();
    for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgb(${K.cmap(map, i / 10)})`);
    K.rrect(ctx, x, y, w, h, 3); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = P.border; ctx.lineWidth = 1; ctx.stroke();
    const o = { size: 10.5, color: P.dim, align: "left" };
    if (ends) { K.text(ctx, pretty(ends[0]), x + w + 5, y + h, Object.assign({ baseline: "bottom" }, o)); K.text(ctx, pretty(ends[1]), x + w + 5, y, Object.assign({ baseline: "top" }, o)); }
    if (title) K.text(ctx, title, x + w / 2, y - 5, { size: 10.5, color: P.dim, align: "center", baseline: "bottom" });
  };
  /** 위에서 본 웨이퍼(노치·다이 격자): SimKit.wafer(ctx, cx, cy, r, {die:[w,h], fill:(u,v)=>색|null}) — u,v는 -1~1 */
  K.wafer = function (ctx, cx, cy, r, o = {}) {
    const [a, b, e] = K.mat("si"), g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, a); g.addColorStop(0.5, K.mix(a, "#ffffff", 0.25)); g.addColorStop(1, b);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI / 2 + 0.035, Math.PI / 2 - 0.035 + Math.PI * 2); ctx.lineTo(cx, cy + r * 0.955); ctx.closePath();
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = e; ctx.lineWidth = 1.2; ctx.stroke(); ctx.clip();
    if (o.die) {
      const [dw, dh] = o.die, gap = Math.min(dw, dh) > 7 ? 1 : 0.5;
      for (let j = -Math.ceil(r / dh); j <= r / dh; j++) for (let i = -Math.ceil(r / dw); i <= r / dw; i++) {
        const x = cx + (i - 0.5) * dw, y = cy + (j - 0.5) * dh;
        if ([[0, 0], [dw, 0], [0, dh], [dw, dh]].some(([p, q]) => Math.hypot(x + p - cx, y + q - cy) > r * 0.97)) continue;
        const c = o.fill && o.fill((x + dw / 2 - cx) / r, (y + dh / 2 - cy) / r, i, j);
        ctx.fillStyle = c || "rgba(255,255,255,.22)"; ctx.fillRect(x + gap / 2, y + gap / 2, dw - gap, dh - gap);
      }
    }
    ctx.restore();
  };
  /** 플라스마 구름(타원): SimKit.plasma(ctx, x, y, w, h, color, 밀도 0~1, t) — 천천히 일렁인다 */
  K.plasma = function (ctx, x, y, w, h, color, level = 0.6, t = 0) {
    ctx.save();
    for (let k = 0; k < 5; k++) {
      const px = x + w * (0.18 + 0.16 * k + 0.02 * Math.sin(t * 0.7 + k * 1.9)), py = y + h * (0.5 + 0.06 * Math.cos(t * 0.9 + k * 2.3));
      ctx.save(); ctx.translate(px, py); ctx.scale(1, h / (w * 0.44)); K.glow(ctx, 0, 0, w * 0.22, color, 0.14 + 0.42 * K.clamp(level, 0, 1)); ctx.restore();
    }
    ctx.restore();
  };
  /** 장면 이름표(왼쪽 위 작은 제목): SimKit.caption(ctx, '웨이퍼 단면', x, y) */
  K.caption = function (ctx, s, x, y, o = {}) { K.text(ctx, s, x, y, Object.assign({ size: 11.5, weight: 650, color: K.color("text-dim"), align: "left", baseline: "top" }, o)); };

  /* ------------------------------------------------------------ simulator card */
  // 해설 "… 해볼 것: ① … ② …"을 도입 문장과 단계 목록으로 나눈다. 수식·용어 요소는 그대로 옮긴다.
  function splitNote(note) {
    if (note.querySelector(".sk-steps, ol, ul, p, div")) return;
    const start = [...note.childNodes].findIndex((n) => /해볼 것\s*[:：]/.test(n.textContent));
    if (start < 0 || (note.textContent.match(/[①②③④⑤⑥⑦⑧⑨]/g) || []).length < 2) return;
    const intro = document.createElement("div"), list = document.createElement("ol");
    intro.className = "sk-intro"; list.className = "sk-steps";
    let into = intro, seen = false;
    [...note.childNodes].forEach((n, i) => {
      if (n.nodeType !== 3) {
        const m = !seen && i === start && /^\s*해볼 것\s*[:：]\s*$/.test(n.textContent);
        if (m) { seen = true; return; }
        into.appendChild(n); return;
      }
      let s = n.data;
      if (!seen) {
        const k = s.search(/해볼 것\s*[:：]/);
        if (k < 0) { into.append(s); return; }
        into.append(s.slice(0, k)); s = s.slice(k).replace(/^해볼 것\s*[:：]\s*/, ""); seen = true;
      }
      // "③에서"처럼 앞 단계를 가리키는 번호는 나누지 않는다: 문장 처음이나 마침표·괄호 뒤의 번호만 단계로 본다
      let rest = s;
      while (rest) {
        const m = rest.match(/(^|[.?!)。]\s*|^\s+)([①②③④⑤⑥⑦⑧⑨])\s+/), expect = "①②③④⑤⑥⑦⑧⑨"[list.children.length];
        if (!m || m[2] !== expect) { into.append(rest); break; }
        const at = m.index + m[1].length;
        if (at) into.append(rest.slice(0, at));
        into = document.createElement("li"); list.appendChild(into);
        rest = rest.slice(m.index + m[0].length);
      }
    });
    if (!list.children.length) { note.replaceChildren(...intro.childNodes); return; }
    // 마지막 단계 끝의 "(모델: …)" 괄호는 단계가 아니라 모델 설명이므로 아래로 뺀다
    const last = list.lastElementChild, tail = last.lastChild;
    const parts = [];
    if (intro.textContent.trim()) parts.push(intro);
    parts.push(list);
    if (tail && tail.nodeType === 3) {
      const m = tail.data.match(/^([\s\S]*[.?!]\s*)(\([^()]*(?:\([^()]*\)[^()]*)*\)\.?\s*)$/);
      if (m && m[2].length > 24) { tail.data = m[1]; const d = document.createElement("div"); d.className = "sk-model"; d.textContent = m[2].trim().replace(/^\(([\s\S]*)\)\.?$/, "$1"); parts.push(d); }
    }
    note.replaceChildren(...parts);
    note.classList.add("sk-note");
  }
  // 이름표에 남은 T_e·V_DD 표기를 아래첨자로 바꾼다(수식 \( \)과 렌더링된 KaTeX는 건너뛴다).
  function subscripts(el) {
    if (/\\\(|\$/.test(el.textContent)) return;
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
    while (walk.nextNode()) if (SYM.test(walk.currentNode.data) && !walk.currentNode.parentElement.closest("output, .katex, code, sub")) nodes.push(walk.currentNode);
    nodes.forEach((n) => {
      const f = document.createDocumentFragment();
      K.parseRich(n.data).forEach((r) => { if (!r.k) f.append(r.t); else { const s = document.createElement(r.k === 1 ? "sub" : "sup"); s.textContent = r.t; f.append(s); } });
      n.replaceWith(f);
    });
  }
  function polish() {
    document.querySelectorAll(".sim").forEach((sim) => {
      sim.querySelectorAll(":scope > .sim-note").forEach((note) => {
        const walk = document.createTreeWalker(note, NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) { const n = walk.currentNode, t = plainExp(n.data); if (t !== n.data && !n.data.includes("\\(") && !n.parentElement.closest(".katex, code")) n.data = t; }
        splitNote(note);
      });
      // 체크박스 이름표는 flex라서 k<sub>s</sub>가 벌어진다: 글자 부분을 한 덩어리로 묶는다
      if (!V2) sim.querySelectorAll("label").forEach((l) => {
        const box = l.querySelector(":scope > input[type=checkbox], :scope > input[type=radio]");
        if (!box || !l.querySelector(":scope > sub, :scope > sup, :scope > i, :scope > b") ) return;
        const s = document.createElement("span");
        [...l.childNodes].forEach((n) => { if (n !== box) s.append(n); });
        l.append(s);
      });
      sim.querySelectorAll(".sim-head h3, .stat .k, .ctrl > span, .seg button").forEach(subscripts);
      // 조작부 이름도 flex(양쪽 정렬)라서 E<sub>ads</sub>가 벌어진다: 값(output)을 뺀 이름을 한 덩어리로 묶는다
      sim.querySelectorAll(".ctrl > span").forEach((l) => {
        const name = [...l.childNodes].filter((n) => n.nodeName !== "OUTPUT" && n.textContent.trim());
        if (name.length < 2) return;
        const s = document.createElement("span");
        name[0].before(s); s.append(...name);
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", polish, { once: true }); else polish();
})();
