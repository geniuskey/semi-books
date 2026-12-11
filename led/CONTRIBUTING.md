# LEDBook 챕터 작성 가이드

LEDBook은 SemiBooks 서가(`semi.euiyun.com`)의 한 권이다. 배포 주소는 `https://semi.euiyun.com/led/`.
이 책은 **빛을 내는 반도체 소자, 발광 다이오드(LED)** 를 다룬다. 질문은 하나다. **"전기 1 W가 빛 몇 W가 되고, 나머지는 어디로 가는가?"** p-n 접합의 캐리어 주입, 양자 우물 안의 재결합, 결정 결함과 에피 성장, 효율 저하(드룹), 칩 밖으로 빛을 꺼내는 광 추출, 백색을 만드는 형광체, 열을 빼는 패키지, 정전류 드라이버, 수명까지, 빛이 만들어지고 손실되는 **효율 사슬** 위에서 계산한다.

중심 줄기는 효율 사슬이다. 모든 장은 이 곱의 어느 항을 다루는지 밝힌다.
$$\eta_{WPE} = \underbrace{\eta_{inj} \cdot \eta_{rad}}_{\eta_{IQE}} \cdot \eta_{ext} \cdot \underbrace{\frac{h\nu}{qV}}_{\eta_V}, \qquad \eta_{EQE} = \eta_{IQE}\,\eta_{ext}$$
1. **전기 → 캐리어**: 주입 효율과 전압 효율(3장 접합, 6장 전자 차단층, 10장 전류 퍼짐·직렬 저항, 13장 드라이버).
2. **캐리어 → 광자**: 복사 효율(4장 ABC, 5·6장 재료·양자 우물, 7장 결함, 8장 드룹, 15장 측벽).
3. **광자 → 밖으로**: 추출 효율(9장 탈출 원뿔·텍스처, 10장 칩 구조, 12장 봉지재·렌즈).
4. **광자 → 사람 눈·응용**: 측광과 색(2장 V(λ)·루멘, 11장 형광체·색온도·연색성, 17장 응용).
5. **열과 시간**: 손실은 열이 되고, 열은 효율과 수명을 다시 깎는다(8장 열 드룹, 12장 열저항, 14장 수명).

모든 장에서 "이 손잡이(전류, 접합 온도, In 조성, 우물 두께, 결함 밀도, 굴절률, 텍스처, 칩 크기, 형광체 양, 열저항, PWM 듀티)를 돌리면 효율·광속·색·수명이 어떻게 바뀌는가"를 시뮬레이터로 보여 준다.

빌드 과정 없는 정적 사이트다. `led/index.html` + `led/chapters/<slug>.html` + 공통 `led/css/style.css`, `led/js/common.js`.
로컬 실행: 저장소 루트에서 `python3 -m http.server 8000` → http://localhost:8000/led/ (file://로 열어도 동작하게 classic script만 쓴다. ES module 금지.)

공통 키트는 DeviceBook(`../device`)의 v2 그림·시뮬레이터 키트를 GPUBook을 거쳐 이식했다. 전역 객체 이름만 `PB`/`GP` → `LD`, 클래스 접두사만 `pb-`/`gp-` → `ld-`로 바뀌었다. 장 구성·밀도·시뮬레이터 수준의 본보기는 GPUBook 장(`../gpu/chapters/die.html`, `power.html`, `thermal.html`, `hbm.html`)과 PowerBook 장(`../power/chapters/*.html`)이다. 다른 책의 장을 읽을 때 `GP.`·`PB.`·`PW.`는 이 책에서 `LD.`로 읽는다. **`js/common.js`와 `css/style.css`는 수정하지 않는다**(여러 장이 동시에 쓰인다). 장 전용 스타일은 그 장의 `<style>`에, 장 전용 함수는 그 장의 `<script>`에 둔다. 키트에 꼭 필요한 기능이 있으면 장 안에 두고 보고서에 적는다.

## 원칙
- **한국어**, 대상은 공대 학부생과 신입 반도체·광소자·조명 엔지니어(반도체 물리 기초, 미적분, 기초 광학을 안다고 가정). 영어 원어는 `<span class="en">(internal quantum efficiency)</span>`처럼 병기. 표기: 발광 다이오드(LED), 내부 양자 효율(IQE), 외부 양자 효율(EQE), 광 추출 효율(LEE), 전력 변환 효율(WPE, 벽 플러그 효율), 복사 재결합, 쇼클리–리드–홀(SRH) 재결합, 오제 재결합, 효율 저하(드룹), 열 드룹, 양자 우물(QW), 다중 양자 우물(MQW), 전자 차단층(EBL), 양자 구속 슈타르크 효과(QCSE), 관통 전위, 패턴 사파이어 기판(PSS), 유기금속 화학 기상 증착(MOCVD), 탈출 원뿔, 전반사, 전류 퍼짐, 전류 밀집, 플립칩, 수직형 칩, 형광체, 스토크스 손실, 상관 색온도(CCT), 연색 지수(CRI), 광속(lm), 광도(cd), 조도(lx), 휘도(cd/m²), 시감 효율 함수 V(λ), 방사의 광효율(LER), 발광 효율(광원 효율, lm/W), 접합 온도, 열저항, 광속 유지율(L70), 정전류 구동, PWM 디밍, 플리커. 기호: \(\eta_{IQE}, \eta_{EQE}, \eta_{ext}, \eta_{WPE}, J, n, A, B, C, E_g, \lambda, h\nu, V_F, T_j, R_{th}, \Phi_v, \Phi_e\).
- 개념 → 직관 그림(SVG) → 수식(KaTeX) → 시뮬레이터 → 실제 수치 예(LX 노트) → 요약/퀴즈 순서.
- **시각 자료와 인터랙티브 요소가 이 책의 핵심이다.** 한 장에 **시뮬레이터 7개 이상(가능하면 8–9개), 그림(figure) 7개 이상, 퀴즈 6문항 이상**. 글로 길게 설명할 것은 그림·애니메이션으로 보여 준다. 태그에 `3d`가 있는 장(01 overview, 10 chip, 12 package)은 three.js 3D 모델을 최소 1개 둔다.
- 시뮬레이터는 장식이 아니라 **계산하는 모델**이어야 한다(밴드 다이어그램과 준페르미 준위, 다이오드 I–V 풀이, ABC 재결합 방정식 풀이와 IQE 곡선, 캐리어 수명·변조 응답, 스펙트럼 → XYZ → 색좌표·광속 적분, 양자 우물 고유 에너지(유한 우물 초월 방정식)와 기울어진 우물의 파동 함수, 베가드 법칙과 휨 계수, 성장 속도·온도 모델, 결함 밀도 → 비복사 수명, 몬테카를로 광선 추적, 전류 퍼짐 1차원 전송선 풀이, 열저항 회로와 과도 응답, 형광체 흡수·변환과 CCT·Duv, 벅 컨버터 파형, PWM과 플리커 지표, 광속 유지 외삽과 아레니우스, 측벽 재결합과 크기 효과, 레이저 비율 방정식 등). 입력을 끝까지 움직였을 때 물리적으로 말이 되는지(음수, 0으로 나누기, NaN, 무한 루프, 수치 발산, 효율 > 1) 확인한다. 쓰는 식은 본문에 적는다. 전자와 정공이 우물로 흘러 들어가 재결합하며 광자를 내는 모습, 광선이 칩 안에서 전반사를 반복하는 모습, 청색 광자가 형광체에서 황색으로 바뀌는 모습처럼 **움직이는 그림**을 적극 쓴다.
- 손잡이와 결과의 연결을 꼭 보여 준다: 각 장에 "조건 → 결과" 표나 시뮬레이터가 하나 이상 있어야 한다(예: 전류 밀도↑ → 오제 비중↑ → IQE↓, 접합 온도↑ → SRH↑ → 광출력↓·V_F↓·파장↑, In 조성↑ → 파장↑·결함↑·QCSE↑ → 효율↓(녹색 공백), 굴절률 차↑ → 탈출 원뿔↓ → 추출↓, 형광체↑ → CCT↓·광속↓, 열저항↑ → T_j↑ → 수명↓, 칩 크기↓ → 측벽 비중↑ → IQE↓).
- 수치는 공개 자료(Schubert *Light-Emitting Diodes*, Nakamura·Fasol *The Blue Laser Diode*, Piprek *Nitride Semiconductor Devices*, Coldren·Corzine *Diode Lasers and Photonic Integrated Circuits*, Sze *Physics of Semiconductor Devices*, CIE 15 측색, IES LM-80·TM-21, IEEE 1789 플리커, DOE SSL R&D 계획의 일반적 범위)에서 합리적인 값을 쓴다. 확실하지 않은 수치는 '약', '~'로 표기한다. **특정 회사의 제품 값처럼 쓰지 않는다. 상표명·제품 모델명 대신 일반 명칭을 쓴다.** 역사적 사실(예: 1962년 GaAsP 적색 LED, 1990년대 초 Mg 활성화와 고휘도 청색 InGaN LED, 2014년 노벨 물리학상, 1996년경 청색 + YAG 백색 LED)은 연도와 일반적 서술로 쓴다. 인명은 교과서에 실리는 수준(Holonyak, 아카사키·아마노·나카무라, Haitz 등)만.
- 외부 라이브러리는 KaTeX(빌드가 처리)와 아래 head 템플릿의 three.js r147만 쓴다. 이미지 파일 대신 인라인 SVG/canvas로 그린다.
- 색은 하드코딩하지 말고 CSS 변수나 `LD.palette()`를 쓴다. 라이트/다크 둘 다 읽혀야 한다. **예외: 빛의 실제 색**(단색광·스펙트럼·백색광 색)은 `LD.led.wlCSS(λ)`·`LD.led.xyToRGB(x,y)`로 계산한 색을 쓴다. 3D 모델의 물리적 재질색(구리, 사파이어, 세라믹, 형광체, 실리콘 봉지재)은 고정색 가능.
- 모바일(폭 360px)에서 가로 스크롤이 생기면 안 된다. SVG는 `viewBox`만 주고 width/height 속성 생략. viewBox 폭은 900 이하로. 폭 560 이상인 그림은 좁은 화면에서 키트가 가로로 밀어 보게 하므로 글자 크기를 12px 이상으로.
- 화면을 아껴 쓴다. 긴 여백, 큰 장식 영역을 만들지 않는다. 한 화면에 쓸모 있는 내용이 많이 보이게 한다.

