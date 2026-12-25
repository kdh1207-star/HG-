"""장면 파일 도구. 그림과 숫자(JSON)를 편집기가 여는 .js 하나로 묶거나, 다시 풀어냅니다.

  python3 scene.py grid   그림.png            그림 위에 0~1 눈금을 그린 확인용 그림을 만든다 (핀 자리 읽기)
  python3 scene.py pack   장면.json [rina.js]  JSON과 그림들을 묶는다
  python3 scene.py unpack rina.js  폴더        .js를 JSON과 그림 파일로 푼다
  python3 scene.py cut    그림.png 자리.json   그림을 조각으로 오려 내고 빈자리를 메운다
  python3 scene.py preview rina.js 편집기.html  움직이는 모습을 여러 장면으로 찍어 한 장에 모은다 (playwright 필요)

필요: pip install pillow"""
import base64, io, json, math, mimetypes, os, pathlib, re, struct, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

W, H = 1280, 548
GUESTS = ["rina", "dokyung", "miran", "seonju", "jaeha", "ian"]
KINDS = {"fix", "move", "soft"}
NUM = dict(x=(-2000, 3000), y=(-2000, 3000), px=(-5, 5), py=(-5, 5), w=(4, 4000), tall=(.1, 4), r=(-360, 360), a=(0, 1),
           mx=(-1000, 1000), my=(-1000, 1000), rot=(-360, 360), lag=(0, 1.5), br=(0, 20), gx=(-1, 1), gy=(-1, 1), fa=(-1, 1),
           wob=(0, 4), hz=(.8, 6), dur=(0, 1), vol=(0, 1.5), va=(0, 1), vb=(0, 1),
           tx=(-1, 2), ty=(-1, 2), ex=(-1, 2), ey=(-1, 2), ga=(-360, 360), near=(5, 400), gw=(5, 400), hard=(0, 220),
           give=(0, 60), deep=(10, 500), side=(0, 1), pull=(0, 200), dim=(0, 1), js=(.005, .2), den=(8, 90))
FLAGS = {"mix", "out", "hide", "hid", "rig"}
DRIVES = {"far", "up", "dn", "lf", "rt", "x", "y", "speed", "heat", "time", "gate", "press", "in"}
OTHER = {"id", "name", "images", "box", "fit", "up", "clip", "to", "drive", "pins", "paint", "mouth", "soft", "cut", "bs", "wt", "sp", "side"}
TRACKS = {"breath", "heat", "speed", "gate"}
K, REACH = 48, .5  # 모양 손보기의 칸 수와 가장 멀리 미는 거리. src/rig.js와 같아야 합니다
is_num = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)


