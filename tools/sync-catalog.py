#!/usr/bin/env python3
"""Regenerate catalog.js (the SemiBooks shelf on the home page) and catalog.json (for books.euiyun.com).

Usage: python3 tools/sync-catalog.py [path/to/books/data/books.json]
Default source: migration/books.json. An external portal catalog is optional.
InfraBook, CMPBook, ThinFilmBook, PlasmaBook, PowerBook, GPUBook and LEDBook metadata live in LOCAL below. Chapter and simulator counts come from the sources.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "migration" / "books.json"

# 서가 순서와 semi.euiyun.com/{slug}/ 경로
ORDER = [
    ("devicebook", "device"), ("digitalbook", "digital"), ("designbook", "design"), ("socbook", "soc"), ("gpubook", "gpu"),
    ("analogbook", "analog"), ("processbook", "process"), ("lithobook", "litho"), ("etchbook", "etch"), ("thinfilmbook", "thinfilm"), ("plasmabook", "plasma"), ("cmpbook", "cmp"),
    ("dopingbook", "doping"), ("yieldbook", "yield"), ("failurebook", "failure"), ("tcadbook", "tcad"),
    ("infrabook", "infra"),
    ("packagingbook", "packaging"), ("testbook", "test"), ("memorybook", "memory"), ("opticsbook", "optics"),
    ("sensorbook", "sensor"), ("displaybook", "display"), ("ledbook", "led"), ("powerbook", "power"), ("chipindustrybook", "industry"),
]

# 이 저장소 안에 있는 책 (포털 목록에 아직 없거나, 이 저장소가 원본인 책)
LOCAL = {
    "infrabook": {
        "id": "infrabook", "code": "INF", "title": "InfraBook", "subtitle": "반도체 인프라 교과서",
        "headline": "팹을 움직이는 보이지 않는 공장",
        "description": "클린룸과 공조, 초순수, 가스·케미컬 공급, 배기·스크러버, 폐수와 물 재이용, 전력과 전력 품질, 냉동·냉각수, 진동, 물류 자동화, 가스 안전, 운영 신뢰성, 에너지·탄소, 팹 건설까지. 가상 기준 팹 FAB-E의 숫자로 직접 계산하며 배우는 반도체 인프라 교과서.",
        "url": "infra/", "stage": "infra", "status": "published", "chapters": 18,
        "color": "#2f5f96", "colorDark": "#8db8ea",
        "topics": ["클린룸·공조", "초순수·폐수", "가스·케미컬", "배기·스크러버", "전력 품질", "냉동·냉각수", "진동·AMHS", "안전·신뢰성·탄소"],
        "motif": "fab",
    },
    "thinfilmbook": {
        "id": "thinfilmbook", "code": "FIL", "title": "ThinFilmBook", "subtitle": "반도체 산화·박막 증착 교과서",
        "headline": "원자 한 층씩, 막을 쌓는 기술",
        "description": "8대 공정 학습을 심화하는 산화·박막 편. 진공과 기체 수송, 열산화와 딜-그로브 모델, 계면과 열 예산, 핵생성과 성장 모드, PVD·CVD·ALD의 반응과 수송, 포화, 피복성과 갭필, 균일도, 막질과 계측까지. 가상 기준 장비 TF-300의 온도·압력·유량·펄스 조건으로 직접 막을 키워 보며 배우는 반도체 산화·박막 증착 교과서.",
        "url": "thinfilm/", "stage": "process", "status": "published", "chapters": 18,
        "color": "#8c4a15", "colorDark": "#e7a36a",
        "topics": ["열산화·딜-그로브", "열 예산·RTP", "핵생성·성장 모드", "증발·스퍼터링", "CVD 반응과 수송", "ALD 반응과 포화", "피복성·균일도", "막질·계측"],
        "motif": "film",
    },
    "plasmabook": {
        "id": "plasmabook", "code": "PLS", "title": "PlasmaBook", "subtitle": "플라즈마공학 교과서",
        "headline": "전자가 기체를 깨우는 기술",
        "description": "식각·증착 공정의 엔진인 저온 플라즈마를 깊이 다루는 편. 데바이 차폐와 충돌, 전자 에너지 분포, 방전 개시와 시스, 전역 모델, CCP·ICP와 RF 정합, 펄스 플라즈마, 래디컬 화학과 표면 손상, 탐침·분광 진단과 PIC 모델링까지. 가상 기준 장비 PL-300의 압력·전력·주파수·바이어스 손잡이로 직접 플라즈마를 켜 보며 배우는 플라즈마공학 교과서.",
        "url": "plasma/", "stage": "process", "status": "published", "chapters": 18,
        "color": "#862e9c", "colorDark": "#da77f2",
        "topics": ["데바이 차폐·준중성", "충돌·EEDF", "방전·시스", "전역 모델", "CCP·ICP", "RF 정합·펄스", "래디컬·표면 상호작용", "탐침·OES·PIC"],
        "motif": "plasma",
    },
    "powerbook": {
        "id": "powerbook", "code": "PWR", "title": "PowerBook", "subtitle": "전력 반도체 교과서",
        "headline": "전기를 다루는 반도체",
        "description": "Si, SiC, GaN. 전기를 바꾸는 스위치를 재료와 항복 전압에서 시스템까지 다루는 편. 드리프트층과 에지 종단, PiN·쇼트키 다이오드, 전력 MOSFET·슈퍼정션·IGBT, SiC MOSFET과 GaN HEMT, 스위칭 손실과 게이트 구동, DC-DC·PFC·인버터 PWM, 열 설계와 모듈 패키징, 신뢰성과 수명까지. 가상 기준 플랫폼 PW-800의 800 V 전기차 인버터를 직접 스위칭해 보며 배우는 전력 반도체 교과서.",
        "url": "power/", "stage": "device", "status": "published", "chapters": 18,
        "color": "#d9480f", "colorDark": "#ff8a4c",
        "topics": ["밴드갭·임계 전계", "항복·드리프트층", "다이오드·MOSFET·IGBT", "SiC·GaN", "스위칭 손실", "게이트 구동", "컨버터·인버터 PWM", "열·패키징·신뢰성"],
        "motif": "power",
    },
    "gpubook": {
        "id": "gpubook", "code": "GPU", "title": "GPUBook", "subtitle": "GPU 칩 설계 교과서",
        "headline": "GPU 칩은 왜 이렇게 생겼나",
        "description": "연산 유닛, HBM, 패키징까지. GPU를 프로그래밍 대상이 아니라 칩으로 다루는 편. CPU와 다른 면적 배분, 워프 스케줄러와 레지스터 파일, 텐서 코어와 수 표현, 온칩 SRAM과 루프라인, HBM 대역폭, 다이 크기·수율·칩렛, 2.5D 인터포저, 전력 공급과 발열, 칩간 링크까지. 가상 기준 칩 GX-1의 면적·대역폭·전력·원가 예산을 직접 바꿔 보며 배우는 GPU 칩 설계 교과서.",
        "url": "gpu/", "stage": "design", "status": "published", "chapters": 17,
        "color": "#2b8a3e", "colorDark": "#69db7c",
        "topics": ["CPU vs GPU 면적", "SM·워프 스케줄러", "텐서 코어·수 표현", "온칩 SRAM·루프라인", "HBM 대역폭", "다이·수율·칩렛", "2.5D 패키징", "전력·발열·링크"],
        "motif": "gpu",
    },
    "ledbook": {
        "id": "ledbook", "code": "LED", "title": "LEDBook", "subtitle": "LED 교과서",
        "headline": "전기가 빛이 되기까지",
        "description": "p-n 접합에서 형광체·패키지·드라이버까지. 빛을 내는 반도체를 소자 물리부터 조명 제품까지 다루는 편. 캐리어 주입과 재결합, InGaN 양자 우물과 MOCVD 에피, 효율 저하와 열, 광 추출과 칩 구조, 백색 형광체와 색, 패키지 열저항, 정전류 구동과 디밍, 수명, 마이크로 LED와 자외선·레이저까지. 가상 기준 소자 LX-1·LX-W의 전류·온도·형광체를 직접 바꿔 보며 배우는 LED 교과서.",
        "url": "led/", "stage": "device", "status": "published", "chapters": 18,
        "color": "#4c3ddb", "colorDark": "#a49bff",
        "topics": ["접합·재결합", "InGaN·양자 우물", "MOCVD 에피", "효율 저하", "광 추출·칩", "백색 형광체·색", "패키지·열·구동", "마이크로 LED·UV"],
        "motif": "led",
    },
    "cmpbook": {
        "id": "cmpbook", "code": "CMP", "title": "CMPBook", "subtitle": "반도체 CMP·세정 교과서",
        "headline": "갈아서 평평하게, 씻어서 깨끗하게",
        "description": "프레스턴 방정식과 운동학, 패드·컨디셔닝·슬러리, 마찰과 온도, 패턴 의존성과 디싱·이로전, 산화막·STI·구리·텅스텐 CMP, 종점 검출과 공정 제어, 결함, 세정의 기초와 CMP 후 세정, 하이브리드 본딩까지. 가상 기준 공정 CP-300으로 직접 깎고 씻어 보며 배우는 반도체 CMP·세정 교과서.",
        "url": "cmp/", "stage": "process", "status": "published", "chapters": 18,
        "color": "#0b7a75", "colorDark": "#63d2c6",
        "topics": ["프레스턴 방정식", "패드·컨디셔닝", "슬러리 화학", "디싱·이로전", "STI·구리 CMP", "종점 검출·R2R", "결함", "세정·건조"],
        "motif": "cmp",
    },
}

# 시뮬레이터 블록: class 목록에 sim이 있는 요소 (class="sim", class="sim fc" …)
SIM = re.compile(r'class="(?:[^"]*\s)?sim(?:\s[^"]*)?"')

KEYS = ["id", "code", "title", "subtitle", "headline", "description", "url", "stage", "status", "chapters", "simulators", "color", "colorDark", "topics", "motif"]


def main():
    portal = {b["id"]: b for b in json.loads(SOURCE.read_text(encoding="utf-8"))["books"]}
    shelf = []
    for book_id, slug in ORDER:
        src = LOCAL.get(book_id) or portal.get(book_id)
        if not src:
            print(f"skip: {book_id} not found", file=sys.stderr)
            continue
        entry = {k: src.get(k) for k in KEYS if src.get(k) is not None}
        entry["slug"] = slug
        entry["local"] = (ROOT / slug / "index.html").exists()
        if entry["local"]:
            entry["url"] = slug + "/"
            entry["chapters"] = len(list((ROOT / slug / "chapters").glob("*.html")))
        # 이 저장소에서 집필하는 책(book.json에 meta)은 시뮬레이터 수도 소스에서 센다.
        if entry["local"] and "meta" in json.loads((ROOT / slug / "book.json").read_text(encoding="utf-8")):
            entry["simulators"] = sum(len(SIM.findall(f.read_text(encoding="utf-8"))) for f in (ROOT / slug / "chapters").glob("*.html"))
        entry.setdefault("motif", "layers")
        shelf.append(entry)
    # 서가 지도는 book.json의 map에 있다. 묶음 하나가 stage 여러 개를 담을 수 있고(stages), 모든 책은 한 묶음에 든다.
    meta = json.loads((ROOT / "book.json").read_text(encoding="utf-8"))
    shelf_map = meta["map"]
    stages = [s for g in shelf_map["groups"] for s in g.get("stages", [g["id"]])]
    assert len(stages) == len(set(stages)), "A stage sits in two map groups"
    missing = [b["id"] for b in shelf if b["stage"] not in stages]
    assert not missing, f"Books without a map group: {missing}"
    ids = {b["id"] for b in shelf}
    for a, b, reason in shelf_map["links"]:
        assert a in ids and b in ids and a != b and reason.strip(), f"Bad map link: {a} → {b}"

    body = json.dumps(shelf, ensure_ascii=False, indent=1)
    shelf_info = {k: meta[k] for k in ("id", "title", "url")} | {"coverTitles": meta.get("coverTitles", {}), "readLink": meta.get("readLink", False)}
    out = ROOT / "catalog.js"
    out.write_text(
        "/* Generated by tools/sync-catalog.py from migration/books.json. Do not edit by hand.\n"
        "   Text: CC-BY-4.0 (see LICENSE.md). */\n"
        f"window.SEMI_BOOKS = {body};\n"
        f"window.SEMI_MAP = {json.dumps(shelf_map, ensure_ascii=False, indent=1)};\n"
        # shared/js/shelf.js(공통 파일)가 읽는 서가 설정
        f"window.SHELF = Object.assign({json.dumps(shelf_info, ensure_ascii=False, indent=1)}, {{ books: window.SEMI_BOOKS, map: window.SEMI_MAP }});\n",
        encoding="utf-8",
    )
    # books.euiyun.com(tools/sync-books.py)이 읽는 표준 카탈로그
    (ROOT / "catalog.json").write_text(json.dumps({
        "format": "euiyun-shelf/1",
        "shelf": {k: meta[k] for k in ("id", "title", "url", "field")},
        "map": shelf_map,
        "books": shelf,
    }, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {out.relative_to(ROOT)} and catalog.json ({len(shelf)} books)")


if __name__ == "__main__":
    main()
