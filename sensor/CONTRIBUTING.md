# SensorBook 챕터 작성 가이드

## 기여물의 라이선스

기여하는 코드는 MIT, 교재 콘텐츠는 CC BY 4.0으로 제공하는 데 동의해야 합니다. HTML 안에 코드와 콘텐츠가 함께 있어도 각 부분에 해당하는 라이선스를 적용합니다. 적용 범위는 [라이선스 안내](LICENSE.md)를 참고하세요. 제3자 자료를 추가할 때는 재사용·배포가 허용되는지 확인하고 출처와 해당 라이선스를 명시하세요.

빌드 과정 없는 정적 사이트다. `index.html` + `chapters/<slug>.html` + 공통 `css/style.css`, `js/common.js`.
로컬 실행: `python3 -m http.server 8000` → http://localhost:8000 (file://로 열어도 동작하게 classic script만 사용한다. ES module 금지.)

## 원칙
- **한국어**, 대상은 공대 학부생(전자/물리/광학 기초가 있다고 가정). 영어 원어는 `<span class="en">(Quantum Efficiency)</span>`처럼 병기.
- 개념 → 직관 그림(SVG) → 수식(KaTeX) → 시뮬레이터 → 실제 수치 예 → 요약/퀴즈 순서.
- 수치는 실제 센서에서 합리적인 범위를 쓴다(예: 픽셀 0.6~5 µm, 풀웰 3k~50k e⁻, 읽기 노이즈 0.5~3 e⁻).
- 외부 라이브러리는 아래 head 템플릿에 있는 것만(KaTeX, three.js r147). 이미지 파일 대신 인라인 SVG/canvas로 그린다.
- 색은 하드코딩하지 말고 CSS 변수(`var(--accent)` 등)나 `SB.palette()`를 쓴다. 라이트/다크 둘 다 읽혀야 한다. 단, 물리적 색(파장색, R/G/B 필터색)은 고정색 가능.
- 모바일(폭 360px)에서 가로 스크롤이 생기면 안 된다. SVG는 `viewBox`만 주고 width/height 속성 생략. viewBox 폭은 900 이하로. 폭 560 이상인 그림은 좁은 화면에서 키트가 가로로 밀어 보게 하므로 글자 크기를 12px 이상으로.
- 시뮬레이터는 장식이 아니라 **계산하는 모델**이어야 한다. 쓰는 식은 본문에 적고, 입력을 끝까지 움직였을 때 물리적으로 말이 되는지(음수, 0으로 나누기, NaN, QE > 1) 확인한다. 곡선이 두 개 이상인 그래프에는 범례(`legend`)나 곡선 끝 라벨을 붙이고, 값을 읽어야 하는 그래프에는 hover 값 상자(`hover`)를 켠다.
- 화면을 아껴 쓴다. 긴 여백, 큰 장식 영역을 만들지 않는다. 한 화면에 쓸모 있는 내용이 많이 보이게 한다.

## 색 코드
책 전체에서 같은 물리량·구성 요소는 같은 색으로 그린다. CSS 변수 `--photon` 등, SVG 면 `.k-photon`(옅은 면 + 테두리), 진한 면 `.kf-photon`, 선 `.ks-photon`, 글자 `.kt-photon`, 캔버스 `SB.palette().photon`, 범례 `<span class="m-key photon">광자</span>`.

| 키 | 뜻 |
|---|---|
| photon | 빛·광자·입사광 |
| electron | 광전자·신호 전하(캔버스 `SB.palette().e`) |
| hole | 정공(캔버스 `SB.palette().h`) |
| volt | 전압·아날로그 신호·픽셀 회로 |
| digital | 디지털 코드·ADC 출력·데이터 링크 |
| noise | 노이즈·오차 |
| heat | 열·암전류·온도 |
| optic | 광학 부품: 렌즈·마이크로렌즈·필터·광선 |
| signal | 좋은 신호·통과 기준(SNR 목표 등) |

컬러 채널의 R·G·B는 `--red`·`--green`·`--blue`(`SB.palette().red` 등), 파장의 실제 색은 `SB.wl2rgb(nm)`를 쓴다. 밴드 다이어그램은 키트의 밴드 클래스(`.s-ec .s-ev .s-ef`)와 전자·정공 기호 `#sb-e`·`#sb-h`를 쓴다.
물리 재질(단면도): `.m-si`(실리콘), `.m-n`·`.m-p`·`.m-np`·`.m-pp`(도핑 영역), `.m-epi`, `.m-ox`(SiO₂), `.m-nit`(SiN), `.m-poly`(폴리 게이트), `.m-w`(텅스텐 플러그), `.m-cu`(구리 배선), `.m-al`, `.m-pr`(감광막), `.m-glass`, `.m-mold`, `.m-sol`, `.m-pcb`, `.m-metal`. 원기둥 음영은 `.mc-*`. 캔버스 재질 사각형은 `SB.matRect(ctx,x,y,w,h,'si')`.