## 색 코드
책 전체에서 같은 물리량·구성 요소는 같은 색으로 그린다. CSS 변수 `--light` 등, SVG 면 `.k-light`(옅은 면 + 테두리), 진한 면 `.kf-light`, 선 `.ks-light`, 글자 `.kt-light`, 캔버스 `LD.palette().light`, 범례 `<span class="m-key light">광출력</span>`.

| 키 | 뜻 |
|---|---|
| light | 밖으로 나온 빛·광출력·광속(효율 사슬의 "남은 몫") |
| elec | 전기 입력·전류·전압·드라이버 |
| heat | 열·손실·온도 |
| rad | 복사 재결합(빛이 되는 재결합) |
| srh | SRH·결함을 거치는 비복사 재결합, 관통 전위, 측벽 |
| auger | 오제 재결합 |
| leak | 캐리어 누설·넘침(오버플로), 활성층을 지나치는 전류 |
| qw | 활성층·양자 우물·InGaN |
| phos | 형광체·색 변환·스토크스 손실 |
| optic | 광학 부품: 렌즈·봉지재·반사재·텍스처·광선 |

전자·정공·밴드는 키트의 `LD.palette().e / .h / .ec / .ev / .ef`(SVG는 DeviceBook과 같은 밴드 클래스·`#ld-e`·`#ld-h` 기호)를 쓴다.

물리 재질(단면도): `.m-sapph`(사파이어 기판), `.m-ngan`(n-GaN), `.m-ingan`(InGaN 양자 우물·활성층), `.m-algan`(AlGaN 전자 차단층), `.m-pgan`(p-GaN), `.m-gan`(도핑 안 한 GaN 버퍼), `.m-ito`(ITO 투명 전극), `.m-ag`(은 반사 전극), `.m-au`(금 패드·와이어), `.m-metal`(일반 금속 전극), `.m-phos`(형광체층), `.m-enc`(실리콘 봉지재·렌즈), `.m-cer`(세라믹 AlN 기판), `.m-cu`(구리·리드프레임), `.m-sol`(솔더), `.m-pcb`(보드), `.m-ox`(SiO₂ 패시베이션), `.m-gaas`, `.m-algainp`, `.m-sic`, `.m-si`, `.m-glass`, `.m-mold`, `.m-tim`. 원기둥 음영은 `.mc-*`. 캔버스 재질 사각형은 `LD.matRect(ctx,x,y,w,h,'ingan')`.

## 공통 LED 모델 `LD.led` (js/common.js의 `core:led` 블록)
장마다 같은 식을 쓰도록 공통 모델을 키트에 넣어 두었다. **CIE 측색, ABC 재결합, 다이오드 I–V, LX-1 동작점, LX-W 백색 스펙트럼은 직접 다시 만들지 말고 이것을 쓴다.** 정확한 구현은 `js/common.js`에서 `core:led`를 찾아 읽는다.
- 상수 `LD.led.K = {h, c, q, kB(eV/K), Km: 683, hc: 1239.84}`, `nm2eV(λ)`, `eV2nm(E)`.
- 측색: `cmf(λ)` → `[x̄, ȳ, z̄]`(CIE 1931 2°, Wyman 2013 다중 가우스 근사, 오차 약 1 %), `V(λ)` = ȳ, `integ(s)`(360–830 nm, 1 nm), `lineE(peak, fwhm)`(에너지 축 가우스 선, 적분 1), `mix([[s,w],...])`, `xyz(s)` → `{X,Y,Z,x,y}`, `ler(s)`(lm/W_opt), `planck(λ,T)`, `planckXY(T)`, `uv(x,y)`(CIE 1960), `cctMcCamy(x,y)`, `cctDuv(x,y)` → `{cct, duv}`, `xyToRGB(x,y)`, `wlRGB(λ)`·`wlCSS(λ)`(단색광의 화면 색, Bruton 근사 — 측광 계산에 쓰지 않는다).
- 재결합: `abcN(J, p)`, `abc(J, p)` → `{n, iqe, rad, srh, auger, tau}`(J[A/cm²], p = `{A,B,C,d,inj}`), `abcPeak(p)` → `{n, iqe, J}`, `abcAt(T, p)`(온도 의존 계수).
- 다이오드: `vf(I, p, T)`(V = n kT/q·ln(I/Is+1) + I·Rs), `iv(V, p, T)`.
- 기준 소자: `LX`(아래 표의 값), `lxPoint(I, {T, abc, lee, active, peak, diode})` → `{I, J, T, lam, iqe, eqe, Popt, V, Pel, wpe, heat, n}`, `WHITE`, `whiteSpec({conv, phos, phosFwhm, qe, pkg, blue, blueFwhm})` → `{s, blue, phos, eff, w}`.

## 교육용 기준 소자 LX 계열 (가상)
모든 장이 같은 가상 소자를 예로 든다. 실제 특정 제품이 아니다. 장마다 `<div class="callout fab"><strong>제목</strong>...</div>`로 "LX 노트"를 1~3개 둔다(접두어 "LX 노트 · "는 CSS가 붙인다). **아래 값은 `LD.led`가 계산하는 값과 맞물려 있다(`led/scripts/core-sims.cjs`가 검사). 장에서 새 값을 만들 때도 이 표와 `LD.led`에서 계산해 낸다.** 표와 어긋나는 결과가 나오면 표가 맞는 쪽으로 맞추거나 본문에 이유를 쓴다.