def box(w=260, h=90):
    """진짜 그림이 오기 전에 쓰는 빨간 네모. 편집기의 임시 상자와 같습니다."""
    im = Image.new("RGB", (max(12, round(w)), max(12, round(h))), "#d5382c")
    ImageDraw.Draw(im).rectangle((0, 0, im.width - 1, im.height - 1), outline="#5e120c", width=max(2, min(6, min(im.size) // 6)))
    b = io.BytesIO()
    im.save(b, "PNG")
    return "data:image/png;base64," + base64.b64encode(b.getvalue()).decode()


def smooth(d, start):
    e = max(0, (d - start) / (1 - start))
    return 1 - e * e * (3 - 2 * e) if d < 1 else 0


def paint(spots, ratio, name, bad):
    """붓으로 칠한 출렁일 곳. 편집기의 48x48 칸으로 바꿉니다. 떨어진 곳은 따로 출렁입니다."""
    n, a = 48, bytearray(48 * 48)
    for i, p in enumerate(spots, 1):
        if not all(is_num(p.get(k)) for k in "uvr") or not (0 <= p["u"] <= 1 and 0 <= p["v"] <= 1 and .02 <= p["r"] <= .8 and 0 < p.get("s", 1) <= 1):
            bad.append(f"{name}: {i}번째 paint는 u, v 0~1, r 0.02~0.8, s 0~1이어야 합니다: {p}")
            continue
        for y in range(n):
            for x in range(n):
                d = math.hypot(((x + .5) / n - p["u"]) * ratio, (y + .5) / n - p["v"]) / p["r"]
                a[y * n + x] = max(a[y * n + x], round(255 * p.get("s", 1) * smooth(d, .3)))
    return base64.b64encode(bytes(a)).decode() if any(a) else None


def sculpt(spots, ratio, where, bad):
    """모양 손보기. [{"u","v","r","dx","dy"}] 자리(그림 안 0~1)를 dx, dy(그림 높이의 비율)만큼 밉니다."""
    a = [0.0] * (K * K * 2)
    for p in spots:
        if not all(is_num(p.get(k)) for k in ("u", "v", "r", "dx", "dy")) or p["r"] <= 0:
            bad.append(f"{where}: 밀기는 u, v, r, dx, dy 숫자가 모두 있어야 합니다: {p}")
            continue
        for i in range(K * K):
            d = math.hypot(((i % K + .5) / K - p["u"]) * ratio, (i // K + .5) / K - p["v"]) / p["r"]
            if d < 1:
                a[i * 2] += p["dx"] * (1 - d * d) ** 2
                a[i * 2 + 1] += p["dy"] * (1 - d * d) ** 2
    return base64.b64encode(struct.pack(f"<{len(a)}h", *(round(max(-1, min(1, v / REACH)) * 32767) for v in a))).decode()


def skeleton(d, layers, sizes, bad):
    """뼈와 자세표. from/to는 on 조각의 그림 안 0~1, 또는 x y a len을 장면 좌표로 바로 적습니다."""
    by, bones, ids = {l["id"]: l for l in layers}, [], {b.get("id") for b in d.get("bones", [])}
    for n, b in enumerate(d.get("bones", []), 1):
        name = b.get("name") or b.get("id") or f"뼈 {n}"
        b = {**b, "name": name}
        if not isinstance(b.get("id"), str):
            bad.append(f"뼈 {name}: id가 필요합니다")
        if "from" in b or "to" in b:
            l = by.get(b.pop("on", None)) or next((q for q in layers if q.get("rig")), None)
            p, q = b.pop("from", None), b.pop("to", None)
            if not l or not all(isinstance(v, list) and len(v) == 2 and all(map(is_num, v)) for v in (p, q)):
                bad.append(f"뼈 {name}: from과 to는 [u, v]이고, on은 rig가 true인 조각의 id여야 합니다")
                continue
            w, t = l.get("w", 300), math.radians(l.get("r", 0))
            h = w * sizes[l["id"]] * l.get("tall", 1)
            def at(uv):
                x, y = (uv[0] - l.get("px", .5)) * w, (uv[1] - l.get("py", .5)) * h
                return l.get("x", 640) + x * math.cos(t) - y * math.sin(t), l.get("y", 274) + x * math.sin(t) + y * math.cos(t)
            (x0, y0), (x1, y1) = at(p), at(q)
            b |= {"x": round(x0, 2), "y": round(y0, 2), "a": round(math.degrees(math.atan2(y1 - y0, x1 - x0)), 2), "len": round(math.hypot(x1 - x0, y1 - y0), 2)}
        for k, (lo, hi) in dict(x=(-4000, 4000), y=(-4000, 4000), a=(-3600, 3600), len=(2, 3000)).items():
            if not is_num(b.get(k)) or not lo <= b[k] <= hi:
                bad.append(f"뼈 {name}: from과 to를 적거나, {k}를 {lo}~{hi} 숫자로 적어야 합니다")
        for k, v, lo, hi in (("hz", 0, 0, 8), ("dur", .35, 0, 1), ("sw", 1, 0, 3)):
            if not is_num(b.setdefault(k, v)) or not lo <= b[k] <= hi:
                bad.append(f"뼈 {name}: {k}는 {lo}~{hi} 사이여야 합니다: {b[k]}")
        b.setdefault("up", None)
        if b["up"] and (b["up"] not in ids or b["up"] == b.get("id")):
            bad.append(f"뼈 {name}: up이 가리키는 뼈가 없습니다: {b['up']}")
        extra = set(b) - {"id", "name", "x", "y", "a", "len", "up", "hz", "dur", "sw"}
        if extra:
            bad.append(f"뼈 {name}: 모르는 항목입니다: {', '.join(sorted(extra))}")
        bones.append(b)
    keys = {}
    for k, q in d.get("keys", {}).items():
        if k not in TRACKS and not re.fullmatch(r"(-1|0|1),(-1|0|1)", k):
            bad.append(f"자세 {k}: 이름은 '1,0' 꼴이거나 {', '.join(sorted(TRACKS))}여야 합니다")
        o = keys[k] = {"b": {}, "m": {}}
        for i, v in q.get("b", {}).items():
            v = [v, 0, 0] if is_num(v) else v
            if i not in ids or not (isinstance(v, list) and len(v) == 3 and all(map(is_num, v))):
                bad.append(f"자세 {k}: {i}는 있는 뼈의 id여야 하고, 값은 각도 또는 [각도, 가로, 세로]여야 합니다: {v}")
            o["b"][i] = v
        for i, v in q.get("m", {}).items():
            if i not in by:
                bad.append(f"자세 {k}: m에 적은 조각이 없습니다: {i}")
            else:
                o["m"][i] = v if isinstance(v, str) else sculpt(v, 1 / sizes[i] / by[i].get("tall", 1), f"자세 {k}", bad)
    for l in layers:
        if l.get("sp") and l["sp"] not in d.get("slits", {}):
            bad.append(f"{l['name']}: sp가 가리키는 가르기가 slits에 없습니다. 가르기는 편집기에서 합니다")
        for i in l.get("bs") or []:
            if i not in ids:
                bad.append(f"{l['name']}: bs에 적은 뼈가 없습니다: {i}")
    if len(ids) < len(d.get("bones", [])):
        bad.append("id가 겹치는 뼈가 있습니다")
    return ({"bones": bones} if bones else {}) | ({"keys": keys} if keys else {}) | ({"slits": d["slits"]} if d.get("slits") else {})


def hook(l, o, sizes):
    """끝점, 입구, 방향을 적지 않았을 때 편집기처럼 짐작합니다."""
    def middle(q):
        w, h = q.get("w", 300), q.get("w", 300) * q.get("tall", 1) * sizes[q["id"]]
        t, x, y = math.radians(q.get("r", 0)), (.5 - q.get("px", .5)) * w, (.5 - q.get("py", .5)) * h
        return q.get("x", 640) + x * math.cos(t) - y * math.sin(t), q.get("y", 274) + x * math.sin(t) + y * math.cos(t), w, h
    (ax, ay, w, h), (bx, by, _, _) = middle(l), middle(o)
    if "ga" not in l:
        l["ga"] = round(math.degrees(math.atan2(by - ay, bx - ax)), 1)
    q = math.radians(l["ga"] - l.get("r", 0))
    z = min(w / 2 / max(.001, abs(math.cos(q))), h / 2 / max(.001, abs(math.sin(q))))
    l.setdefault("tx", round(.5 + math.cos(q) * z / w, 4))
    l.setdefault("ty", round(.5 + math.sin(q) * z / h, 4))
    if l.get("mouth") and "ex" not in l and "ey" not in l:
        l["ex"], l["ey"] = (round(sum(m[i] for m in l["mouth"]) / len(l["mouth"]), 4) for i in (0, 1))


def pack(src, out=None):
    src = pathlib.Path(src)
    d = json.loads(src.read_text("utf-8"))
    bad, layers = [], []
    gid = d.get("guest", "rina")
    if gid not in GUESTS:
        bad.append(f"guest는 {', '.join(GUESTS)} 중 하나여야 합니다: {gid}")
    for n, l in enumerate(d["layers"], 1):
        l.setdefault("id", f"c{n}")
        l.setdefault("name", f"{n}번째 조각")
    ids = {l["id"] for l in d["layers"]}
    if len(ids) < len(d["layers"]):
        bad.append("id가 겹치는 조각이 있습니다")
    sizes = {}
    for l in d["layers"]:
        l, name, size, imgs = dict(l), l["name"], None, []
        files, tmp = l.pop("images", []), l.pop("box", None)
        if tmp and not files: # true 또는 [너비, 높이]
            size = (260, 90) if tmp is True else tmp
            if not (isinstance(size, (list, tuple)) and len(size) == 2 and all(is_num(v) and 4 <= v <= 1280 for v in size)):
                bad.append(f"{name}: box는 true 또는 [너비, 높이]여야 합니다: {tmp}")
                size = (260, 90)
            imgs.append(box(*size))
            l.setdefault("w", size[0])
            l.setdefault("mx", 250)
            l.setdefault("my", 250)
        elif not files:
            bad.append(f"{name}: images에 그림을 적거나, 임시 상자면 box를 true로 적어야 합니다")
        for f in files:
            p = src.parent / f
            if not p.exists():
                bad.append(f"{name}: 그림이 없습니다: {f}")
                continue
            b = p.read_bytes()
            size = size or Image.open(io.BytesIO(b)).size
            mime = mimetypes.guess_type(p.name)[0] or "image/png"
            imgs.append(f"data:{mime};base64," + base64.b64encode(b).decode())
        extra = set(l) - set(NUM) - FLAGS - OTHER
        if extra:
            bad.append(f"{name}: 모르는 항목입니다(철자를 확인하세요): {', '.join(sorted(extra))}")
        sizes[l["id"]] = size[1] / size[0] if size else 1
        l["imgs"] = imgs
        if l.pop("fit", None) == "height" and size:
            l["w"] = round(H * size[0] / size[1], 2)
            # 축을 옮겨도 그림은 제자리에 있게
            l.setdefault("x", round(W / 2 + (l.get("px", .5) - .5) * l["w"], 2))
            l.setdefault("y", round(H / 2 + (l.get("py", .5) - .5) * H * l.get("tall", 1), 2))
        for k, (a, b) in NUM.items():
            if k in l and not (is_num(l[k]) and a <= l[k] <= b):
                bad.append(f"{name}: {k}는 {a}~{b} 사이여야 합니다: {l[k]}")
        for k in FLAGS & set(l):
            if not isinstance(l[k], bool):
                bad.append(f"{name}: {k}는 true 또는 false여야 합니다: {l[k]}")
        if l.get("drive", "far") not in DRIVES:
            bad.append(f"{name}: drive는 {', '.join(sorted(DRIVES))} 중 하나여야 합니다: {l['drive']}")
        if l.get("va", 0) >= l.get("vb", 1):
            bad.append(f"{name}: va는 vb보다 작아야 합니다")
        m = l.get("mouth")
        if m is not None and not (isinstance(m, list) and 3 <= len(m) < 200 and all(isinstance(q, list) and len(q) == 2 and all(map(is_num, q)) for q in m)):
            bad.append(f"{name}: mouth는 [[u, v], ...] 점 3개 이상이어야 합니다")
            l["mouth"] = None
        spots = l.pop("paint", None)
        if spots:
            l["soft"] = paint(spots, 1 / sizes[l["id"]] / l.get("tall", 1), name, bad)
        for k in ("up", "clip", "to"):
            if l.get(k) == l["id"]:
                bad.append(f"{name}: {k}에 자기 자신을 적을 수 없습니다")
            if l.get(k) and l[k] not in ids:
                bad.append(f"{name}: {k}가 가리키는 조각이 없습니다: {l[k]}")
        pins = []
        for i, p in enumerate(l.get("pins") or [], 1):
            q = {k: p.get(k, 0) for k in ("u", "v", "k", "s", "r", "g")}
            w = f"{name}의 {i}번째 핀"
            if q["k"] not in KINDS:
                bad.append(f"{w}: k는 fix, move, soft 중 하나여야 합니다: {q['k']}")
            if not all(is_num(p.get(a)) and 0 <= p[a] <= 1 for a in "uv"):
                bad.append(f"{w}: u와 v는 0~1이어야 합니다: {p.get('u')}, {p.get('v')}")
            if not (is_num(q["s"]) and 0 <= q["s"] <= 100):
                bad.append(f"{w}: s는 0~100이어야 합니다: {q['s']}")
            if q["k"] == "soft" and not (is_num(q["r"]) and .02 <= q["r"] <= .6):
                bad.append(f"{w}: 말랑 핀의 r은 0.02~0.6이어야 합니다: {q['r']}")
            pins.append(q)
        if sum(p["k"] != "soft" for p in pins) > 14:
            bad.append(f"{name}: 고정과 움직임 핀은 합쳐서 14개까지입니다")
        if sum(p["k"] == "soft" for p in pins) > 4:
            bad.append(f"{name}: 말랑 핀은 4개까지입니다")
        l["pins"] = pins or None
        layers.append(l)
    by = {l["id"]: l for l in layers}
    for l in layers:
        seen, q = set(), l
        while q and q["id"] not in seen:
            seen.add(q["id"])
            q = by.get(q.get("up"))
        if q:
            bad.append(f"{l['name']}: up이 서로 물려 있습니다")
    for l in [] if bad else layers:
        if l.get("to"):
            hook(l, by[l["to"]], sizes)
    rig = {} if bad else skeleton(d, layers, sizes, bad)
    if bad:
        sys.exit("고칠 곳이 있습니다.\n- " + "\n- ".join(bad))
    out = pathlib.Path(out or src.with_name(gid + ".js"))
    body = json.dumps({"v": 1, "layers": layers, **rig}, ensure_ascii=False)
    out.write_text(f"Stage.arrive({json.dumps(gid)},{body});\n", "utf-8")
    print(f"{out} ({out.stat().st_size // 1024}KB), 조각 {len(layers)}개")


def unpack(src, folder):
    t = pathlib.Path(src).read_text("utf-8")
    f = pathlib.Path(folder)
    f.mkdir(parents=True, exist_ok=True)
    gid = re.match(r'\s*Stage\.arrive\("([a-z]+)"', t)
    d = json.loads(t[t.index("{"):t.rindex("}") + 1])
    out = {"guest": gid[1] if gid else "rina", "layers": []}
    out |= {k: d[k] for k in ("bones", "keys", "slits") if d.get(k)}
    for n, l in enumerate(d["layers"], 1):
        names = []
        for i, u in enumerate(l.pop("imgs"), 1):
            m = re.match(r"data:image/(\w+);base64,(.*)", u, re.S)
            names.append(f"{n:02d}_{i}.{m[1]}")
            (f / names[-1]).write_bytes(base64.b64decode(m[2]))
        rest = {k: v for k, v in l.items() if v is not None and k not in ("id", "name")}
        out["layers"].append({"id": l["id"], "name": l["name"], "images": names, **rest})
    (f / "scene.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), "utf-8")
    print(f"{f / 'scene.json'}, 그림 {sum(len(l['images']) for l in out['layers'])}장")


def cut(src, plan):
    """자리.json: {"조각이름": {"shape": [[u, v], ...], "grow": 0, "soft": 1, "fill": 0.06}, ...} 앞에 있는 것부터 적습니다.
    조각마다 원래 그림판 크기 그대로 저장하므로, 모두 fit: height로 놓으면 자리가 맞습니다."""
    src = pathlib.Path(src)
    im = Image.open(src).convert("RGBA")
    W0, H0 = im.size
    for name, c in json.loads(pathlib.Path(plan).read_text("utf-8")).items():
        big = Image.new("L", (W0 * 2, H0 * 2), 0)
        ImageDraw.Draw(big).polygon([(u * W0 * 2, v * H0 * 2) for u, v in c["shape"]], fill=255)
        mask = big.resize((W0, H0), Image.LANCZOS)
        g = round(c.get("grow", 0))
        if g:
            mask = mask.filter((ImageFilter.MaxFilter if g > 0 else ImageFilter.MinFilter)(abs(g) * 2 + 1))
        edge = mask.filter(ImageFilter.GaussianBlur(c.get("soft", 1)))
        part = im.copy()
        part.putalpha(ImageChops.multiply(im.getchannel("A"), edge))
        out = src.with_name(f"{src.stem}_{name}.png")
        part.save(out)
        print(out)
        # 빈자리는 둘레 색으로: 점점 작게 줄인 그림에서 색을 얻어 옵니다
        hole = mask.filter(ImageFilter.MaxFilter(max(1, W0 // 500) * 2 + 1))
        alpha, left = im.getchannel("A"), im.copy()
        left.putalpha(ImageChops.multiply(alpha, ImageChops.invert(hole)))
        steps = [left]
        while max(steps[-1].size) > 2:
            q = steps[-1]
            q = q.resize((max(1, q.width // 2), max(1, q.height // 2)), Image.BOX)
            q.putalpha(q.getchannel("A").point(lambda v: min(255, v * 4)))
            steps.append(q)
        back = steps.pop()
        while steps:
            q = steps.pop()
            back = back.resize(q.size, Image.BICUBIC)
            back.alpha_composite(q)
        # 이음새 근처만 메웁니다. 전부 메우면 조각이 움직일 때 뒤에 허연 자국이 보입니다
        near = c.get("fill", .06)
        if near:
            z = max(1, H0 // 400)
            seam = left.getchannel("A").resize((max(1, W0 // z), max(1, H0 // z)), Image.BOX).filter(ImageFilter.MaxFilter(max(1, round(H0 * near / z)) * 2 + 1))
            reach = seam.resize((W0, H0), Image.BICUBIC).filter(ImageFilter.GaussianBlur(z / 2)).point(lambda v: max(0, min(255, (v - 96) * 4)))
            back.putalpha(ImageChops.multiply(alpha, reach))
            im = back
        else:
            im = left
    out = src.with_name(f"{src.stem}_남은것.png")
    im.save(out)
    print(out)


def preview(src, editor, out=None):
    """가만히, 네 방향 끝, 갑자기 멈춘 뒤를 찍습니다. 계산은 편집기와 같은 코드가 합니다."""
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        sys.exit("미리보기에는 playwright가 필요합니다: pip install playwright && playwright install chromium\n없으면 이 단계를 건너뛰고, 편집기에서 직접 확인하세요.")
    src = pathlib.Path(src)
    t = src.read_text("utf-8")
    out = pathlib.Path(out or src.with_suffix(".png"))
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get("SCENE_CHROME"))  # 이미 있는 크롬을 쓰려면 SCENE_CHROME에 경로
        g = b.new_page()
        g.goto(pathlib.Path(editor).resolve().as_uri())
        data = g.evaluate("""async t => { const pk = Stage.text2pack(t); await Promise.all(pk.layers.flatMap(l => l.imgs).map(u => Stage.img(u).decode()));
          const shots = [['가만히', 0, 0], ['왼쪽 끝', -1, 0], ['오른쪽 끝', 1, 0], ['위 끝', 0, 1], ['아래 끝', 0, -1], ['가운데로 돌아온 직후', 0, 0, 7], ['멈춘 뒤 1초', 0, 0, 60]], c = document.createElement('canvas'); c.width = 1280; c.height = 548 * 2;
          const x = c.getContext('2d'), one = document.createElement('canvas'); one.width = 1280; one.height = 548; const g = one.getContext('2d'), tiny = document.createElement('canvas').getContext('2d'), s = {x: .5, y: .5, vx: 0, vy: 0, tx: .5, ty: .5, lag: .5, lagv: 0, lagy: .5, lagyv: 0, trustV: 60}; let T = 1;
          const step = () => { Stage.follow(s, 2200); T += 1 / 60; tiny.setTransform(.08, 0, 0, .08, 0, 0); Stage.draw(tiny, pk, s, T) }; // 중간은 작게 계산하고 찍을 때만 크게
          x.fillStyle = '#222'; x.fillRect(0, 0, c.width, c.height); shots.forEach(([n, X, Y, k], i) => { if (i == 5) { s.tx = 1; for (let q = 0; q < 40; q++) step() } s.tx = .5 + X / 2; s.ty = .5 + Y / 2;
            for (let q = 0; q < (k || 60); q++) step(); g.fillStyle = '#4a4a4a'; g.fillRect(0, 0, 1280, 548); T += 1e-4; Stage.draw(g, pk, s, T);
            const px = (i % 3) * 427, py = Math.floor(i / 3) * 215; x.drawImage(one, px, py + 26, 422, 181); x.fillStyle = '#ffe08a'; x.font = '17px sans-serif'; x.fillText(n, px + 6, py + 19) }); return c.toDataURL() }""", t)
        b.close()
    im = Image.open(io.BytesIO(base64.b64decode(data.split(",")[1])))
    im.crop((0, 0, 1280, 645)).save(out)
    print(out)


def grid(src):
    src = pathlib.Path(src)
    im = Image.open(src).convert("RGBA")
    bg = Image.new("RGBA", im.size, (120, 120, 120, 255))
    bg.alpha_composite(im)
    z = 1000 / max(bg.size)
    bg = bg.resize((round(bg.width * z), round(bg.height * z))).convert("RGB")
    d = ImageDraw.Draw(bg)
    for i in range(1, 20):
        big = i % 2 == 0
        color, width = ((255, 220, 0), 2) if big else ((90, 200, 255), 1)
        x, y = bg.width * i / 20, bg.height * i / 20
        d.line((x, 0, x, bg.height), color, width)
        d.line((0, y, bg.width, y), color, width)
    font = ImageFont.load_default(22)
    for i in range(1, 10): # 숫자는 선 위에 바탕을 깔고 크게
        for t, x, y in ((f"u.{i}", bg.width * i / 10, 14), (f"v.{i}", 26, bg.height * i / 10)):
            a, b, c, e = d.textbbox((x, y), t, font, anchor="mm")
            d.rectangle((a - 4, b - 3, c + 4, e + 3), (20, 20, 20))
            d.text((x, y), t, (255, 235, 120), font, anchor="mm")
    out = src.with_name(src.stem + "_grid.png")
    bg.save(out)
    print(out)


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) in (2, 3) and a[0] == "pack":
        pack(*a[1:])
    elif len(a) == 3 and a[0] == "unpack":
        unpack(*a[1:])
    elif len(a) == 2 and a[0] == "grid":
        grid(a[1])
    elif len(a) == 3 and a[0] == "cut":
        cut(*a[1:])
    elif len(a) in (3, 4) and a[0] == "preview":
        preview(*a[1:])
    else:
        sys.exit(__doc__)