## head 템플릿
```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>픽셀 구조 · SensorBook</title>
<meta name="description" content="한 문장 설명">
<link rel="stylesheet" href="../css/style.css">
<script src="../js/common.js"></script>
<!-- 3D가 필요한 페이지만 -->
<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js"></script>
</head>
<body data-chapter="pixel">
<main class="chapter">
  <header class="chapter-hero">
    <div class="eyebrow">Chapter 03</div>
    <h1>픽셀 구조</h1>
    <p class="lead">...</p>
    <ul class="objectives"><li>...</li></ul>
  </header>

  <section id="intro"><h2>제목</h2> ... </section>   <!-- h2 번호와 우측 목차는 자동 생성 -->
  ...
  <section class="keypoints" id="summary"><h2>핵심 정리</h2><ol><li>...</li></ol></section>
  <section class="quiz-sec" id="quiz"><h2>확인 퀴즈</h2><div class="quiz"> ... </div></section>
</main>
<script> /* 페이지 스크립트: 여기서 SB 사용 */ </script>
</body>
</html>
```
상단바, 챕터 서랍, 목차, 이전/다음, 푸터, 테마 토글, 퀴즈 동작, KaTeX 렌더는 `common.js`가 자동 처리한다.
소스에는 `<title>`과 `<meta name="description">`(한 줄)만 쓴다. canonical, `theme-color`, Open Graph, Twitter 카드, JSON-LD는 루트의 `tools/build.mjs`가 `js/common.js`의 `CHAPTERS`와 `book.json`의 `meta`로 배포물에 생성하고, 수식도 빌드가 KaTeX로 미리 렌더링한다. 소스에 이 태그들이나 KaTeX 태그를 넣으면 `npm test`가 실패한다. 빌드는 정적 HTML의 수식만 렌더링하므로 스크립트가 `\(`·`\[`·`$$`가 든 문자열을 DOM에 넣지 않는다. 소스 파일을 바로 열면 `common.js`가 CDN에서 KaTeX를 불러와 미리보기를 렌더링한다. 사이트맵은 루트에서 `npm run sitemap`으로 갱신한다.

## 컴포넌트
```html
<figure class="diagram"><svg viewBox="0 0 800 300">...</svg><figcaption><b>그림 3-1.</b> 설명</figcaption></figure>
```
SVG 안 유틸 클래스: 글자 `.t .t-dim .t-mono .t-acc .t-acc2 .t-ok .t-warn .t-bad .t-faint .t-b .t-xs .t-sm .t-lg .t-c .t-e .t-halo`, 선 `.s-line .s-axis .s-acc .s-acc2 .s-ok .s-warn .s-bad .s-faint .dash`, 화살표 `.arr .arr-t .arr-a .arr-a2 .arr-ok .arr-warn .arr-bad .arr-blue .arr-red`(marker 내장), 지시선 `.lead .lead-a`, 치수선 `.dimline`, 면 `.f-surface .f-elev .f-acc .f-acc-soft .f-acc2-soft .f-ok-soft .f-warn-soft .f-bad-soft`, 블록 `.card .chip .chip-a .chip-a2`, 색 코드 `.k-* .kf-* .ks-* .kt-*`, 재질 `.m-* .mc-*`, 무늬 `.p-hatch .p-dots .p-grid`. 문서 전체에서 쓸 수 있는 화살촉 `url(#sb-ah)`·`#sb-ah-a`·`#sb-ah-e`·`#sb-ah-h` 등과 전자·정공 기호 `#sb-e`·`#sb-h`가 이미 있으므로 직접 marker를 만들 필요가 적다. 정확한 목록은 `js/common.js`의 `injectSvgDefs`와 `css/style.css`를 읽는다.
SVG `<marker>`/`<linearGradient>` id를 새로 만들 때는 페이지 안에서 겹치지 않게 그림마다 접두사를 붙인다. `<use>`로 복제하는 도형의 클래스는 `:not(html *)` 규칙이 있는 키트 클래스만 쓴다(문서 CSS가 복제본 안까지 닿지 않는다). 모든 `figure.diagram`에는 크게 보기 단추가 자동으로 붙는다.

```html
<div class="sim" id="sim-qe">
  <div class="sim-head"><span class="sim-tag">SIMULATOR</span><h3>제목</h3></div>   <!-- 3D는 <span class="sim-tag three">3D</span> -->
  <div class="sim-body side">                                    <!-- side: 넓은 화면에서 컨트롤을 오른쪽에 -->
    <div class="sim-view"><canvas id="cv-qe"></canvas></div>     <!-- 3D는 <div class="sim-view three" id="v3d"></div> -->
    <div class="sim-controls">
      <label class="ctrl"><span>파장 <output id="wl-out"></output></span><input type="range" id="wl" min="350" max="1100" value="550"></label>
      <div class="ctrl"><span>모드</span><div class="seg" id="mode"><button data-value="fsi" class="on">FSI</button><button data-value="bsi">BSI</button></div></div>
      <label class="check"><input type="checkbox" id="showx"> 옵션</label>
      <button class="btn primary" id="run">실행</button>
    </div>
  </div>
  <div class="sim-readout">
    <div class="stat"><span class="k">흡수 깊이</span><span class="v" id="o-depth">—</span></div>
  </div>
  <div class="sim-note">해볼 것: ...</div>
</div>
```
콜아웃: `<div class="callout">`, `.tip`, `.warn`, `.deep`(심화). 수식: `<div class="formula">$$...$$<div class="where">여기서 ...</div></div>`, 인라인 `\( ... \)`.
표: `<div class="table-wrap"><table>...</table></div>`. 퀴즈:
```html
<div class="quiz-q"><p>질문?</p><div class="opts">
  <button class="opt">보기</button><button class="opt" data-correct>정답</button>
</div><div class="quiz-exp">해설</div></div>
```