| 항목 | 값(교육용 가정) |
|---|---|
| **LX-1** (본진 칩) | 청색 InGaN/GaN 다중 양자 우물 LED. **피크 450 nm**(2.755 eV), 반치폭 약 20 nm. 플립칩, 패턴 사파이어 기판(PSS) 위 에피. 칩 1.0 × 1.0 mm = 1 mm², 메사(활성) 면적 **0.80 mm²**(n 전극 자리 식각으로 20 % 잃음) |
| 에피 구조 | 100 mm(4인치) PSS 사파이어 650 µm(칩 공정 후 150 µm로 연마) / 저온 핵생성층 / u-GaN 3 µm / n-GaN:Si 4 µm(n = 5 × 10¹⁸ cm⁻³, 이동도 약 250 cm²/V·s) / 초격자 완충층 / **MQW 5주기: In₀.₁₆Ga₀.₈₄N 우물 3 nm + GaN 장벽 12 nm** / p-Al₀.₂Ga₀.₈N 전자 차단층 20 nm / p-GaN:Mg 150 nm(Mg 2 × 10¹⁹ cm⁻³ → 정공 약 3 × 10¹⁷ cm⁻³, 이온화 약 1.5 %, 이동도 약 10 cm²/V·s). 관통 전위 밀도 약 **3 × 10⁸ cm⁻²**(평평한 사파이어면 약 1 × 10⁹) |
| 성장 조건 | MOCVD, TMGa·TMIn·TMAl·NH₃·SiH₄·Cp₂Mg, 운반 기체 H₂(우물·장벽은 N₂). GaN 약 1,050 °C(성장 속도 약 2–3 µm/h), **우물 약 750 °C**, p-GaN 약 950 °C, 성장 후 N₂ 분위기 약 700 °C 열처리로 Mg–H 분리(Mg 활성화). V/III 비 수천. 우물 성장 온도 1 °C ↑ → 파장 약 2 nm ↓ |
| ABC 계수 | **A = 1.0 × 10⁶ s⁻¹, B = 2.0 × 10⁻¹¹ cm³/s, C = 1.0 × 10⁻³⁰ cm⁶/s**, 유효 활성층 두께 **d = 3 nm**(정공이 주로 p쪽 마지막 우물에 몰린다는 단순화). 주입 효율 1로 둔다(누설은 8장에서 따로). IQE 최대 **0.909**(n = 10¹⁸ cm⁻³, J ≈ **1.06 A/cm²**) |
| 다이오드 | 이상 계수 n = 2.0, 직렬 저항 R_s = **0.5 Ω**, 포화 전류 I_s ≈ 1.23 × 10⁻²⁴ A(350 mA에서 2.95 V가 되도록 맞춤). 10 mA 2.60 V, 1 mA 2.47 V |
| **정격 동작점 350 mA, T_j 25 °C** | J = **43.75 A/cm²**, **V_F = 2.95 V**, n ≈ 5.9 × 10¹⁸ cm⁻³, **IQE 0.767**, 추출 효율(봉지 후) **LEE 0.85**, **EQE 0.652**, 광출력 **0.629 W**(청색), 전기 입력 1.03 W, 전압 효율 hν/qV = 0.934, **WPE 0.609**, 칩 발열 0.404 W |
| 다른 전류(25 °C) | 10 mA: IQE 0.909, V 2.60 V, WPE 0.82(V_F < hν/q) · 100 mA: IQE 0.847, WPE 0.72 · 700 mA: IQE 0.710, V 3.16 V, WPE 0.53 · 1.0 A: IQE 0.678, WPE 0.48 · **최대 1.5 A**(187.5 A/cm²): IQE 0.640, V 3.60 V, 광출력 2.25 W, WPE 0.42 |
| 온도 의존 | \(A(T) = A_0 e^{(T-25)/60}\), \(B(T) = B_0 (298/T_K)^{1.5}\), C 일정. **dV_F/dT = −2.0 mV/K**, **dλ/dT = +0.04 nm/K**. 350 mA·T_j 85 °C: IQE 0.689, V_F 2.83 V, 광출력 0.562 W(**고온/저온 비 0.89**), λ 452.4 nm. 전류를 10 mA → 350 mA로 올리면 QCSE 차폐로 피크가 약 3 nm 짧아진다(6장) |
| 굴절률(450 nm) | GaN 2.45, 사파이어 1.78, InGaN ≈ GaN, ITO 약 2.0, YAG 1.83, 실리콘 봉지재 1.41(메틸)·1.53(페닐), SiO₂ 1.47, 공기 1.0. 은 반사 전극 반사율 약 95 %(GaN 쪽), 알루미늄 약 90 % |
| 열 물성 | 열전도율 W/m·K: GaN 130, 사파이어 35, Si 150, SiC 370, AlN 세라믹 170, Al₂O₃ 세라믹 25, 구리 400, 알루미늄 200, SAC 솔더 58, 실리콘 봉지재 0.2, 형광체-실리콘 약 0.3, MCPCB 절연층 2 |
| **LX-W** (백색 패키지) | LX-1 칩 + YAG:Ce 황색 형광체(실리콘에 분산, 칩 위 컨포멀 코팅) + 실리콘 돔 렌즈, 세라믹 AlN 기판 3.5 × 3.5 mm, 정전기 보호 제너 다이오드 내장. 형광체 방출 모델: 에너지 축 가우스, **피크 565 nm, 반치폭 110 nm**, 형광체 양자 효율 0.95, 청색 광자의 **81.7 %를 변환**, 패키지 손실(재흡수·산란) 계수 0.92 → 청색 1 W당 백색 0.737 W |
| LX-W 색과 광속 | **CCT 5,000 K, Duv +0.003**, 색좌표 (0.3455, 0.3584), 백색 스펙트럼 중 청색 몫 약 23 %(에너지), **LER 353 lm/W_opt**. 350 mA·25 °C: 백색 0.463 W → **163 lm, 158 lm/W**. 350 mA·T_j 85 °C(형광체 열소광 0.97 포함): **142 lm, 143 lm/W**. 형광체 발열 약 0.17 W(스토크스 손실 + QE 손실 + 재흡수). YAG 단일 형광체의 연색 지수는 **약 70대**(11장의 교육용 지수로 Ra 71, R9 −10; 적색 성분 부족). 적색 질화물 형광체(630 nm)를 섞은 변형 LX-W80은 같은 색좌표에서 Ra 82, R9 38, LER 326, **149 lm(약 −9 %)**, 144 lm/W. LX-W90은 Ra 89, 141 lm(약 −14 %) |
| LX-W 열·배광 | 접합–솔더점 열저항 **R_th,j-sp = 3.0 K/W**(칩·다이 접합·세라믹). 배광 램버시안(반치 전각 120°) → 축 광도 I₀ = Φ/π = **52 cd**(25 °C). 최대 1.5 A |
| **LX-Lamp** (조명 모듈) | LX-W 12개 직렬, 알루미늄 MCPCB, 히트싱크(히트싱크–공기 **5.8 K/W**), 주위 40 °C, 350 mA. LED당 보드 열저항(솔더점–히트싱크) 5.0 K/W. 85 °C 동작에서 LED 한 개의 열 0.589 W(칩 0.429 W + 형광체 0.160 W), 12개 7.06 W. 단순화: 칩 발열만 R_th,j-sp를 지나고 형광체 발열은 솔더점으로 바로 간다. 정상 상태 히트싱크 약 81 °C, 솔더점 약 84 °C, **T_j ≈ 85 °C**(T_j와 발열이 서로 얽히므로 12장은 반복 계산으로 수렴시킨다). 스트링 전압 12 × 2.83 = **34.0 V**, LED 전력 11.9 W, 광속 12 × 142 = **1,700 lm**, 확산판 효율 0.90 → 기구 **1,530 lm**. 드라이버 **LX-Drv**: 48 V 직류 입력 정전류 벅, 400 kHz, L = 220 µH, 출력 커패시터 4.7 µF, 효율 92 %, PWM 디밍 4 kHz(IEEE 1789 저위험), 아날로그 디밍 10–100 %. 시스템 효율 약 **118 lm/W**(1,530 lm / 12.9 W) |
| 수명 | LX-W, 350 mA, T_j 85 °C: 광속 유지 지수 모델 Φ/Φ₀ = B·e^{−αt}, B = 1, **α = 5.94 × 10⁻⁶ /h → L70 = 60,000 h**. α의 활성화 에너지 **E_a = 0.45 eV** → T_j 105 °C에서 L70 약 27,700 h. LM-80 시험 6,000 h, TM-21은 시험 시간의 **6배(36,000 h)** 까지만 외삽해 보고("L70 > 36,000 h") |
| **LX-R** (적색) | AlGaInP MQW 625 nm, 반치폭 18 nm, GaAs 기판 제거 후 반사 금속에 붙인 박막형, 1 × 1 mm, 350 mA, V_F 2.15 V, **EQE 0.45**, 광출력 0.313 W, WPE 0.42, LER 218 → 68 lm. **고온/저온 비(85 °C) 0.72**(장벽이 낮아 전자가 넘침), dλ/dT 약 +0.12 nm/K |
| **LX-G** (녹색) | InGaN 530 nm(In 약 0.28), 반치폭 30 nm, 350 mA, V_F 3.10 V, **EQE 0.30**, 광출력 0.246 W, WPE 0.23, LER 566 → 139 lm, 고온/저온 비 0.88. 녹색 공백의 예 |
| **LX-µ** (마이크로 LED) | LX-1과 같은 에피를 10 × 10 µm 메사로 식각. 측벽 표면 재결합 속도 s = 1 × 10⁴ cm/s(패시베이션 후), 패시베이션 전 1 × 10⁵. 유효 \(A_{eff} = A + 4s/L\)(L: 메사 한 변) → 10 µm에서 A_eff = 4.1 × 10⁷ s⁻¹, IQE 최대 약 0.61. 적색 AlGaInP 마이크로 LED는 s 약 5 × 10⁵ cm/s(교육용 가정: A = 1 × 10⁶, B = 1 × 10⁻¹⁰, C = 1 × 10⁻²⁹, d = 10 nm). 화소 구동 전류 수 µA 안팎(15장이 계산) |
| **LX-UV** (자외선 C) | AlGaN 275 nm, 1 × 1 mm, 100 mA, V_F 6.0 V, IQE 약 0.40, LEE 약 0.10(p-GaN 흡수·TM 편광·전반사), **EQE 0.04**, 광출력 약 18 mW, WPE 약 3 % |
| **LX-IR** (적외선) | GaAs/AlGaAs 850 nm 박막형, 1 × 1 mm, 1.0 A(펄스·센싱), V_F 1.90 V, EQE 0.50, 광출력 약 0.73 W, WPE 약 38 % |
| **LX-LD** (청색 레이저 다이오드, 비교용) | InGaN 450 nm 리지형 단면 발광, 공진기 1.2 mm, 문턱 전류 **I_th = 0.20 A**, 기울기 효율 1.7 W/A, 1.2 A에서 1.7 W·4.0 V → WPE 약 35 %, 선폭 약 1 nm, 수평·수직 발산각 약 10° × 25° |

