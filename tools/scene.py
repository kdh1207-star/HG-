"""장면 파일 도구. 그림과 숫자(JSON)를 편집기가 여는 .js 하나로 묶거나, 다시 풀어냅니다.

  python3 scene.py grid   그림.png            그림 위에 0~1 눈금을 그린 확인용 그림을 만든다 (핀 자리 읽기)
  python3 scene.py pack   장면.json [rina.js]  JSON과 그림들을 묶는다
  python3 scene.py unpack rina.js  폴더        .js를 JSON과 그림 파일로 푼다

필요: pip install pillow"""
import base64, io, json, mimetypes, pathlib, re, sys
from PIL import Image, ImageDraw, ImageFont

W, H = 1280, 548
GUESTS = ["rina", "dokyung", "miran", "seonju", "jaeha", "ian"]
KINDS = {"fix", "move", "soft"}
NUM = dict(x=(-2000, 3000), y=(-2000, 3000), w=(4, 4000), tall=(.1, 4), a=(0, 1), lag=(0, 1.5), br=(0, 20),
           wob=(0, 4), hz=(.8, 6), dur=(0, 1), vol=(0, 1.5), va=(0, 1), vb=(0, 1))
is_num = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)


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
    for l in d["layers"]:
        l, name, size, imgs = dict(l), l["name"], None, []
        files = l.pop("images", [])
        if not files:
            bad.append(f"{name}: images에 그림을 적어야 합니다")
        for f in files:
            p = src.parent / f
            if not p.exists():
                bad.append(f"{name}: 그림이 없습니다: {f}")
                continue
            b = p.read_bytes()
            size = size or Image.open(io.BytesIO(b)).size
            mime = mimetypes.guess_type(p.name)[0] or "image/png"
            imgs.append(f"data:{mime};base64," + base64.b64encode(b).decode())
        l["imgs"] = imgs
        if l.pop("fit", None) == "height" and size:
            l["w"] = round(H * size[0] / size[1], 2)
            l.setdefault("x", W / 2)
            l.setdefault("y", H / 2)
        for k, (a, b) in NUM.items():
            if k in l and not (is_num(l[k]) and a <= l[k] <= b):
                bad.append(f"{name}: {k}는 {a}~{b} 사이여야 합니다: {l[k]}")
        for k in ("up", "clip", "to"):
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
    if bad:
        sys.exit("고칠 곳이 있습니다.\n- " + "\n- ".join(bad))
    out = pathlib.Path(out or src.with_name(gid + ".js"))
    body = json.dumps({"v": 1, "layers": layers}, ensure_ascii=False)
    out.write_text(f"Stage.arrive({json.dumps(gid)},{body});\n", "utf-8")
    print(f"{out} ({out.stat().st_size // 1024}KB), 조각 {len(layers)}개")


def unpack(src, folder):
    t = pathlib.Path(src).read_text("utf-8")
    f = pathlib.Path(folder)
    f.mkdir(parents=True, exist_ok=True)
    gid = re.match(r'\s*Stage\.arrive\("([a-z]+)"', t)
    out = {"guest": gid[1] if gid else "rina", "layers": []}
    for n, l in enumerate(json.loads(t[t.index("{"):t.rindex("}") + 1])["layers"], 1):
        names = []
        for i, u in enumerate(l.pop("imgs"), 1):
            m = re.match(r"data:image/(\w+);base64,(.*)", u, re.S)
            names.append(f"{n:02d}_{i}.{m[1]}")
            (f / names[-1]).write_bytes(base64.b64decode(m[2]))
        rest = {k: v for k, v in l.items() if v is not None and k not in ("id", "name")}
        out["layers"].append({"id": l["id"], "name": l["name"], "images": names, **rest})
    (f / "scene.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), "utf-8")
    print(f"{f / 'scene.json'}, 그림 {sum(len(l['images']) for l in out['layers'])}장")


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
    else:
        sys.exit(__doc__)