## JS 헬퍼 (`js/common.js`, DeviceBook v2 키트를 LEDBook에서 이식)
- `SB.canvas(el, (ctx,w,h)=>{}, {aspect:0.5, height, minHeight, maxHeight, hover})` → `{ctx,w,h,redraw()}` HiDPI, 리사이즈/테마 시 자동 redraw(배경 `--canvas-bg`로 칠해 줌). `height`에 함수 `(w)=>px`도 가능.
- `SB.chart(ctx, box|null, {x:[a,b], y:[a,b], logX, logY, xLabel, yLabel, series:[{data:[[x,y]],color,width,dash,fill,label}], vlines, hlines, points, bands, hbands, legend, hover, xFmt, yFmt, after})` → `{X,Y,invX,invY,box}`. 축 이름·범례·값 글자는 `SB.text` 서식(첨자 `_{}`, 지수 `^{}`)을 따른다.
- `SB.text(ctx, str, x, y, {size, weight, color, align, baseline, halo, font})`, `SB.textWidth`, `SB.wrapText`, `SB.badge`, `SB.endLabels`, `SB.arrow(ctx,x0,y0,x1,y1,{color,width,head,dash,both})`, `SB.rrect`, `SB.matRect(ctx,x,y,w,h,'si')`.
- `SB.loop(el, (dt,t)=>{})` 화면에 보일 때만 도는 rAF 루프 `{start,stop,toggle,running}`. `SB.approach(x, target, dt, tau)`, `SB.ease`.
- `SB.range(id, fmt, onInput)` → getter `get()`, `get.set(v)`. `SB.seg(id, onChange)` → getter. `SB.stat(id, html)`. `SB.pointer`, `SB.drag`, `SB.tip`(캔버스 툴팁).
- `SB.palette()` 테마 색(`bg text dim faint grid axis border surface accent accent2 ok warn bad red green blue series[]` + 색 코드 `photon volt digital noise heat optic signal` + 밴드 `e h ec ev ef`), `SB.color('accent')`, `SB.alpha(c,a)`, `SB.mix(a,b,t)`, `SB.onTheme(cb)`, `SB.isDark()`.
- `SB.randn()`, `SB.poisson(λ)`, `SB.rng(seed)`, `SB.fmt(x, digits)`, `SB.si(x,'W')`, `SB.num(x)`, `SB.clamp/lerp/map`, `SB.erf/erfc`, `SB.debounce`, `SB.C = {h,c,q,k,eps0,hbar,me}`, `SB.kB`(eV/K).
- `SB.three(el, {camera:[x,y,z], target:[x,y,z], fov, autoRotate, minDistance, maxDistance})` → `T = {THREE, scene, camera, renderer, controls, onFrame(cb), label(html, Vector3|[x,y,z]), material(color, opts)}`. 조명/리사이즈/화면밖 정지 포함. 라벨의 `L.obj = mesh`로 두면 로컬 좌표를 따라감.
- `SB.wl2rgb(nm, alpha)`, `SB.wl2rgbArr(nm)`: 파장의 화면 색.

정확한 시그니처는 `js/common.js`를 직접 읽어 확인한다.

`SB.chart`의 `legend`와 `hover`는 켜야 나타난다. hover를 쓰려면 캔버스를 `SB.canvas(el, draw, {hover: true})`로 만들고 차트에 `hover: true`(또는 `{xFmt, yFmt, xLabel}`)를 준다. 그리기 함수가 난수를 쓰면 포인터를 움직일 때마다 그림이 바뀌므로, 난수 결과는 미리 계산해 두고 그리기에서는 읽기만 한다.

## 검사
- 장 하나: `node tools/check.cjs 2>&1 | grep "sensor/chapters/<장>"`(메타데이터·링크·스크립트 문법·id 중복·장별 최소 개수), `node sensor/scripts/verify-factcheck.cjs`(본문이 인용하는 계산 회귀).
- 그림(로컬 전용, Playwright): `node sensor/tools/figure-audit.cjs <장>` — 너무 작은 글자, 겹친 글자, 그림 밖으로 잘린 글자, 검게 칠해진 도형.
- 브라우저(로컬 전용, Playwright): `node tools/browser-check.cjs sensor/chapters/<장>.html`, 모바일만 `--mobile`. 콘솔 오류 0, 모바일 가로 넘침 0, 슬라이더 끝값에서 NaN 0이어야 한다.
- 전체: 저장소 루트에서 `npm test`와 `npm run build`(KaTeX 렌더링 — `\text{}` 안에 `·`, `°`, `µ`를 넣으면 빌드가 실패한다).