### 에너지·효율 표 (교육용, LX-1 350 mA·25 °C, 전기 1.03 W 기준)
| 몫 | 비율 | W |
|---|---|---|
| 전기 입력 | 1.000 | 1.033 |
| 전압 손실(qV − hν, 직렬 저항·장벽) | 0.066 | 0.068 |
| 비복사 재결합(SRH + 오제, 1 − IQE) | 0.218 | 0.225 |
| 칩 안에 갇혀 흡수된 광자(1 − LEE) | 0.108 | 0.111 |
| 밖으로 나온 청색광 = WPE | 0.609 | 0.629 |
(합: 0.066 + 0.934 × (0.233 + 0.767 × 0.15) + 0.609 ≈ 1. 장에서 이 표를 다시 만들 때 `LD.led.lxPoint`로 계산한다.)

### 그 밖의 비교 광원(교육용 대표값)
백열등 약 15 lm/W(100 W → 1,500 lm), 할로겐 약 20 lm/W, 소형 형광등 약 60 lm/W, 형광등(T5) 약 90 lm/W, 고압 나트륨 약 120 lm/W, LED 조명 기구 120–200 lm/W. 단색 555 nm 방사의 광효율 상한 683 lm/W, 백색(CRI 80급)의 실용 LER 약 300–350 lm/W. 하이츠의 법칙: 패키지당 광속은 10년에 약 20배, 루멘당 가격은 10년에 약 1/10.

### 장이 정한 확장값 (주인 장이 기준, 다른 장은 따른다)
LX 표에 없던 값을 각 장이 모델로 정했다. 같은 양을 다시 쓸 때는 아래 값과 주인 장을 따르고, 바꾸려면 주인 장의 모델과 회귀 스크립트부터 고친다.

| 양 | 값 | 주인 장 |
|---|---|---|
| LX-1 V_F | 1 mA 2.47, 10 mA 2.60, 700 mA 3.16, 1.5 A 3.60 V; V_F = hν/q는 약 95 mA; 1 mA 감지 전압 2.474 V(25 °C) → 2.354 V(85 °C) | 3 junction |
| 다른 소자 V_F(정격) | LX-IR 1.90, LX-R 2.15, LX-G 3.10, LX-UV 6.0 V | 3 junction |
| p-GaN | Mg 2×10¹⁹ → p 3.1×10¹⁷(1.5 %, E_A 0.20 eV), ρ ≈ 2 Ω·cm | 3 junction |
| ABC 세부 | 피크 IQE 0.909 @ n 10¹⁸ cm⁻³, J* 1.06 A/cm²(약 8.5 mA); 350 mA에서 n 5.9×10¹⁸, 오제 몫 0.227, SRH 0.006; 85 °C 피크 0.822 @ 2.4 A/cm² | 4 recombination |
| 변조 대역폭 | LX-1 350 mA에서 f_3dB 54 MHz(τ_diff 2.92 ns); YAG 수명 약 65 ns → 백색 약 2.4–2.6 MHz | 4 recombination |
| 띠 상수 | In₀.₁₆ 벌크 2.808 eV(441.6 nm) → 평탄 423.2 → 비차폐 452.0 → 차폐 446.3 → BGR 450.0 nm; σ/q = 7.62×10¹³·x cm⁻², BGR K 1.26×10⁻⁸ eV·cm; 적층 우물 전기장 1.70 MV/cm(고립 우물 2.2) | 6 quantum |
| EBL 넘침 | φ 0.477 eV; 350 mA에서 0.11 %(25 °C), 3.0 %(85 °C), EBL 없으면 28 %. LX 표의 85 °C 값은 이 3 %를 빼고 계산한 것(넣으면 hot/cold 0.871) | 6 quantum |
| 결함 → A | A = 2×10⁵ + 2.67×10⁻³·TDD s⁻¹; 평평한 사파이어 10⁹ cm⁻² → 피크 IQE 0.855 | 7 epitaxy |
| 드룹·전열 루프 | 피크 EQE 0.773 @ 8.5 mA, 350 mA 드룹 15.6 %, 1.5 A EQE 0.544; LX-Lamp 반복 40 → 84.07 → 85.18 → 85.21 °C, 히트싱크 81.0, 솔더점 83.9 °C, LED 12개 발열 7.07 W | 8 droop |
| 광 추출 | 탈출 원뿔 24.1°(단면 4.4 %, 프레넬 포함 3.4 %), 정육면체 6면 26.2 %; LX-1 윗면 17 %·옆면 68 %, Ag 흡수 14 %; 박막 수직형 + 거친 윗면 + 돔 0.80 | 9 extraction |
| 칩 구조 | R_s 0.50 Ω = p 접촉 0.125 + p-GaN 0.004 + 장벽·EBL 0.100 + n 퍼짐 0.121 + n 접촉 0.110 + 금속 0.040; 수평형 WPE 0.42, 플립칩 0.609, 수직형 0.567; 100 mm 웨이퍼 6,377칩, 칩당 약 $0.014 | 10 chip |
| 색과 연색 | LX-W Ra 71·R9 −10(교육용 지수); LX-W80 Ra 82, 149 lm(약 −9 %); 형광체 흡수 0.514 W → 황색 0.389, 스토크스 0.105, QE 0.020, 패키지 0.040, 형광체 발열 0.165 W | 11 white |
| 열 경로 | 플립칩 칩 + AuSn 범프 0.925 K/W; 세라믹 Al₂O₃ 층 약 12.4 K/W | 12 package |
| 측광 | LX-1 16 lm; LX-R 68 lm, LX-G 139 lm; LX-Lamp 램버시안 I₀ 487 cd; 청색 1 W = 3.76 µmol/s; S/P LX-W 1.70 | 2 light |
| 마이크로 LED | LX-µ A_eff 4.1×10⁷ s⁻¹, 피크 IQE 0.610 @ 64.7 A/cm²(패시베이션 없으면 0.333) | 15 microled |
| 레이저 | LX-LD I_th 0.199 A, 기울기 1.69 W/A, 1.2 A에서 1.69 W·WPE 35 % | 16 beyond |
| 응용 | 원예 광자 효율 LX-1 2.29 µmol/J; 백열등 → LX-Lamp 연 3,000 h 절약 261 kWh | 17 applications |

