"""src/를 파일 하나로 합쳐 dist/index.html과 itch.io용 dist/makcha.zip을 만든다. 필요: pip install fonttools brotli"""
import base64, io, pathlib, re, shutil, zipfile
from fontTools import subset
from fontTools.ttLib import TTFont
R = pathlib.Path(__file__).parent; S = R / "src"; D = R / "dist"; D.mkdir(exist_ok=True)
text = "".join(p.read_text("utf-8") for p in S.glob("*.*") if p.suffix in (".js", ".html", ".css"))
chars = set(text) | {chr(c) for c in range(32, 127)}
font = TTFont(R / "font" / "GowunBatang.woff")
missing = {c for c in chars if ord(c) > 126 and ord(c) not in font.getBestCmap()}
print("글꼴에 없는 글자:", "".join(sorted(missing)) or "없음")
o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["*"]
s = subset.Subsetter(o); s.populate(text="".join(chars)); s.subset(font); font.flavor = "woff2"
b = io.BytesIO(); font.save(b)
css = (S / "style.css").read_text("utf-8").replace("url(font.woff2)", "url(data:font/woff2;base64,%s)" % base64.b64encode(b.getvalue()).decode())
html = (S / "index.html").read_text("utf-8").replace('<link rel="stylesheet" href="style.css">', "<style>" + css + "</style>")
bare = lambda t: re.sub(r"^[ \t]*//[^\n]*\n|^/\*.*?\*/[ \t]*\n", "", t, flags=re.M | re.S)  # 줄 전체가 설명인 것만 뺍니다(파일이 1MB를 넘으면 안 열리는 곳이 있습니다)
html = re.sub(r'<script src="(.+?)"></script>', lambda m: "<script>\n" + bare((S / m[1]).read_text("utf-8")) + "</script>", html)
html = re.sub(r"\.\./(assets/[\w/.-]+\.webp)", lambda m: "data:image/webp;base64," + base64.b64encode((R / m[1]).read_bytes()).decode(), html)
(D / "index.html").write_text(html, "utf-8")
if (R / "art").exists(): shutil.copytree(R / "art", D / "art", dirs_exist_ok=True)
with zipfile.ZipFile(D / "makcha.zip", "w", zipfile.ZIP_DEFLATED) as z:
    assert html.count("const MAKING=true;") == 1; z.writestr("index.html", html.replace("const MAKING=true;", "const MAKING=false;"))  # 출시본에는 편집기를 숨깁니다.
    for p in (R / "art").glob("**/*") if (R / "art").exists() else []: z.write(p, p.relative_to(R))
print("dist/index.html", len(html) // 1024, "KB")

# 따로 여는 원근 계산기
t = R / "tools"; h = (t / "perspective.html").read_text("utf-8").replace('<script src="perspective-core.js"></script>', "<script>\n" + (t / "perspective-core.js").read_text("utf-8") + "</script>")
(D / "perspective.html").write_text(h, "utf-8"); print("dist/perspective.html", len(h) // 1024, "KB")