## 장 목록 (slug와 담당 주제)
| 장 | slug | 제목 | 핵심 내용 |
|---|---|---|---|
| 01 | overview | LED라는 소자의 지도 | 전기가 빛이 되는 과정 한눈에(전자–정공 주입 → 재결합 → 광자 → 탈출), 효율 사슬 분해(LX-1 에너지 표를 샌키 그림으로), 백열·형광등·LED의 효율 비교와 스펙트럼, 적색(1962)→황색·녹색→청색 InGaN(1990년대 초)→백색(1996)→조명·디스플레이의 역사, LX-W 해부 3D(세라믹 기판·칩·형광체·돔 렌즈, 분해 보기, 광자 애니메이션), 파장별 LED 지도(재료와 응용), 이 책의 지도, DeviceBook 광소자 장·DisplayBook과의 차이 |
| 02 | light | 빛을 재는 법: 복사량과 측광량 | 광자 에너지 E = hc/λ(eV ↔ nm), 광자 수와 광출력(1 W 청색 = 광자 몇 개/s), 복사량(W, W/sr, W/m²) vs 측광량(lm, cd, lx, cd/m²), 시감 효율 V(λ)와 683 lm/W, 방사의 광효율(LER) 적분 시뮬레이터, 단색광 vs 백색의 LER, 명소시·암소시(V′(λ)), 입체각과 램버시안 배광(Φ = πI₀), 역제곱 법칙과 조도 계산, 휘도와 광원 크기, 색좌표(CIE 1931 xy)와 주파장·순도, 적분구·고니오미터 측정 원리 |
| 03 | junction | p-n 접합과 캐리어 주입 | 평형 p-n 접합 밴드 다이어그램과 내부 전위, 순방향 바이어스와 준페르미 준위, 다이오드 방정식과 확산 전류, 이상 계수(n=1 확산, n=2 재결합, GaN에서 n>2인 이유), 턴온 전압 ≈ E_g/q, 직렬 저항과 I–V 곡선 맞춤(LX-1), 주입 효율(전자·정공 전류 비)과 이종 접합이 필요한 이유, 정공이 적고 무거운 p-GaN, V_F < hν/q에서 빛나는 이유(열의 도움, 전압 효율 > 1), dV_F/dT와 온도 측정, 역방향 누설·항복과 ESD. DeviceBook pn·diode 장 링크 |
| 04 | recombination | 재결합과 내부 양자 효율 | 직접 천이와 간접 천이(운동량 보존, 포논), B 계수(GaAs·GaN·Si 비교), 복사 수명 1/(Bn), SRH(결함 준위 깊이와 수명), 오제(세 입자, C n³), **ABC 모델 본진**: 재결합 속도 방정식, IQE(n)·IQE(J) 곡선, 최대점 n* = √(A/C), IQE* = B/(B+2√(AC)), 성분 비율 막대, 미분 캐리어 수명과 3 dB 변조 대역폭(가시광 통신 예고), 시간 분해 PL 감쇠 시뮬레이터, 발광 스펙트럼 모양(상태 밀도 × 볼츠만, 선폭 ≈ 1.8 kT, 합금 요동 넓어짐), 광자 재흡수. 8장은 드룹 원인 논쟁, 15장은 측벽을 다룬다 |
| 05 | materials | 화합물 반도체와 밴드갭 공학 | 왜 실리콘은 빛을 못 내는가(간접 밴드갭), III-V 화합물(섬아연광·우르차이트 결정 구조), 밴드갭–격자 상수 지도(GaN·InN·AlN, GaAs·AlAs·InP·GaP), 베가드 법칙과 휨 계수(InGaN b ≈ 1.4 eV, AlGaN b ≈ 0.8 eV), 합금 조성 → 파장 계산기, AlGaInP(GaAs 격자 정합, 직접–간접 전이 약 2.3 eV), InGaN(청·녹), AlGaN(자외선), **녹색 공백**과 EQE–파장 지도, 기판(사파이어·SiC·Si·GaN·GaAs) 비교와 격자·열팽창 불일치, 임계 두께, 질화물 분극 미리보기, 파장별 재료 선택 표 |
| 06 | quantum | 이종 구조와 양자 우물 | 동종 접합 vs 이중 이종 구조의 캐리어 가둠과 밀도 증가, 장벽 높이와 띠 엇갈림(ΔE_c:ΔE_v 약 70:30), 유한 양자 우물의 고유 에너지(초월 방정식 풀이 시뮬레이터)와 파장, 우물 폭 → 파장, 자발·압전 분극과 계면 전하, 내부 전계(약 2 MV/cm)로 기울어진 우물과 **QCSE**(파동 함수 겹침 감소 → B 감소, 적색 편이), 전류 증가 시 차폐로 청색 편이, 무극성·반극성 면, **전자 차단층**과 넘침, 다중 양자 우물에서 정공이 p쪽 우물에 몰리는 분포, 양자점 |
| 07 | epitaxy | 에피 성장: MOCVD와 결함 | MOCVD 반응기(수평·근접 샤워헤드·고속 회전 디스크), 전구체와 반응, 경계층과 물질 전달 제한 성장 속도, 온도 영역(반응 제한–물질 전달–탈착), 사파이어 위 GaN 이단계 성장(저온 핵생성층), 관통 전위와 IQE(결함 간격 vs 확산 길이, A ∝ TDD 모델), PSS와 측면 과성장, In 혼입의 온도 민감도와 상분리, 웨이퍼 휨(열팽창 불일치)과 온도 불균일 → 파장 분포 지도 시뮬레이터, 비닝 수율, Mg 도핑과 수소 패시베이션·활성화, 현장 반사율 모니터링(성장 속도 진동). ThinFilmBook CVD·반응기 장 링크 |
| 08 | droop | 효율 저하: 전류와 온도 | 드룹이란(EQE 최대 후 하락), 원인 후보: 오제(직접·간접), 전자 누설(EBL 넘기), 정공 주입 부족, 결함 보조, 원인별 모델의 J 의존성 비교 시뮬레이터, 드룹 완화(두꺼운 우물·더 많은 우물·낮은 J·큰 칩), **칩 크기 선택 경제학**(같은 광속에 필요한 면적 vs 효율), 열 드룹과 고온/저온 비(LX-1 0.89, LX-R 0.72), 접합 온도 측정(V_F 방법, 펄스 측정), 전기–열 결합(자기 가열로 T_j가 오르는 반복 계산), 적색 AlGaInP 넘침. 12장 열저항 결과를 입력으로 쓴다 |
| 09 | extraction | 광 추출: 빛을 칩 밖으로 | 스넬 법칙과 임계각, 탈출 원뿔(GaN → 공기 24.1°, 한 면 약 4.4 %(프레넬 손실 전)), 프레넬 투과율, 6면 정육면체 칩의 추출 상한, 봉지재 굴절률의 효과, **2차원 광선 추적 몬테카를로**(텍스처·흡수·반사 전극·재흡수), 표면 거칠기·광결정, 패턴 사파이어 기판, 플립칩 + 반사 전극, 박막(기판 제거) 구조, 돔 렌즈와 굴절률 정합, 광자 재활용, 원거리장 배광, LEE = 0.85의 근거. OpticsBook 프레넬·박막 장 링크 |
| 10 | chip | 칩 구조와 전류 퍼짐 | 수평형(측면 전극·ITO), 플립칩(LX-1), 수직형(레이저 리프트오프·구리 지지 기판) 비교 표, **전류 퍼짐 길이** \(L_s = \sqrt{(\rho_c + \rho_p t_p) t_n / \rho_n}\) 시뮬레이터, 전류 밀집과 국부 가열, 손가락형 전극 패턴 설계(간격 vs 가려짐), n 비아 배치, 메사 면적과 직렬 저항 분해, 칩 공정 흐름(메사 식각 → ITO/Ag → 패시베이션 → 패드 → 연마 → 절단), 웨이퍼당 칩 수와 원가, 3D 플립칩 모델(PSS·에피·Ag·비아·범프), 정전기 방전 |
| 11 | white | 백색 LED와 형광체 | 백색을 만드는 세 방법(청색+형광체, 자외선+RGB 형광체, RGB 칩), YAG:Ce의 흡수·방출, 스토크스 손실, 형광체 양 → 색좌표 이동 시뮬레이터(청색–황색 연결선, 흑체 궤적, CCT·Duv), 색온도와 맥아담 타원·빈닝(단계), **연색성**: 교육용 연색 지수(8개 합성 시료로 CIE 13.3 절차를 따라 계산, 실제 CRI의 TCS 반사율과 다름을 명시), 적색 질화물 형광체로 CRI를 올리는 비용(광속 손해), 양자점, 각도별 색 균일도(노란 고리), 형광체 열소광, 효율–색 품질 거래, 원격 형광체 |
| 12 | package | 패키지·광학·열 | 패키지 형태(포탄형·리드프레임 SMD·세라믹 고출력·COB·CSP), 다이 접합(은 페이스트·AuSn·솔더), 와이어 본딩 vs 플립칩, **열저항 회로 본진**: 접합 → 다이 접합 → 기판 → 솔더 → MCPCB → 히트싱크 → 공기, 1차원 열저항 계산기와 T_j, 열 퍼짐(열 확산 저항), 과도 열 응답(구조 함수), LX-Lamp 열 설계, 봉지재와 렌즈(굴절률·황변), 반사재(백색 수지·은), 2차 광학(TIR 렌즈·반사경) 배광, 3D LX-W 분해 모델. PackagingBook 다이 접합·열 장 링크 |
| 13 | driver | 구동 회로와 디밍 | 왜 전압이 아니라 전류로 구동하는가(지수 I–V, V_F 편차와 온도), 직렬 스트링 vs 병렬(전류 불균형 몬테카를로, 열 폭주), 저항 구동의 한계, 리니어 정전류, **벅 정전류 드라이버**(인덕터 전류 파형, 리플, 히스테리시스 제어) 시뮬레이터, 부스트·플라이백 개념, PWM 디밍 vs 아날로그(CCR) 디밍(색 이동, 효율), **플리커**(변조 깊이·플리커 지수·IEEE 1789 위험 영역 그래프), 교류 직결 구동과 100/120 Hz 리플, 역률, 조광 곡선과 인지 밝기. PowerBook 컨버터 장 링크 |
| 14 | reliability | 신뢰성과 수명 | 광속 유지율과 L70·L80·B50, LM-80 시험과 **TM-21 지수 외삽 시뮬레이터**(6배 제한), 아레니우스 가속과 E_a, 열화 원인 지도(칩: 결함 증식·전극 확산 / 패키지: 봉지재 황변·형광체 열화·은 반사재 황화·습기 / 구동: ESD·과전류), 와이블 분포와 치명 고장, 가속 수명 시험 설계, 색 이동, 수명–T_j–전류 지도, 조명 기구 수명은 드라이버가 정한다(전해 커패시터). FailureBook 고장 메커니즘 장 링크 |
| 15 | microled | 마이크로 LED | 칩을 µm로 줄이면: 둘레/면적 비와 **측벽 재결합**(A_eff = A + 4s/L), 크기별 IQE·EQE 곡선 시뮬레이터, 최대 효율점이 높은 J로 이동하는데 디스플레이는 낮은 J에서 쓰는 모순, 패시베이션(ALD)의 효과, 적색 AlGaInP 마이크로 LED의 어려움과 InGaN 적색·색 변환(양자점) 대안, 화소 휘도 → 필요한 전류 계산, 매스 트랜스퍼(전사 속도·수율·리페어), 결함 화소 확률, 마이크로 LED vs OLED·LCD 비교. DisplayBook microled 장 링크(디스플레이 시스템은 그쪽에서) |
| 16 | beyond | 자외선·적외선·레이저 | AlGaN 자외선 LED(UVA·UVB·UVC), 고 Al 조성의 문제(도핑 활성화, TM 편광, p-GaN 흡수, 결함) → LX-UV EQE 4 %, 살균 선량(mJ/cm²)과 조사 시간 계산, 적외선 LED(GaAs·AlGaAs, 센싱·광 통신), 자연 방출 vs **유도 방출**, 광 이득과 문턱 조건, **레이저 비율 방정식 시뮬레이터**(L–I 곡선, 문턱, 이완 진동), 단면 발광 레이저와 VCSEL, 스펙트럼 선폭과 결맞음, 고휘도 응용(레이저 조명·형광체 변환), LED vs 레이저 표 |
| 17 | applications | 응용과 산업 | 조명의 경제학(전력·전기 요금·수명으로 총소유비용 계산), 하이츠 법칙, 광원 효율의 역사 그래프, 자동차 조명(배광 규제 개념), 원예 조명(광합성 광자 수 PPF, µmol/J 계산), **가시광 통신**(변조 대역폭 ↔ 캐리어 수명, 데이터 속도), 디스플레이 백라이트·미니 LED, 신호·표시, 전 세계 조명 전력 절감 추정, 공급망(사파이어·MOCVD·형광체·패키지), 다음 단계(초고효율·마이크로 LED·자외선 C). ChipIndustryBook 링크 |
| 18 | glossary | 용어집 & 종합 퀴즈 | 용어 검색, 플래시카드, 종합 퀴즈 |

장끼리 겹치는 주제는 한쪽에서 자세히, 다른 쪽에서는 짧게 다루고 링크한다(예: ABC 모델은 4장 본진, 8·15장은 결과를 쓴다. QCSE는 6장, In 혼입과 결함은 7장. 측광 단위는 2장, 색온도·Duv·연색성은 11장. 탈출 원뿔과 광선 추적은 9장, 칩 구조의 전류 퍼짐은 10장. 열저항 회로는 12장, 8장은 열 드룹과 T_j 측정만. 수명 외삽은 14장. 가시광 통신의 변조 대역폭 물리는 4장, 응용 계산은 17장).

## 이어지는 책
본문에서 자연스러울 때 서가 안의 책을 상대 경로로 링크한다(챕터에서 `../../device/`): DeviceBook(`device/` — 광소자 `device/chapters/opto.html`, p-n 접합 `device/chapters/pn.html`, 다이오드 `device/chapters/diode.html`, 이종 접합 `device/chapters/hetero.html`, 캐리어 `device/chapters/carriers.html`, 생성–재결합 `device/chapters/gr.html`, 결정 `device/chapters/crystal.html`, 정전기 `device/chapters/esd.html`), OpticsBook(`optics/` — 프레넬 `optics/chapters/fresnel.html`, 기하 광학 `optics/chapters/geometric.html`, 박막 `optics/chapters/thinfilm.html`, 파동 `optics/chapters/wave.html`, 산란·미광 `optics/chapters/stray.html`), DisplayBook(`display/` — 마이크로 LED `display/chapters/microled.html`, 백라이트 `display/chapters/backlight.html`, 색 `display/chapters/color.html`, 시각 `display/chapters/vision.html`, OLED `display/chapters/oled.html`, 측정 `display/chapters/measurement.html`), ThinFilmBook(`thinfilm/` — CVD `thinfilm/chapters/cvd.html`, 반응기 `thinfilm/chapters/reactor.html`, 균일도 `thinfilm/chapters/uniformity.html`, 핵생성 `thinfilm/chapters/nucleation.html`, ALD `thinfilm/chapters/ald.html`), PowerBook(`power/` — GaN HEMT `power/chapters/gan.html`, 재료 `power/chapters/materials.html`, 컨버터 `power/chapters/converters.html`, 열 `power/chapters/thermal.html`), PackagingBook(`packaging/` — 다이 접합 `packaging/chapters/dieattach.html`, 와이어 본딩 `packaging/chapters/wirebond.html`, 플립칩 `packaging/chapters/flipchip.html`, 열 `packaging/chapters/thermal.html`, 몰딩 `packaging/chapters/molding.html`, 다이싱 `packaging/chapters/dicing.html`), SensorBook(`sensor/` — 포토다이오드 `sensor/chapters/photodiode.html`, 빛 `sensor/chapters/light.html`, 색 `sensor/chapters/color.html`), FailureBook(`failure/` — 고장 메커니즘 `failure/chapters/mechanisms.html`, 발광 분석 `failure/chapters/emission.html`), EtchBook(`etch/` — 반응성 이온 식각 `etch/chapters/rie.html`), ProcessBook(`process/` — 증착 `process/chapters/deposition.html`, 금속 `process/chapters/metal.html`), ChipIndustryBook(`industry/` — 시장 `industry/chapters/market.html`, 소재 `industry/chapters/materials.html`, 장비 `industry/chapters/equipment.html`). 링크하기 전에 대상 파일이 실제로 있는지 확인한다. `#조각`을 붙이면 대상 페이지에 그 id가 있어야 한다(`npm test`가 검사).

## 수식 규칙 (빌드가 깨지지 않게)
- 인라인 `\( ... \)`, 블록 `$$ ... $$`. HTML 안에서 `<`는 `\lt`, `>`는 `\gt`, `&`는 `&amp;`로 쓴다.
- `\text{}` 안에 `·`, `°`, `µ`, `×`, 한글 이외의 특수 유니코드(가운뎃점 등)를 넣지 않는다. 곱은 `\cdot`·`\times`, 도는 `^\circ`, 마이크로는 `\mu`를 `\text{}` 밖에서 쓴다. 한글은 `\text{}` 안에 넣어도 된다.
- 스크립트가 `\(`·`\[`·`$$`가 든 문자열을 DOM에 넣으면 안 된다(빌드는 정적 HTML의 수식만 렌더링한다). 시뮬레이터 출력에는 일반 텍스트·유니코드(x², µm, ·, η, λ)를 쓴다. 캔버스 글자는 `LD.text`의 서식(`η_{IQE}`, `10^{-9}`)을 쓸 수 있다.
- 퀴즈 보기(`button.opt`)와 해설에도 수식을 쓸 수 있지만 짧게.
- 작성 후 `node led/tools/katex-check.mjs led/chapters/<장>.html`이 성공해야 한다(KaTeX 문법 오류가 있으면 배포가 실패한다).

## head 템플릿
```html
<!doctype html>
<!-- Copyright (c) 2026 geniuskey and LEDBook contributors.
     Executable code: MIT (see ../LICENSE-MIT).
     Text, illustrations, questions and explanations: CC-BY-4.0 (see ../LICENSE.md). -->
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>효율 저하: 전류와 온도 · LEDBook</title>
<meta name="description" content="한 문장 설명">
<link rel="icon" type="image/svg+xml" href="../favicon.svg">
<link rel="stylesheet" href="../css/style.css">
<script src="../js/common.js"></script>
<!-- 3D가 필요한 페이지만 -->
<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js"></script>
<style> /* 장 전용 스타일 */ </style>
<link rel="stylesheet" href="../../shared/css/book-ui.css">
<script defer src="../../shared/js/book-ui.js"></script>
<script defer src="../../shared/js/book-shell.js" data-book="led"></script>
</head>
<body data-chapter="droop">
<main class="chapter">
  <header class="chapter-hero">
    <div class="eyebrow">Chapter 08</div>
    <h1>효율 저하: 전류와 온도</h1>
    <p class="lead">...</p>
    <ul class="objectives"><li>...</li></ul>
  </header>

  <section id="intro"><h2>제목</h2> ... </section>   <!-- h2 번호와 우측 목차는 자동 생성 -->
  ...
  <section class="keypoints" id="summary"><h2>핵심 정리</h2><ol><li>...</li></ol></section>
  <section class="quiz-sec" id="quiz"><h2>확인 퀴즈</h2><div class="quiz"> ... </div></section>
</main>
<script> /* 페이지 스크립트: 여기서 LD 사용. 시뮬레이터마다 (function(){ ... })(); 로 감싼다 */ </script>
</body>
</html>
```
소스에는 `<title>`과 `<meta name="description">`만 쓴다. canonical, `theme-color`, Open Graph, Twitter 카드, JSON-LD는 `tools/build.mjs`가 파일 경로, `<title>`·description, `js/common.js`의 `CHAPTERS`, `led/book.json`의 `meta`, git 마지막 커밋 날짜로 배포물에 생성한다. 소스에 이 태그들이 남아 있으면 `npm test`와 빌드가 실패한다. description은 `<meta>` 한 줄에 쓴다. Analytics beacon은 넣지 않는다(빌드가 넣는다). `book-ui.css`·`book-ui.js`·`book-shell.js` 세 줄은 반드시 넣는다(`npm test`가 검사).
상단바, 챕터 서랍, 목차, 이전/다음, 푸터, 테마 토글, 퀴즈 동작, 검색, 그림 확대는 `common.js`와 `@euiyun/book` 런타임이 자동 처리한다.
수식은 `tools/katex.mjs`가 빌드할 때 KaTeX HTML로 렌더링하고, 배포물에는 KaTeX 스타일시트만 붙인다. 소스에 KaTeX 태그를 넣지 않는다. 소스 파일을 바로 열면 `common.js`가 CDN에서 KaTeX를 불러와 렌더링하므로 미리보기는 그대로 된다.

챕터를 추가할 때는 `js/common.js`의 `CHAPTERS`, 루트 `sitemap.xml`, `chapters/glossary.html`의 챕터 칩, `js/glossary-data.js`에도 함께 등록한다.

## 컴포넌트
```html
<figure class="diagram"><svg viewBox="0 0 800 300" role="img" aria-label="...">...</svg><figcaption><b>그림 8-1.</b> 설명</figcaption></figure>
```
SVG 안 유틸 클래스: 글자 `.t .t-dim .t-mono .t-acc .t-acc2 .t-ok .t-warn .t-bad .t-faint .t-b .t-xs .t-sm .t-lg .t-c .t-e .t-halo`, 선 `.s-line .s-axis .s-acc .s-acc2 .s-ok .s-warn .s-bad .s-faint .dash`, 화살표 `.arr .arr-t .arr-a .arr-a2 .arr-ok .arr-warn .arr-bad .arr-blue .arr-red`(marker 내장), 지시선 `.lead .lead-a`, 치수선 `.dimline`, 면 `.f-surface .f-elev .f-acc .f-acc-soft .f-acc2-soft .f-ok-soft .f-warn-soft .f-bad-soft`, 블록 `.card .chip .chip-a .chip-a2`, 색 코드 `.k-* .kf-* .ks-* .kt-*`, 재질 `.m-* .mc-*`, 무늬 `.p-hatch .p-dots .p-grid`. 문서 전체에서 쓸 수 있는 화살촉 `url(#ld-ah)`·`#ld-ah-a`·`#ld-ah-e`·`#ld-ah-h` 등과 전자·정공 기호 `#ld-e`·`#ld-h`가 이미 있으므로 직접 marker를 만들 필요가 적다. 정확한 목록은 `js/common.js`의 `injectSvgDefs`와 `css/style.css`를 읽는다.
SVG `<marker>`/`<linearGradient>` id를 새로 만들 때는 페이지 안에서 겹치지 않게 그림마다 접두사를 붙인다. 페이지 전체에서 `id`가 중복되면 `npm test`가 실패한다.

```html
<div class="sim" id="sim-abc">
  <div class="sim-head"><span class="sim-tag">SIMULATOR</span><h3>제목</h3></div>   <!-- 3D는 <span class="sim-tag three">3D</span> -->
  <div class="sim-body side">                                    <!-- side: 넓은 화면에서 컨트롤을 오른쪽에 -->
    <div class="sim-view"><canvas id="abc-cv"></canvas></div>       <!-- 3D는 <div class="sim-view three" id="v3d"></div> -->
    <div class="sim-controls">
      <label class="ctrl"><span>전류 밀도 <output id="abc-j-out"></output></span><input type="range" id="abc-j" min="-2" max="2.5" step="0.01" value="1.64"></label>
      <div class="ctrl"><span>재료</span><div class="seg" id="abc-m"><button data-value="ingan" class="on">InGaN</button><button data-value="algainp">AlGaInP</button></div></div>
      <label class="check"><input type="checkbox" id="abc-show"> 옵션</label>
      <button class="btn primary" id="abc-run">실행</button>
    </div>
  </div>
  <div class="sim-readout">
    <div class="stat"><span class="k">IQE</span><span class="v" id="abc-iqe">—</span></div>
  </div>
  <div class="sim-note">해볼 것: ...</div>
</div>
```
`class="sim"`은 정확히 이 문자열로 쓴다(검사기가 `class="sim"`을 센다). 시뮬레이터 안 요소 id에는 시뮬레이터별 접두사를 붙여 중복을 피한다.
콜아웃: `<div class="callout">`, `.tip`, `.warn`, `.deep`(심화), `.fab`(LX 노트). 수식: `<div class="formula">$$...$$<div class="where">여기서 ...</div></div>`, 인라인 `\( ... \)`.
표: `<div class="table-wrap"><table>...</table></div>`. 퀴즈:
```html
<div class="quiz-q"><p>질문?</p><div class="opts">
  <button class="opt">보기</button><button class="opt" data-correct>정답</button>
</div><div class="quiz-exp">해설</div></div>
```
한 문항에 `data-correct`는 정확히 하나, `quiz-exp` 해설은 반드시 하나(`npm test`가 검사). 정답 위치를 문항마다 바꾼다.
본문 첫 등장 핵심 용어는 `<span class="term">내부 양자 효율</span>`처럼 강조할 수 있다(용어집 툴팁은 `js/glossary-data.js`로 자동 연결된다).

## JS 헬퍼 (`js/common.js`, DeviceBook v2 키트)
- `LD.canvas(el, (ctx,w,h)=>{}, {aspect:0.5, height, minHeight, maxHeight, hover})` → `{ctx,w,h,redraw()}` HiDPI, 리사이즈/테마 시 자동 redraw(배경 `--canvas-bg`로 칠해 줌). `height`에 함수 `(w)=>px`도 가능.
- `LD.chart(ctx, box|null, {x:[a,b], y:[a,b], logX, logY, xLabel, yLabel, series:[{data:[[x,y]],color,width,dash,fill,label}], vlines, hlines, points, bands, hbands, legend, hover, xFmt, yFmt, after})` → `{X,Y,invX,invY,box}`. 축 이름·범례·값 글자는 `LD.text` 서식(첨자 `_{}`, 지수 `^{}`)을 따른다.
- `LD.text(ctx, str, x, y, {size, weight, color, align, baseline, halo, font})`, `LD.textWidth`, `LD.wrapText`, `LD.badge`, `LD.endLabels`, `LD.arrow(ctx,x0,y0,x1,y1,{color,width,head,dash,both})`, `LD.rrect`, `LD.matRect(ctx,x,y,w,h,'ingan')`.
- `LD.loop(el, (dt,t)=>{})` 화면에 보일 때만 도는 rAF 루프 `{start,stop,toggle,running}`. `LD.approach(x, target, dt, tau)`, `LD.ease`.
- `LD.range(id, fmt, onInput)` → getter `get()`, `get.set(v)`. `LD.seg(id, onChange)` → getter. `LD.stat(id, html)`. `LD.pointer`, `LD.drag`, `LD.tip`(캔버스 툴팁).
- `LD.palette()` 테마 색(`bg text dim faint grid axis border surface accent accent2 ok warn bad red green blue series[]` + 색 코드 `light elec heat rad srh auger leak qw phos optic` + 밴드 `e h ec ev ef`), `LD.color('accent')`, `LD.alpha(c,a)`, `LD.mix(a,b,t)`, `LD.onTheme(cb)`, `LD.isDark()`.
- `LD.randn()`, `LD.poisson(λ)`, `LD.rng(seed)`, `LD.fmt(x, digits)`, `LD.si(x,'W')`, `LD.num(x)`, `LD.clamp/lerp/map`, `LD.erf/erfc`, `LD.debounce`, `LD.C = {h,c,q,k,eps0,hbar,me}`, `LD.kB`(eV/K).
- `LD.three(el, {camera:[x,y,z], target:[x,y,z], fov, autoRotate, minDistance, maxDistance})` → `T = {THREE, scene, camera, renderer, controls, onFrame(cb), label(html, Vector3|[x,y,z]), material(color, opts)}`. 조명/리사이즈/화면밖 정지 포함. 라벨의 `L.obj = mesh`로 두면 로컬 좌표를 따라감.
- `LD.led.*`: 위의 "공통 LED 모델".

정확한 시그니처는 `js/common.js`를 직접 읽어 확인한다.

## 장별 회귀 스크립트
장마다 `led/scripts/<장>-sims.cjs`를 둔다(루트 `npm test`가 `tools/book-regressions.cjs`로 모두 실행한다). 시뮬레이터의 계산 부분은 장 스크립트 안에서 `/* model:<이름> */ ... /* /model:<이름> */` 블록으로 감싸고(DOM·`LD.` 그림 함수 없이, `LD.led.*`만 써서), 회귀 스크립트가 그 블록을 잘라 실행한다:
```js
#!/usr/bin/env node
/* 8장 효율 저하(chapters/droop.html) 시뮬레이터 회귀 검사. 외부 패키지 없음. */
"use strict";
const assert = require("assert");
const { models } = require("./core-sims.cjs");
const { M } = models("droop", ["leak", "size"], ["leakIQE", "chipSize"]);
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v} vs ${t}`);
near(M.leakIQE(43.75), 0.70, 0.01, "본문·LX 노트가 인용하는 값");
for (const J of [0, 1e-6, 1e4]) ok(Number.isFinite(M.leakIQE(J)), "극단 입력 J=" + J);
console.log(`droop-sims: ${n} checks passed`);
```
본문·LX 노트·해볼 것·퀴즈가 인용하는 수치는 모두 회귀 스크립트에서 확인하고, 입력 범위 양 끝(0, 최대, 음수가 될 수 있는 값)에서 NaN·무한대·범위를 벗어난 효율이 없는지 확인한다.

## 검사
- 장 하나: `node led/scripts/<장>-sims.cjs`, `node led/tools/katex-check.mjs led/chapters/<장>.html`, `node tools/check.cjs 2>&1 | grep "led/chapters/<장>"`(메타데이터·링크·스크립트 문법·id 중복·장별 최소 개수 경고).
- 브라우저(로컬 전용, Playwright): `node tools/browser-check.cjs --offline led/chapters/<장>.html`, 모바일 `node tools/browser-check.cjs --offline --mobile led/chapters/<장>.html`. 콘솔 오류 0, 모바일 가로 넘침 0이어야 한다.
- 전체: 저장소 루트에서 `npm test`와 `npm run build`(KaTeX 렌더링).
