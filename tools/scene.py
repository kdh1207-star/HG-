"""장면 파일 도구. 그림과 숫자(JSON)를 편집기가 여는 .js 하나로 묶거나, 다시 풀어냅니다.

  python3 scene.py grid    그림.png [--zoom=u,v,배율]   0~1 눈금을 그린 확인용 그림을 만든다. 확대하면 눈금도 촘촘해진다 (자리 읽기)
  python3 scene.py pack    장면.json [rina.js]  JSON과 그림들을 묶는다. 가르기, 지우개, 영향 칠하기도 여기서 한다
  python3 scene.py show    rina.js  조각 [--zoom=u,v,배율] [--bone=뼈]
                                               적은 뼈, 핀, 입구, 길, 너비를 그림 위에 그려 보여 준다. --bone은 그 뼈가 움직이는 범위 (자리 확인)
  python3 scene.py unpack  rina.js  폴더        .js를 JSON과 그림 파일로 푼다
  python3 scene.py cut     그림.png 자리.json   그림을 조각으로 오려 내고 빈자리를 메운다
  python3 scene.py preview rina.js 편집기.html [결과.png] [--zoom=가로,세로,배율] [--heat=0~100] [--faces]
                                               움직이는 모습을 여러 장면으로 찍어 한 장에 모은다. --faces는 표정마다 한 장씩 (playwright 필요)
  python3 scene.py preview rina.js 편집기.html [결과.png] --gate=조각 [--open] [--zoom=...]
                                               걸리는 조각을 저절로 끼웠다 빼며 아홉 장면을 찍고, 깊이와 벌어진 정도를 숫자로 알려 준다. --open은 속까지 보이게

필요: pip install pillow numpy"""
import base64, heapq, io, json, math, mimetypes, os, pathlib, re, struct, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

W, H = 1280, 548
GUESTS = ["rina", "dokyung", "miran", "seonju", "jaeha", "ian"]
KINDS = {"fix", "move", "soft"}
NUM = dict(x=(-2000, 3000), y=(-2000, 3000), px=(-5, 5), py=(-5, 5), w=(4, 4000), tall=(.1, 4), r=(-360, 360), a=(0, 1),
           mx=(-1000, 1000), my=(-1000, 1000), rot=(-360, 360), lag=(0, 1.5), br=(0, 20), gx=(-1, 1), gy=(-1, 1), fa=(-1, 1),
           wob=(0, 4), hz=(.8, 6), dur=(0, 1), vol=(0, 1.5), va=(0, 1), vb=(0, 1),
           tx=(-1, 2), ty=(-1, 2), ex=(-1, 2), ey=(-1, 2), ga=(-360, 360), near=(5, 400), gw=(5, 400), hard=(0, 220),
           give=(0, 60), deep=(10, 900), side=(0, 1), pull=(0, 200), dim=(0, 1), js=(.005, .2), den=(8, 90), gt=(-70, 70), turn=(0, 1), bend=(0, 1), grip=(0, 1), squash=(0, 1),
           flex=(0, 1), fr=(10, 300), fd=(0, 1), fb=(1, 30),
           sh=(0, 1), sa=(-180, 180), sl=(0, 120), sb=(0, 80), st=(0, 1))
FLAGS = {"mix", "out", "hide", "hid", "rig", "ride", "lock", "sm"}
DRIVES = {"far", "up", "dn", "lf", "rt", "x", "y", "speed", "heat", "time", "gate", "press", "in"}
OTHER = {"id", "name", "images", "box", "fit", "up", "clip", "to", "drive", "pins", "paint", "soften", "mouth", "soft", "cut", "bs", "wt", "sp", "sd", "split", "erase", "influence", "way", "mo", "no", "fx", "wl", "sc", "sx"}
TRACKS = {"breath", "heat", "speed", "gate"}
SIG = dict(good=.3, bad=.3, jolt=.45, heat=.7, fast=.5, still=.3, touch=.1, inn=.05, talk=.5, base=0)  # 반응과 처음 값
N, K, REACH = 96, 48, .5  # 모양 손보기의 칸 수와 가장 멀리 미는 거리. src/rig.js와 같아야 합니다
is_num = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)


try:
    import numpy as np
except ImportError:
    np = None


def need_numpy():
    if np is None:
        sys.exit("가르기, 형태 잡기, 영향 칠하기에는 numpy가 필요합니다: pip install numpy")


# ---------- 화소 계산. 식은 편집기의 src/cutter.js, src/seam.js, src/rig.js와 같습니다 ----------
def dist(on):
    """표시한 점에서 떨어진 거리"""
    h, w = on.shape
    D, x = np.where(on, 0., 1e6), np.arange(w)
    for rows, step in ((range(h), -1), (range(h - 1, -1, -1), 1)):
        for y in rows:
            r = D[y]
            if 0 <= y + step < h:
                q = D[y + step]
                r = np.minimum(r, q + 1)
                r[1:] = np.minimum(r[1:], q[:-1] + 1.414)
                r[:-1] = np.minimum(r[:-1], q[1:] + 1.414)
            r = np.minimum(np.minimum.accumulate(r - x) + x, np.minimum.accumulate((r + x)[::-1])[::-1] - x)
            D[y] = r
    return D


def label(on):
    """이어진 덩어리마다 번호를 붙입니다(위아래와 옆)."""
    out, up, prev = np.zeros(on.shape, int), [0], []
    def root(i):
        while up[i] != i:
            up[i] = up[up[i]]
            i = up[i]
        return i
    for y, row in enumerate(on):
        d = np.flatnonzero(np.diff(np.concatenate(([0], row.astype(int), [0]))))
        now = []
        for a, b in zip(d[::2], d[1::2]):
            ids = [root(i) for p, q, i in prev if p < b and q > a]
            if ids:
                i = min(ids)
                for j in ids:
                    up[j] = i
            else:
                i = len(up)
                up.append(i)
            now.append((a, b, i))
            out[y, a:b] = i
        prev = now
    return np.array([root(i) for i in range(len(up))])[out]


def blur(a, r):
    """둘레 (2r+1)칸의 평균"""
    for ax in (1, 0):
        q = np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in (0, 1)], mode="edge").cumsum(ax)
        n = a.shape[ax]
        a = (np.take(q, range(2 * r + 1, 2 * r + 1 + n), ax) - np.take(q, range(n), ax)) / (2 * r + 1)
    return a


def polygon(w, h, pts):
    im = Image.new("L", (w, h), 0)
    ImageDraw.Draw(im).polygon([tuple(p) for p in pts], fill=255)
    return np.array(im) > 127


def grow(I, seed, like=None):
    """안과 밖에서 같이 번져 나가다 윤곽선에서 만납니다. seed: 1 안, 2 밖, 0 모름"""
    h, w = seed.shape
    out, d = seed.ravel().tolist(), I[..., :3].astype(int).reshape(-1, 3).tolist()
    D, heap, big = [1 << 30] * (w * h), [], h * w
    lk = like.ravel().tolist() if like is not None else None
    s = np.pad(seed == 0, 1)
    edge = (seed > 0) & (s[2:, 1:-1] | s[:-2, 1:-1] | s[1:-1, 2:] | s[1:-1, :-2])
    for i in np.flatnonzero(seed.ravel()).tolist():
        D[i] = 0
    heap = [(0, i) for i in np.flatnonzero(edge.ravel()).tolist()]
    while heap:
        c, i = heapq.heappop(heap)
        if D[i] != c:
            continue
        o, x, p = out[i], i % w, d[i]
        for j in (i - 1 if x else -1, i + 1 if x < w - 1 else -1, i - w, i + w):
            if j < 0 or j >= big or D[j] <= c:
                continue
            q = d[j]
            v = (abs(p[0] - q[0]) + abs(p[1] - q[1]) + abs(p[2] - q[2])) * .55
            if lk:
                v += (1 - lk[j] if o == 1 else lk[j]) * 30
            t = max(c, int(v * 16)) + 1 + int(v * .35)
            if t < D[j]:
                D[j], out[j] = t, o
                heapq.heappush(heap, (t, j))
    return np.array(out).reshape(h, w)


def centers(I, on, k=6):
    p = I[on][:, :3].astype(float)
    if not len(p):
        return p
    p = p[np.linspace(0, len(p) - 1, min(500, len(p))).astype(int)]
    c = p[:1]
    while len(c) < min(k, len(p)):
        d = ((p[:, None] - c[None]) ** 2).sum(2).min(1)
        if d.max() < 90:
            break
        c = np.vstack([c, p[d.argmax()]])
    for _ in range(5):
        b = ((p[:, None] - c[None]) ** 2).sum(2).argmin(1)
        c = np.array([p[b == i].mean(0) if (b == i).any() else c[i] for i in range(len(c))])
    return c


def far(I, c):
    m = np.full(I.shape[:2], 1e9)
    for q in c:
        m = np.minimum(m, ((I[..., :3].astype(float) - q) ** 2).sum(2))
    return np.sqrt(m)


def magnet(I, pts):
    """찍은 점 사이를 윤곽선을 따라 잇습니다(자석 선)."""
    h, w = I.shape[:2]
    F = I.astype(float)
    L = (F[..., 0] * .3 + F[..., 1] * .59 + F[..., 2] * .11) * F[..., 3] / 255
    M, c = np.full((h, w), 60.), (slice(2, -2), slice(2, -2))
    at = lambda A, y, x: A[2 + y:h - 2 + y, 2 + x:w - 2 + x]
    g = np.hypot(at(F, 0, 1) - at(F, 0, -1), at(F, 1, 0) - at(F, -1, 0)).max(2)
    v = np.max([at(L, 0, -2) + at(L, 0, 2), at(L, -2, 0) + at(L, 2, 0), at(L, -2, -2) + at(L, 2, 2), at(L, -2, 2) + at(L, 2, -2)], 0) / 2 - L[c]
    M[c] = np.maximum(1, 60 - np.minimum(59, np.maximum(g * .42, v * 1.3)))
    cost, line = (16 + M * .8), []
    pts = [(int(min(w - 1, max(0, round(x)))), int(min(h - 1, max(0, round(y))))) for x, y in pts]
    for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]):
        pad = int(max(12, .35 * math.hypot(bx - ax, by - ay)))
        x0, y0, x1, y1 = max(0, min(ax, bx) - pad), max(0, min(ay, by) - pad), min(w, max(ax, bx) + pad + 1), min(h, max(ay, by) + pad + 1)
        W0, H0, C = x1 - x0, y1 - y0, cost[y0:y1, x0:x1].ravel().tolist()
        s, e = (ay - y0) * W0 + ax - x0, (by - y0) * W0 + bx - x0
        D, P, heap = {s: 0}, {}, [(0, s)]
        while heap:
            c, i = heapq.heappop(heap)
            if i == e:
                break
            if D[i] < c:
                continue
            x, y = i % W0, i // W0
            for b in (-1, 0, 1):
                for a in (-1, 0, 1):
                    if (a or b) and 0 <= x + a < W0 and 0 <= y + b < H0:
                        j = (y + b) * W0 + x + a
                        t = c + C[j] * (1.41 if a and b else 1)
                        if t < D.get(j, 1e18):
                            D[j], P[j] = t, i
                            heapq.heappush(heap, (t, j))
        way = [e]
        while way[-1] != s:
            way.append(P[way[-1]])
        line += [(i % W0 + x0, i // W0 + y0) for i in reversed(way)]
    return line


def select(im, c, where, bad):
    """고르기. shape: 점 목록. snap: line 점 사이를 윤곽선에 붙임, loose 대충 둘러싼 안에서 형태를 찾음, exact 적은 그대로"""
    W0, H0 = im.size
    pts, snap = c.get("shape"), c.get("snap", "exact")
    if not (isinstance(pts, list) and len(pts) >= 3 and all(isinstance(q, list) and len(q) == 2 and all(map(is_num, q)) for q in pts)):
        bad.append(f"{where}: shape는 [[u, v], ...] 점 3개 이상이어야 합니다")
        return None
    if snap not in ("line", "loose", "exact"):
        bad.append(f"{where}: snap은 line, loose, exact 중 하나여야 합니다: {snap}")
        return None
    if snap == "exact":
        big = Image.new("L", (W0 * 2, H0 * 2), 0)
        ImageDraw.Draw(big).polygon([(u * W0 * 2, v * H0 * 2) for u, v in pts], fill=255)
        mask = big.resize((W0, H0), Image.LANCZOS)
    else:
        need_numpy()
        z = min(1, (1000 if snap == "line" else 700) / max(W0, H0))
        w, h = max(8, round(W0 * z)), max(8, round(H0 * z))
        I, P = np.array(im.resize((w, h), Image.LANCZOS)), [(u * w, v * h) for u, v in pts]
        if snap == "line":
            small = polygon(w, h, magnet(I, P))
        else:
            seed = np.where(polygon(w, h, P) & (I[..., 3] >= 40), 0, 2)
            D = dist(seed == 2) + 1
            m, ring = D.max(), (seed == 0) & (D <= 4) & (I[..., 3] > 200)
            c8 = centers(I, ring, 8)
            seed[(seed == 0) & ((D > m * .72) | ((D > m * .3) & (far(I, c8) > 70) if len(c8) else False))] = 1
            f, b = centers(I, seed == 1), centers(I, seed == 2)
            p, q = far(I, f) + 6, far(I, b) + 6
            small, poly, solid = grow(I, seed, q / (p + q)) == 1, polygon(w, h, P), I[..., 3] >= 40
            # 둘러싼 안에서 남은 조각이 둘러싼 밖의 그림과 이어져 있지 않으면 고른 것의 일부입니다(삐친 끝, 구멍)
            left = poly & solid & ~small
            thin = left & (dist(dist(~left) > 2.5) > 4) # 가장자리에 남은 가는 윤곽선이 조각들을 이어 놓지 않게
            small |= thin
            L = label(left & ~thin)
            near = dist(solid & ~poly) <= 1.5
            small |= (L > 0) & ~np.isin(L, np.unique(L[near]))
        # 큰 그림에서 경계 둘레만 다시 계산해 윤곽선에 맞춥니다
        r = max(2, round(W0 / w * 2.2))
        big = np.array(Image.fromarray(small.astype("uint8") * 255).resize((W0, H0), Image.NEAREST)) > 127
        s, F = blur(big.astype(float), r), np.array(im)
        seed = np.where(F[..., 3] < 8, 2, np.where(s > .999, 1, np.where(s < .001, 2, 0)))
        o = blur(blur((grow(F, seed) == 1).astype(float), 1), 1)
        mask = Image.fromarray((255 * np.clip((o - .5) * 2.2 + .5, 0, 1)).astype("uint8"))
    g = round(c.get("grow", 0))
    if g:
        mask = mask.filter((ImageFilter.MaxFilter if g > 0 else ImageFilter.MinFilter)(abs(g) * 2 + 1))
    return mask


def fill(left, alpha, near, only=None):
    """지운 자리를 둘레 색으로 메웁니다. 점점 작게 줄인 그림에서 색을 얻고, 이음새에서 near(그림 높이의 비율)까지만 씁니다."""
    W0, H0 = left.size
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
    z = max(1, H0 // 400)
    seam = left.getchannel("A").resize((max(1, W0 // z), max(1, H0 // z)), Image.BOX).filter(ImageFilter.MaxFilter(max(1, round(H0 * near / z)) * 2 + 1))
    reach = seam.resize((W0, H0), Image.BICUBIC).filter(ImageFilter.GaussianBlur(z / 2)).point(lambda v: max(0, min(255, (v - 96) * 4)))
    if only:
        reach = ImageChops.multiply(reach, only)
    back.putalpha(ImageChops.multiply(alpha, ImageChops.lighter(reach, left.getchannel("A"))))
    return back


def look(im):
    """그림이 있는 칸"""
    a = np.array(im.getchannel("A").resize((N * 4, N * 4), Image.BOX)).reshape(N, 4, N, 4).mean((1, 3))
    return np.where(a > 225, 16, 0)


def seam(im, mask, wide, bone):
    """가르기. 어디가 갈라지고 어디가 이어졌는지 찾습니다(src/seam.js)."""
    W0, H0 = im.size
    z = min(1, 1200 / H0)
    w, h = max(8, round(W0 * z)), max(8, round(H0 * z))
    I, A = np.array(im.resize((w, h), Image.LANCZOS)).astype(float), np.array(mask.resize((w, h), Image.LANCZOS)) > 127
    solid, rho = I[..., 3] >= 128, max(1.5, h * .003)
    area = (A & solid).sum()
    if area < 50:
        return None
    rest = ~A & solid
    rim = ~rest
    rim[[0, -1]] = True
    rim[:, [0, -1]] = True
    keep = rest & (dist(dist(rim) > rho) <= rho + 1.5)
    nearA = dist(A)
    # 고른 곳 바깥의 가느다란 띠(윤곽선)와 부스러기는 고른 쪽으로
    L = label(keep)
    size, touch = np.bincount(L.ravel()), set(np.unique(L[keep & (nearA < rho * 2.5)]).tolist())
    for i in touch:
        if size[i] < area * .04:
            keep[L == i] = False
    own = solid & ~keep & (A | (nearA < rho * 4 + 2))
    # 남는 쪽과 나란한 가느다란 선(옆에 있던 다른 윤곽선)은 돌려줍니다. 머리카락 끝처럼 뻗어 나온 것은 고른 쪽 것입니다
    thin = own & (dist(dist(~own) > rho) > rho * 2.2)
    L = label(thin)
    size, by_side = np.bincount(L.ravel()), np.bincount(L.ravel(), (dist(keep) <= rho).ravel())
    thin &= (by_side > size * .5)[L]
    own &= ~thin
    keep |= thin
    body, B = dist(keep), blur(blur(own.astype(float), 4), 4)
    R, pts, weak = max(3, round(h * .008)), [], []
    ys, xs = np.nonzero(own & (body <= 1.1))
    for y, x in zip(ys.tolist(), xs.tolist()):
        if not (0 < y < h - 1 and 0 < x < w - 1):
            continue
        gx, gy = B[y, x + 1] - B[y, x - 1], B[y + 1, x] - B[y - 1, x]
        n = math.hypot(gx, gy)
        if n < 1e-5:
            continue
        k = np.arange(-R, R + 1)
        X, Y = np.floor(x + gx / n * k + .5).astype(int), np.floor(y + gy / n * k + .5).astype(int)
        ok = (X >= 0) & (Y >= 0) & (X < w) & (Y < h)
        c = I[Y[ok], X[ok]]
        c = c[c[:, 3] >= 128][:, :3]
        pts.append((x, y))
        weak.append(len(c) == 0 or (c.max(0) - c.min(0)).max() < 62)
    if not pts:
        return None
    pts, weak = np.array(pts, float), np.array(weak)
    groups, q = [], pts[weak]
    if len(q):
        near, todo = h * .02, set(range(len(q)))
        while todo:
            g = [todo.pop()]
            for i in g:
                hit = [j for j in np.flatnonzero((np.abs(q - q[i]) < near).all(1)).tolist() if j in todo]
                todo.difference_update(hit)
                g += hit
            groups.append(q[g])
    big = max([len(g) for g in groups], default=0)
    groups = [g for g in groups if len(g) >= max(6, big * .2)]
    if bone:
        J, T = np.array(bone[0]) * z, np.array(bone[1]) * z
        n = max(1e-6, math.hypot(*(T - J)))
        along, off = lambda p: (p - J) @ (T - J) / n, lambda p: np.hypot(*(p - J).T)
        g = min(groups, key=lambda g: off(g).min(), default=None)
        if g is not None and along(g).min() < n * .6:
            S = pts[along(pts) <= min(n * .7, max(0, along(g).max()))]
        else:
            S = pts[off(pts) <= off(pts).min() * 1.6]
    else:
        S = max(groups, key=len, default=pts)
    on = np.zeros((h, w), bool)
    on[S[:, 1].astype(int), S[:, 0].astype(int)] = True
    D, r, pad = dist(on), wide * h, 2.2 * max(w, h) / N
    yy, xx = np.minimum(h - 1, ((np.arange(N) + .5) / N * h).astype(int)), np.minimum(w - 1, ((np.arange(N) + .5) / N * w).astype(int))
    pick = np.ix_(yy, xx)
    cells = ((body > nearA) | own)[pick] * 1 | (D < r + pad)[pick] * 2
    line, bd, air, l = h * .0045, dist(own), dist(~solid), I[..., 0] * .3 + I[..., 1] * .59 + I[..., 2] * .11
    part = own | (~solid & (body > nearA)) | ((l < 80) & (bd <= h * .0018) & (air > line * 2.5))
    stay = np.maximum.reduce([((body < line) & (l < 95) & (air > line * 2.5)) * 1., np.clip((1.2 - body) / .4, 0, 1) * np.where(l < 150, 1, .25), np.clip((r - D) / 2, 0, 1)])
    gone = np.where(keep | (nearA > rho * 4 + 2), 0, 1 - stay)
    inner = np.clip((air - h * .012) / (h * .012), 0, 1) * np.clip((air * .45 - body) / (h * .004), 0, 1)
    up = lambda a: Image.fromarray((a * 255).astype("uint8")).resize((W0, H0), Image.BICUBIC).filter(ImageFilter.GaussianBlur(.45 / z))
    return cells, up(part * 1.), up(gone), up(inner)


def place(l, h):
    t = math.radians(l["r"])
    def f(u, v):
        x, y = (u - l["px"]) * l["w"], (v - l["py"]) * h
        return l["x"] + x * math.cos(t) - y * math.sin(t), l["y"] + x * math.sin(t) + y * math.cos(t)
    return f


def unplace(l, h):
    t = math.radians(l["r"])
    def f(X, Y):
        x, y = X - l["x"], Y - l["y"]
        return (x * math.cos(t) + y * math.sin(t)) / l["w"] + l["px"], (-x * math.sin(t) + y * math.cos(t)) / h + l["py"]
    return f


def tip(b):
    return b["x"] + math.cos(math.radians(b["a"])) * b["len"], b["y"] + math.sin(math.radians(b["a"])) * b["len"]


def around(a):
    """둘레 여덟 칸의 합"""
    p = np.pad(a, 1)
    return sum(p[1 + y:N + 1 + y, 1 + x:N + 1 + x] for y in (-1, 0, 1) for x in (-1, 0, 1) if x or y)


def influence(l, h, C, bones):
    """영향을 자동으로 나눕니다(src/rig.js의 auto). 돌려주는 값: {뼈: 96x96, 0~255}"""
    bs = [b for b in bones if not l.get("bs") or b["id"] in l["bs"]]
    U, P, cx, cy, flat = unplace(l, h), place(l, h), l["w"] / N, h / N, C.ravel().tolist()
    wall = lambda a, b: (a & 15) != (b & 15) and not a & b & 32
    Ds = []
    for b in bs:
        D, T, seed, vote = [1e9] * (N * N), tip(b), [], [0] * 16
        n = max(2, math.ceil(b["len"] / min(cx, cy) * 1.5))
        for i in range(n + 1):
            f = .04 + .92 * i / n
            u, v = U(b["x"] + (T[0] - b["x"]) * f, b["y"] + (T[1] - b["y"]) * f)
            q, y = math.floor(u * N), math.floor(v * N)
            Q, Y = min(N - 1, max(0, q)), min(N - 1, max(0, y))
            j = Y * N + Q
            seed.append((math.hypot((q - Q) * cx, (y - Y) * cy), j))
            vote[flat[j] & 15] += 1 if flat[j] & 16 else .1
        side, heap = vote.index(max(vote)), []
        for d, j in seed:
            if flat[j] & 15 == side and d < D[j]:
                D[j] = d
                heapq.heappush(heap, (d, j))
        while heap:
            d, i = heapq.heappop(heap)
            if d > D[i]:
                continue
            x, y = i % N, i // N
            for a in (-1, 0, 1):
                for c in (-1, 0, 1):
                    if (a or c) and 0 <= x + a < N and 0 <= y + c < N:
                        j = (y + c) * N + x + a
                        k = d + math.hypot(a * cx, c * cy) * (1 if flat[j] & 16 else 5)
                        if k < D[j] and not wall(flat[i], flat[j]):
                            D[j] = k
                            heapq.heappush(heap, (k, j))
        Ds.append(np.array(D).reshape(N, N))
    Ds, z = np.array(Ds), max(2, l["js"] * h)
    m = Ds.min(0)
    W1 = np.exp(-np.minimum(700, ((Ds - m) / z) ** 1.5))
    W1 /= W1.sum(0)
    W1[:, m >= 1e9] = 0
    W1[0, m >= 1e9] = 1
    # 흔들리는 뼈는 뿌리에서 끝으로 갈수록, 뼈에서 멀어질수록 약하게. 끝마디부터 차례로
    at, f = {b["id"]: i for i, b in enumerate(bs)}, lambda v: (lambda q: q * q * (3 - 2 * q))(np.clip(v, 0, 1))
    def deep(b, n=0):
        return n if b.get("up") not in at or n > 40 else deep(bs[at[b["up"]]], n + 1)
    vv, uu = np.mgrid[0:N, 0:N]
    t = math.radians(l["r"])
    X0, Y0 = ((uu + .5) / N - l["px"]) * l["w"], ((vv + .5) / N - l["py"]) * h
    X, Y = l["x"] + X0 * math.cos(t) - Y0 * math.sin(t), l["y"] + X0 * math.sin(t) + Y0 * math.cos(t)
    for b in sorted(bs, key=deep, reverse=True):
        if not b["hz"] or b.get("up") not in at:
            continue
        j, u, c, q = at[b["id"]], at[b["up"]], math.cos(math.radians(b["a"])), math.sin(math.radians(b["a"]))
        x, y = X - b["x"], Y - b["y"]
        g = (x * c + y * q) / b["len"]
        o = np.abs(-x * q + y * c) / b["len"] + np.maximum(0, g - 1)
        w = W1[j].copy()
        k = np.where(w < .004, 1, f(g) * (1 - f((o - .12) / .42)))
        W1[j] = w * k
        W1[u] += w * (1 - k)
    # 고르게 펴되 갈라진 곳은 넘지 않습니다
    lab, sm, pas = C & 15, C & 32, []
    for dy, dx in ((0, -1), (0, 1), (-1, 0), (1, 0)):
        a, b = (slice(max(0, -dy), N - max(0, dy)), slice(max(0, -dx), N - max(0, dx))), (slice(max(0, dy), N - max(0, -dy)), slice(max(0, dx), N - max(0, -dx)))
        pas.append((a, b, (lab[a] == lab[b]) | ((sm[a] & sm[b]) > 0)))
    for _ in range(6):
        s, n = W1 * 3, np.full((N, N), 3.)
        for a, b, ok in pas:
            s[(slice(None), *a)] += W1[(slice(None), *b)] * ok
            n[a] += ok
        W1 = s / n
    # 그림이 없는 칸과 갈라진 건너편은 안쪽 값을 이어 씁니다
    own = ((C & 16) > 0) & ((lab == l.get("sd", 0)) | (sm > 0))
    if own.any():
        have = own.copy()
        while not have.all():
            c = around(have * 1.)
            new = ~have & (c > 0)
            for i in range(len(W1)):
                W1[i] = np.where(new, around(np.where(have, W1[i], 0)) / np.maximum(1, c), W1[i])
            have |= new
        c = around(np.ones((N, N)))
        for _ in range(4):
            W1 = np.array([np.where(own, a, (a * 4 + around(a)) / (4 + c)) for a in W1])
    return {b["id"]: np.floor(a * 255 + .5) for b, a in zip(bs, W1)}


def touch(Wt, strokes, l, h, bones, where, bad):
    """영향 칠하기. 한 자리의 합은 늘 100%로 맞춥니다."""
    vv, uu = (np.mgrid[0:N, 0:N] + .5) / N
    up = {b["id"]: b.get("up") for b in bones}
    for n, c in enumerate(strokes, 1):
        line, r, how, s, id = c.get("line") or [[c.get("u"), c.get("v")]], c.get("r"), c.get("how", "add"), c.get("s", 1), c.get("bone")
        if id not in Wt or how not in ("add", "sub", "soft") or not (is_num(r) and 0 < r <= 2 and is_num(s) and 0 < s <= 1 and all(len(q) == 2 and all(map(is_num, q)) for q in line)):
            bad.append(f"{where}: {n}번째 influence는 bone(이 조각을 움직이는 뼈), how(add sub soft), u v 또는 line, r, s 0~1이어야 합니다: {c}")
            continue
        dabs = [(a[0] + (b[0] - a[0]) * i / 24, a[1] + (b[1] - a[1]) * i / 24) for a, b in zip(line, line[1:] or line) for i in range(25)]
        f = np.max([np.clip(1 - ((uu - u) * l["w"] / h / r) ** 2 - ((vv - v) / r) ** 2, 0, 1) ** 2 for u, v in dabs], 0) * s
        me = Wt[id]
        new = me + (255 - me) * f if how == "add" else me * (1 - f) if how == "sub" else me + ((around(me) + me) / (around(np.ones((N, N))) + 1) - me) * np.minimum(1, f * 2)
        rest = sum(a for i, a in Wt.items() if i != id)
        for i in Wt:
            if i != id:
                Wt[i] = np.where(rest > 0, Wt[i] * (255 - new) / np.maximum(1e-9, rest), Wt[i])
        # 이 뼈만 있던 자리를 빼면 이어진 뼈가 받습니다
        to = up.get(id) if up.get(id) in Wt else next((i for i in Wt if i != id), None)
        if to:
            Wt[to] = np.where(rest > 0, Wt[to], 255 - new)
            Wt[id] = new
        else:
            Wt[id] = me


b64 = lambda a: base64.b64encode(bytes(np.clip(np.floor(a + .5), 0, 255).astype("uint8").ravel())).decode()


# ---------- 뼈대 틀과 자세 ----------
def human(on, skip=()):
    """사람 뼈대 틀. 그림이 화면을 꽉 채운 서 있는 사람일 때의 자리라, bones에 같은 id로 적어 고쳐 씁니다."""
    out = [("hip", "허리", [.5, .72], [.5, .55], None, {}), ("chest", "가슴", [.5, .55], [.5, .36], "hip", {}), ("neck", "목", [.5, .36], [.5, .28], "chest", {}), ("head", "머리", [.5, .28], [.5, .06], "neck", {}),
           ("hairL", "왼쪽 머리카락", [.38, .18], [.32, .38], "head", {"hz": 1.8}), ("hairR", "오른쪽 머리카락", [.62, .18], [.68, .38], "head", {"hz": 2}),
           ("armL", "왼팔", [.33, .4], [.27, .6], "chest", {}), ("foreL", "왼아래팔", [.27, .6], [.26, .8], "armL", {}), ("armR", "오른팔", [.67, .4], [.73, .6], "chest", {}), ("foreR", "오른아래팔", [.73, .6], [.74, .8], "armR", {})]
    return [{"id": i, "name": n, "from": a, "to": b, "on": on, **({"up": u} if u else {}), **o} for i, n, a, b, u, o in out if i not in skip]


def mats(bones, pose):
    """뼈마다의 움직임 [a,b,c,d,e,f]"""
    by, out = {b["id"]: b for b in bones}, {}
    def get(b, n=0):
        if b["id"] not in out:
            r, dx, dy = pose.get(b["id"], (0, 0, 0))
            c, s, x, y = math.cos(math.radians(r)), math.sin(math.radians(r)), b["x"], b["y"]
            q = (c, s, -s, c, x - c * x + s * y + dx, y - s * x - c * y + dy)
            u = by.get(b.get("up"))
            if u and n < 40:
                p = get(u, n + 1)
                q = (p[0] * q[0] + p[2] * q[1], p[1] * q[0] + p[3] * q[1], p[0] * q[2] + p[2] * q[3], p[1] * q[2] + p[3] * q[3], p[0] * q[4] + p[2] * q[5] + p[4], p[1] * q[4] + p[3] * q[5] + p[5])
            out[b["id"]] = q
        return out[b["id"]]
    for b in bones:
        get(b)
    return out


def reach(bones, pose, id, T):
    """끝 끌기. 뼈의 끝이 T에 닿게 이어진 뼈 두 개를 굽힙니다."""
    by = {b["id"]: b for b in bones}
    b, M = by[id], mats(bones, pose)
    go = lambda i, p: (M[i][0] * p[0] + M[i][2] * p[1] + M[i][4], M[i][1] * p[0] + M[i][3] * p[1] + M[i][5])
    ang, u = lambda p, q: math.atan2(q[1] - p[1], q[0] - p[0]), by.get(b.get("up"))
    e, t = go(id, (b["x"], b["y"])), go(id, tip(b))
    def bend(i, d):
        v = pose.get(i, [0, 0, 0])
        pose[i] = [round((v[0] + math.degrees(d) + 540) % 360 - 180, 2), v[1], v[2]]
    if not u:
        return bend(id, ang(e, T) - ang(e, t))
    o = go(u["id"], (u["x"], u["y"]))
    A, B = math.dist(o, e), math.dist(e, t)
    D = min(A + B - .01, max(abs(A - B) + .01, math.dist(o, T)))
    side = -1 if (e[0] - o[0]) * (t[1] - e[1]) - (e[1] - o[1]) * (t[0] - e[0]) < 0 else 1
    w = ang(o, T) - side * math.acos(max(-1, min(1, (A * A + D * D - B * B) / (2 * A * D or 1))))
    E, z = (o[0] + math.cos(w) * A, o[1] + math.sin(w) * A), ang(o, T)
    d = w - ang(o, e)
    bend(u["id"], d)
    bend(id, ang(E, (o[0] + math.cos(z) * D, o[1] + math.sin(z) * D)) - ang(e, t) - d)


def flip(bones, pose):
    """반대쪽에 뒤집어 넣기. 이름이 왼/오른으로 시작하면 짝을 바꿉니다."""
    names, by, out = {b["name"]: b["id"] for b in bones}, {b["id"]: b["name"] for b in bones}, {}
    for i, v in pose.items():
        n = by[i]
        o = "오른" + n[1:] if n.startswith("왼") else "왼" + n[2:] if n.startswith("오른") else n
        out[names.get(o, i)] = [-v[0], -v[1], v[2]]
    return out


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


def paint(spots, ratio, name, bad, soften=0):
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
    for _ in range(soften * 4): # 편집기의 경계 부드럽게와 같은 식
        for v in (0, 1):
            a = [sum(a[min(n - 1, max(0, y + d)) * n + x] if v else a[y * n + min(n - 1, max(0, x + d))] for d in range(-2, 3)) / 5 for y in range(n) for x in range(n)]
    a = bytes(round(q) for q in a)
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
    """뼈. from/to는 on 조각의 그림 안 0~1, 또는 x y a len을 장면 좌표로 바로 적습니다."""
    if d.get("human"):
        c = d["human"] if isinstance(d["human"], dict) else {"on": d["human"]}
        if c.get("on") not in {l["id"] for l in layers}:
            bad.append(f"human: on이 가리키는 조각이 없습니다: {c.get('on')}")
            return []
        own = {b.get("id"): b for b in d.get("bones", [])}
        base = human(c["on"], c.get("without", []))
        # 같은 id를 적으면 틀의 값을 덮어씁니다
        d["bones"] = [{**{k: v for k, v in b.items() if not ("x" in own.get(b["id"], {}) and k in ("from", "to", "on"))}, **own.get(b["id"], {})} for b in base] + [b for b in d.get("bones", []) if b.get("id") not in {q["id"] for q in base}]
        have = {b.get("id") for b in d["bones"]}
        for b in d["bones"]: # 뺀 뼈에 이어져 있던 것은 그 위로
            while b.get("up") and b["up"] not in have and b["up"] in {"hip", "chest", "neck", "head", "armL", "armR"}:
                b["up"] = {"chest": "hip", "neck": "chest", "head": "neck", "armL": "chest", "armR": "chest"}.get(b["up"])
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
    if len(ids) < len(d.get("bones", [])):
        bad.append("id가 겹치는 뼈가 있습니다")
    if len(bones) > 40:
        bad.append(f"뼈는 마흔 개까지입니다: {len(bones)}개")
    for l in layers:
        for i in l.get("bs") or []:
            if i not in ids:
                bad.append(f"{l['name']}: bs에 적은 뼈가 없습니다: {i}")
    return bones


def poses(d, bones, layers, sizes, bad):
    """자세표. mirror 뒤집기, copy 복사, reach 끝 끌기를 먼저 풀고, 직접 적은 b가 덮어씁니다."""
    by, ids = {l["id"]: l for l in layers}, {b["id"] for b in bones}
    keys, raw = {}, d.get("keys", {})
    if d.get("starter"): # 밑바탕 자세. 이미 적은 뼈는 건드리지 않습니다
        up, raw = {b["id"]: b.get("up") for b in bones}, {k: dict(v) for k, v in raw.items()}
        def put(k, i, v):
            q = raw.setdefault(k, {})
            if "mirror" in q or "copy" in q: # 뒤집거나 복사할 칸은 원래 칸을 따릅니다
                return
            q["b"] = {i: v, **q.get("b", {})}
        for b in bones:
            n, q = 0, up[b["id"]]
            while q and n < 20:
                n, q = n + 1, up.get(q)
            if b["hz"] or "팔" in b["name"]:
                continue
            put("-1,0", b["id"], round(-(1.6 + n * .9), 2))
            put("1,0", b["id"], round(1.6 + n * .9, 2))
            if n == 0:
                put("0,1", b["id"], [0, 0, -7])
                put("0,-1", b["id"], [0, 0, 7])
            if n == 1:
                put("breath", b["id"], [0, 0, -2.5])
    for k, q in sorted(raw.items(), key=lambda q: "mirror" in q[1] or "copy" in q[1]):
        if k not in TRACKS and k not in {"mo:" + m.get("id", "") for m in d.get("moods", [])} and not re.fullmatch(r"(-1|0|1),(-1|0|1)", k):
            bad.append(f"자세 {k}: 이름은 '1,0' 꼴이거나 {', '.join(sorted(TRACKS))}, 또는 'mo:반응의 id'여야 합니다")
        o = keys[k] = {"b": {}, "m": {}}
        if set(q) - {"b", "m", "mirror", "copy", "reach"}:
            bad.append(f"자세 {k}: 모르는 항목입니다: {', '.join(sorted(set(q) - {'b', 'm', 'mirror', 'copy', 'reach'}))}")
        for how in ("copy", "mirror"):
            if how in q and q[how] not in keys:
                bad.append(f"자세 {k}: {how}가 가리키는 자세가 없습니다: {q[how]}")
            elif how in q:
                o["b"] = flip(bones, keys[q[how]]["b"]) if how == "mirror" else {i: list(v) for i, v in keys[q[how]]["b"].items()}
                if how == "copy":
                    o["m"] = dict(keys[q[how]]["m"])
        for i, v in q.get("b", {}).items():
            v = [v, 0, 0] if is_num(v) else v
            if i not in ids or not (isinstance(v, list) and len(v) == 3 and all(map(is_num, v))):
                bad.append(f"자세 {k}: {i}는 있는 뼈의 id여야 하고, 값은 각도 또는 [각도, 가로, 세로]여야 합니다: {v}")
            else:
                o["b"][i] = v
        for i, v in q.get("reach", {}).items():
            l = by.get(d.get("on") or next((b.get("on") for b in d.get("bones", []) if b.get("id") == i), None)) or next((l for l in layers if l.get("rig")), None)
            if i not in ids or not l or not (isinstance(v, list) and len(v) == 2 and all(map(is_num, v))):
                bad.append(f"자세 {k}: reach는 {{\"뼈의 id\": [u, v]}} 꼴이어야 합니다: {i} {v}")
            elif not bad:
                reach(bones, o["b"], i, place(full(l), tall(l, sizes))(*v))
        for i, v in q.get("m", {}).items():
            if i not in by:
                bad.append(f"자세 {k}: m에 적은 조각이 없습니다: {i}")
            else:
                o["m"][i] = v if isinstance(v, str) else sculpt(v, 1 / sizes[i] / by[i].get("tall", 1), f"자세 {k}", bad)
    return keys


BASE = dict(x=640, y=274, px=.5, py=.5, w=300, tall=1, r=0, js=.05, sd=0)
full = lambda l: {**BASE, **l}
tall = lambda l, sizes: l.get("w", 300) * sizes[l["id"]] * l.get("tall", 1)


def encode(im):
    """편집기처럼 webp로 줄여 담습니다."""
    b = io.BytesIO()
    im.save(b, "WEBP", quality=96, method=4)
    return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()


def decode(u):
    return Image.open(io.BytesIO(base64.b64decode(u.split(",", 1)[1]))).convert("RGBA")


def splits(l, layers, slits, bones, sizes, bad):
    """가르기. 고른 부분을 따로 움직이는 조각으로 나누되, 이어진 살은 양쪽이 같은 그림과 같은 영향을 나눠 갖습니다."""
    need_numpy()
    h, ims = tall(l, sizes), [decode(u) for u in l["imgs"]]
    for n, c in enumerate(l.pop("split"), 1):
        where = f"{l['name']}의 {n}번째 split"
        extra = set(c) - {"id", "name", "shape", "snap", "join", "back", "grow", "erase"}
        if extra or not isinstance(c.get("id"), str) or c["id"] in {q["id"] for q in layers}:
            bad.append(f"{where}: " + (f"모르는 항목입니다: {', '.join(sorted(extra))}" if extra else "겹치지 않는 id가 필요합니다"))
            continue
        wide, back = c.get("join", .04), c.get("back", 0)
        if not (is_num(wide) and .01 <= wide <= .14 and is_num(back) and 0 <= back <= .08):
            bad.append(f"{where}: join은 0.01~0.14, back은 0~0.08이어야 합니다: {wide}, {back}")
            continue
        if not bones:
            bad.append(f"{where}: 먼저 bones에 뼈를 적어야 합니다. 뼈를 보고 관절을 찾습니다")
            return
        mask = select(ims[0], {"snap": "line", **c}, where, bad)
        if not mask:
            continue
        W0, H0 = ims[0].size
        inv, M = unplace(full(l), h), np.array(mask)
        px = lambda x, y: (inv(x, y)[0] * W0, inv(x, y)[1] * H0)
        def inside(b):
            t, k = tip(b), 0
            for i in range(11):
                x, y = px(b["x"] + (t[0] - b["x"]) * i / 10, b["y"] + (t[1] - b["y"]) * i / 10)
                k += 0 <= x < W0 and 0 <= y < H0 and M[int(y), int(x)] > 90
            return k >= 6
        mine = [b for b in bones if inside(b)]
        top = next((b for b in mine if b.get("up") not in {q["id"] for q in mine}), None)
        res = seam(ims[0], mask, wide, top and (px(top["x"], top["y"]), px(*tip(top))))
        if not res:
            bad.append(f"{where}: 갈라질 윤곽선을 찾지 못했습니다. 따로 움직일 부분을 통째로 둘러싸세요")
            continue
        if not mine:
            print(f"알림: {where} 안에 들어 있는 뼈가 없습니다. 갈라도 따로 움직이지 않습니다")
        cells, part, gone, inner = res
        key = l.get("sp")
        C = np.frombuffer(base64.b64decode(slits[key]), "uint8").reshape(N, N).astype(int) if key else look(ims[0])
        old, new = l.get("sd", 0), next(i for i in range(16) if i not in set((C & 15).ravel().tolist()))
        here = (C & 15) == old
        C = np.where(here & ((cells & 1) > 0), C & ~15 | new, C) | np.where(here & ((cells & 2) > 0), 32, 0)
        key = key or "s" + l["id"]
        slits[key] = b64(C)
        q = {k: v for k, v in l.items() if k in BASE or k in ("pins", "den", "bs", "mix", "drive", "va", "vb")}
        q |= {"id": c["id"], "name": c.get("name", c["id"]), "rig": True, "sp": key, "sd": new, "up": l["id"], "imgs": []}
        for i, im in enumerate(ims):
            a = im.getchannel("A")
            o = im.copy()
            o.putalpha(ImageChops.multiply(a, part))
            q["imgs"].append(encode(erase(o, c.get("erase"), where, bad)))
            left = im.copy()
            left.putalpha(ImageChops.multiply(a, ImageChops.invert(gone)))
            ims[i] = fill(left, a, back, inner) if back else left
        l |= {"sp": key, "sd": old, "rig": True}
        sizes[q["id"]] = sizes[l["id"]]
        layers.insert(layers.index(l) + 1, q)
    l["imgs"] = [encode(i) for i in ims]


def points(l):
    """휜 길의 점을 {u, v, w}로"""
    return [{"u": q[0], "v": q[1], "w": q[2] if len(q) > 2 else l.get("gw", 70)} if isinstance(q, list) else {"w": l.get("gw", 70), **q} for q in l["way"]]


def way_line(l, o, sizes):
    """길을 이루는 점들 (가로, 세로, 너비), 장면 좌표. src/stage.js의 wayOf와 같습니다"""
    f, n = place(full(o), tall(o, sizes)), (math.cos(math.radians(l["ga"])), math.sin(math.radians(l["ga"])))
    P, W = [f(l.get("ex", .5), l.get("ey", .5))], [l.get("gw", 70)] + [q["w"] for q in l.get("way") or []]
    if not l.get("way"):
        return [(*P[0], W[0]), (P[0][0] + n[0] * l.get("deep", 180), P[0][1] + n[1] * l.get("deep", 180), W[0])]
    P += [f(q["u"], q["v"]) for q in l["way"]]
    g = math.dist(P[0], P[1])
    Q, out = [(P[0][0] - n[0] * g, P[0][1] - n[1] * g)] + P, [(*P[0], W[0])]
    for i in range(len(P) - 1):
        a, p, q, r = Q[i], Q[i + 1], Q[i + 2], Q[i + 3] if i + 3 < len(Q) else None
        def T(x, z):
            k = math.dist(p, q) / max(1e-6, math.dist(x, z))
            return (z[0] - x[0]) * k, (z[1] - x[1]) * k
        u = T(a, q) if i else (n[0] * g, n[1] * g)
        d = math.dist(p, q) or 1
        c = (q[0] - p[0]) / d, (q[1] - p[1]) / d
        k = 2 * (u[0] * c[0] + u[1] * c[1])
        v = T(p, r) if r else (k * c[0] - u[0], k * c[1] - u[1])
        for j in range(1, 25):
            t = j / 24
            h = 2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, -2 * t ** 3 + 3 * t * t, t ** 3 - t * t
            out.append((*(h[0] * p[m] + h[1] * u[m] + h[2] * q[m] + h[3] * v[m] for m in (0, 1)), W[i] + (W[i + 1] - W[i]) * t * t * (3 - 2 * t)))
    return out


def way_len(l, o, sizes):
    P = way_line(l, o, sizes)
    return round(min(900, max(10, sum(math.dist(a[:2], b[:2]) for a, b in zip(P, P[1:])))))


def girth(l, o, sizes):
    """걸리는 조각의 굵기와 입구의 너비, 둘 다 들어가는 방향에 수직으로 잰 장면 점"""
    t = math.radians(l["ga"])
    side = lambda P: (lambda s: max(s) - min(s))([-x * math.sin(t) + y * math.cos(t) for x, y in P])
    a = decode(l["imgs"][0]).getchannel("A").resize((128, 128), Image.BOX).load()
    f, g = place(full(l), tall(l, sizes)), place(full(o), tall(o, sizes))
    P = [f((x + i) / 128, (y + j) / 128) for y in range(128) for x in range(128) if a[x, y] > 110 for i, j in ((0, 0), (1, 1), (0, 1), (1, 0))]
    return side(P) if P else 0, side([g(*m) for m in l["mouth"]]) if l.get("mouth") else l.get("gw", 70)


def fits(l, o, sizes):
    """걸림이 뜻대로 될지 숫자로 미리 알려 줍니다"""
    q, (a, b) = full(l), girth(l, o, sizes)
    e, flex = (a - b) / 2, l.get("flex", 0)
    say = f"뚜껑이 {-e * 2:.0f}점 가늘어 벌어지지 않습니다" if e <= .5 else f"병목이 양쪽으로 {e * flex:.0f}점씩 벌어집니다" if flex else "좁은 곳에서 뚜껑이 눌립니다" if l.get("way") and l.get("squash") else f"양쪽 {e:.0f}점씩 벽을 뚫고 나옵니다. flex를 1로 하세요"
    print(f"걸림 {l['name']} → {o['name']}: 굵기 {a:.0f}, 입구 {b:.0f}. {say}")
    if not l.get("up") and not l.get("rig") and not l.get("lag"):
        T, E, n = place(q, tall(l, sizes))(q["tx"], q["ty"]), place(full(o), tall(o, sizes))(q["ex"], q["ey"]), (math.cos(math.radians(q["ga"])), math.sin(math.radians(q["ga"])))
        for i, k, name in ((0, "mx", "가로"), (1, "my", "세로")):
            need = abs(E[i] + n[i] * q["deep"] - T[i])
            if need > abs(q[k]) + 4:
                print(f"  마우스를 {name}로 끝까지 끌어도 {need - abs(q[k]):.0f}점 모자랍니다. {k}를 {math.ceil(need / 10) * 10} 이상으로 하거나 deep을 줄이세요")


# ---------- 표정 ----------
def overlay(base, new, cut=None):
    """새 그림을 원래 그림에 겹칩니다. 표정은 얼굴 일부만 다르므로, 나머지가 가장 잘 맞는 자리와 크기를 찾습니다(src/faces.js의 fit)."""
    bw, bh = base.size
    boxes, best = [(bw, bh, 0, 0)], None
    if cut:
        q = bw / cut[4]
        boxes.insert(0, (cut[0] * q, cut[1] * q, (cut[0] / 2 - cut[2] - cut[4] / 2) * q, (cut[1] / 2 - cut[3] - cut[5] / 2) * q))
    rng = np.random.default_rng(7)
    for w, h, X, Y in boxes:
        s = min(w / new.width, h / new.height)
        fw, fh, T, miss = new.width * s, new.height * s, (X, Y, 1.), 1e9
        for H0, rs, rz, dz, n in ((180, 14, .1, .02, 500), (360, 3, .015, .005, 900), (720, 2, .004, .002, 1200), (1440, 2, .002, .001, 1600)):
            z = min(1, H0 / bh)
            A = np.array(base.resize((max(8, round(bw * z)), max(8, round(bh * z))), Image.BOX)).astype(int)
            C = np.array(new.resize((max(8, round(fw * z)), max(8, round(fh * z))), Image.BOX)).astype(int)
            a, solid = A[..., :3], A[..., 3] >= 250
            e = np.zeros(solid.shape)
            e[1:-1, 1:-1] = np.abs(a[1:-1, 2:, 0] - a[1:-1, :-2, 0]) + np.abs(a[2:, 1:-1, 0] - a[:-2, 1:-1, 0])
            ok = np.zeros(solid.shape, bool)
            ok[2:-2, 2:-2] = (solid[2:-2, 1:-3] & solid[2:-2, 3:-1] & solid[2:-2, 2:-2]) & ((e[2:-2, 2:-2] >= 30) | (rng.random(solid.shape)[2:-2, 2:-2] < .15))
            ys, xs = np.nonzero(ok)
            if len(ys) < 30:
                break
            pick = rng.permutation(len(ys))[:n]
            ys, xs = ys[pick], xs[pick]
            ref, low, st = a[ys, xs], 1e18, 2 if rs > 9 else 1
            keep = T
            for q in range(-round(rz / dz), round(rz / dz) + 1):
                Z = T[2] * (1 + q * dz)
                for v in range(-rs, rs + 1, st):
                    for u in range(-rs, rs + 1, st):
                        tx, ty = T[0] * z + u, T[1] * z + v
                        x, y = ((xs - A.shape[1] / 2 - tx) / Z + fw * z / 2).astype(int), ((ys - A.shape[0] / 2 - ty) / Z + fh * z / 2).astype(int)
                        inn = (x >= 0) & (y >= 0) & (x < C.shape[1]) & (y < C.shape[0])
                        c = C[np.clip(y, 0, C.shape[0] - 1), np.clip(x, 0, C.shape[1] - 1)]
                        d = np.where(inn & (c[:, 3] >= 128), np.minimum(90, np.abs(c[:, :3] - ref).sum(1)), 90).sum()
                        if d < low:
                            low, keep = d, (tx / z, ty / z, Z)
            T, miss = keep, low / len(ys)
        if not best or miss < best[0]:
            best = miss, fw, fh, T
    miss, fw, fh, (tx, ty, Z) = best
    k = fw / new.width * Z # 결과 화소 -> 새 그림 화소
    x0, y0 = bw / 2 + tx - fw * Z / 2, bh / 2 + ty - fh * Z / 2
    return new.transform((bw, bh), Image.AFFINE, (1 / k, 0, -x0 / k, 0, 1 / k, -y0 / k), Image.BICUBIC), miss


def tint(base, new, pts, lum):
    """둘레에서 색이 어떻게 달라졌는지 배워 되돌립니다(src/faces.js의 match)."""
    w, h = base.size
    z = min(1, 360 / h)
    sw, sh = round(w * z), round(h * z)
    a, b = (np.array(i.resize((sw, sh), Image.BOX)).astype(float) for i in (base, new))
    P = [(x * z, y * z) for x, y in pts]
    m = Image.new("L", (sw, sh), 0)
    g = ImageDraw.Draw(m)
    g.polygon(P, 255)
    g.line(P + P[:2], 0, max(6, round(sh * .028)), "curve")
    m = np.array(m) > 5
    xs, ys = [p[0] for p in P], [p[1] for p in P]
    ex, ey = (max(xs) - min(xs)) * .5, (max(ys) - min(ys)) * .5
    at = np.zeros((sh, sw), bool)
    at[max(1, int(min(ys) - ey)):int(min(sh - 1, max(ys) + ey)), max(1, int(min(xs) - ex)):int(min(sw - 1, max(xs) + ex))] = True
    flat = np.zeros((sh, sw), bool)
    flat[:-1, :-1] = np.abs(a[:-1, :-1, 1] - a[:-1, 1:, 1]) + np.abs(a[:-1, :-1, 1] - a[1:, :-1, 1]) <= 14
    at &= ~m & flat & (a[..., 3] >= 250) & (b[..., 3] >= 250)
    if at.sum() < 40:
        return new
    luma = lambda c: c[..., 0] * .3 + c[..., 1] * .59 + c[..., 2] * .11
    bins = np.minimum(15, (luma(b)[at] // 16).astype(int))
    wt, G = 1 / np.maximum(at.sum() * .02, np.bincount(bins, minlength=16)[bins]), []
    for c in range(3):
        g, o, lim, p, q = 1., 0., 80., b[at][:, c], a[at][:, c]
        for _ in range(6):
            e = wt * (np.abs(q - g * p - o) <= lim)
            if not e.sum():
                break
            mp, mq = (e * p).sum() / e.sum(), (e * q).sum() / e.sum()
            var = (e * p * p).sum() / e.sum() - mp * mp
            g = min(1.6, max(.6, ((e * p * q).sum() / e.sum() - mp * mq) / var)) if var > 40 else 1.
            o, lim = mq - g * mp, max(14, lim * .6)
        G.append((g, o))
    mid = m & (b[..., 3] > 250) & (luma(b) > 70)
    T = np.median(b[mid][:, :3], 0) if mid.any() else np.full(3, 128.)
    off = lambda c: np.sqrt(((c[..., :3] - T) ** 2).sum(-1))
    R = np.stack([a[..., c] - G[c][0] * b[..., c] - G[c][1] for c in range(3)], -1)
    use = at & (off(b) <= 45) & (np.abs(R).max(-1) < 26)
    lv = [np.dstack([R * use[..., None], use * 1.])]
    while max(lv[-1].shape[:2]) > 2:
        q = lv[-1]
        q = np.pad(q, ((0, q.shape[0] % 2), (0, q.shape[1] % 2), (0, 0)))
        lv.append(q[::2, ::2] + q[1::2, ::2] + q[::2, 1::2] + q[1::2, 1::2])
    q = lv.pop()
    F = np.where(q[..., 3:] > 0, q[..., :3] / np.maximum(1e-9, q[..., 3:]), 0)
    size = lambda f, w, h: np.dstack([np.array(Image.fromarray(f[..., c].astype("float32")).resize((w, h), Image.BILINEAR)) for c in range(3)])
    while lv:
        q = lv.pop()
        up, k = size(F, q.shape[1], q.shape[0]), q[..., 3:]
        F = np.where(k > 0, up * .6 / (k + .6) + q[..., :3] / (k + .6), up)
    d = np.array(new).astype(float)
    e = np.exp(-(off(d) / 95) ** 2)[..., None]
    d[..., :3] = d[..., :3] * [g for g, _ in G] + [o for _, o in G] + e * (size(F, w, h) + lum)
    return Image.fromarray(np.clip(d + .5, 0, 255).astype("uint8"))


def patch(src, l, c, file, where, bad):
    """표정만 다른 그림에서 두른 자리만 떼어 냅니다."""
    p, pts = src.parent / str(file), c.get("shape")
    if not p.exists():
        return bad.append(f"{where}: 그림이 없습니다: {file}")
    if not (isinstance(pts, list) and len(pts) >= 3 and all(isinstance(q, list) and len(q) == 2 and all(map(is_num, q)) for q in pts)):
        return bad.append(f"{where}: shape는 바뀐 얼굴을 둘러싼 [[u, v], ...] 점 3개 이상이어야 합니다")
    need_numpy()
    base = decode(l["imgs"][0])
    w, h = base.size
    new, miss = overlay(base, Image.open(p).convert("RGBA"), l.get("cut"))
    if miss > 65:
        print(f"알림: {where}: 원래 그림과 잘 겹치지 않습니다. 같은 구도에서 얼굴만 다른 그림인지 확인하세요")
    pts, r = [(u * w, v * h) for u, v in pts], max(1.5, c.get("soft", 1.2) / 100 * h)
    new = tint(base, new, pts, c.get("lum", 0))
    m = Image.new("L", (w, h), 0)
    ImageDraw.Draw(m).polygon(pts, 255)
    a = ImageChops.multiply(new.getchannel("A"), m.filter(ImageFilter.GaussianBlur(r / 2)))
    new.putalpha(ImageChops.multiply(a, base.getchannel("A")))
    return encode(new)


def reactions(src, d, layers, sizes, bad):
    """반응과 표정, 눈 깜빡임, 말할 때 입"""
    out, by = [], {l["id"]: l for l in layers}
    def put(l, id, name, imgs, **o):
        i = layers.index(l) + 1
        rank = lambda q: {"talk": 1, "blink": 2}.get(q.get("fx"), 0)
        n = {"id": id, "name": name, "imgs": imgs, "w": l.get("w", 300), "x": l.get("x", 640), "y": l.get("y", 274), "wl": l["id"], **o}
        while i < len(layers) and layers[i].get("wl") == l["id"] and rank(layers[i]) <= rank(n):
            i += 1
        layers.insert(i, n)
        sizes[id] = sizes[l["id"]]
    def base(c, where):
        l = by.get(c.get("on")) or (None if c.get("on") else next((l for l in layers if l.get("rig") and not l.get("wl") and not l.get("sd")), layers[0]))
        if not l:
            bad.append(f"{where}: on이 가리키는 조각이 없습니다: {c.get('on')}")
        return l
    for n, m in enumerate(d.get("moods", []), 1):
        where, m = f"{n}번째 반응", dict(m)
        extra = set(m) - {"id", "name", "sig", "at", "lo", "hi", "hold", "fade", "say", "pic", "image", "on", "shape", "soft", "lum"}
        if extra:
            bad.append(f"{where}: 모르는 항목입니다: {', '.join(sorted(extra))}")
        if not re.fullmatch(r"[\w-]{1,24}", str(m.get("id", "")), re.A) or m["id"] in {q["id"] for q in out}:
            bad.append(f"{where}: 겹치지 않는 영문 id가 필요합니다: {m.get('id')}")
            continue
        if m.get("sig") not in SIG:
            bad.append(f"{where}: sig는 {', '.join(SIG)} 중 하나여야 합니다: {m.get('sig')}")
            continue
        q = {"id": m["id"], "name": m.get("name", m["id"]), "sig": m["sig"], "say": m.get("say", []), "pic": m.get("pic")}
        for k, v, lo, hi in (("at", SIG[m["sig"]], 0, 1), ("lo", 0, 0, 1), ("hi", 1, 0, 1), ("hold", 1, 0, 20), ("fade", .2, 0, 3)):
            q[k] = m.get(k, v)
            if not is_num(q[k]) or not lo <= q[k] <= hi:
                bad.append(f"{where}: {k}는 {lo}~{hi} 사이여야 합니다: {q[k]}")
        if not (isinstance(q["say"], list) and all(isinstance(t, str) for t in q["say"])):
            bad.append(f"{where}: say는 [\"할 말\", ...]이어야 합니다")
        if q["pic"] and not str(q["pic"]).startswith("data:"):
            f = src.parent / q["pic"]
            if f.exists():
                i = Image.open(f).convert("RGBA")
                i.thumbnail((420, 420), Image.LANCZOS)
                q["pic"] = encode(i)
            else:
                bad.append(f"{where}: 그림이 없습니다: {q['pic']}")
        out.append(q)
        if m.get("image"):
            l = base(m, where)
            u = l and patch(src, l, m, m["image"], where, bad)
            if u:
                put(l, "f_" + m["id"], "표정: " + q["name"], [u], mo=[m["id"]])
    for k, name in (("talk", "말할 때 입"), ("blink", "눈 깜빡임")):
        c = d.get(k)
        if c:
            l, files = base(c, k), c.get("images") or [c.get("image")]
            us = [patch(src, l, c, f, k, bad) for f in files] if l else []
            if us and all(us):
                put(l, "f_" + k, name, us, fx=k)
    ids = {q["id"] for q in out}
    for l in layers:
        for k in ("mo", "no"):
            for i in l.get(k) or []:
                if i not in ids:
                    bad.append(f"{l['name']}: {k}에 적은 반응이 없습니다: {i}")
    return out


def erase(im, strokes, where, bad):
    """지우개. [{"line": [[u,v],...], "r": 반지름}] 또는 [{"u","v","r"}]"""
    for c in strokes or []:
        line, r = c.get("line") or [[c.get("u"), c.get("v")]], c.get("r")
        if not (is_num(r) and 0 < r <= 1 and all(len(q) == 2 and all(map(is_num, q)) for q in line)):
            bad.append(f"{where}: erase는 u v 또는 line과, r(그림 높이의 비율)이 있어야 합니다: {c}")
            continue
        W0, H0 = im.size
        big, d = Image.new("L", (W0, H0), 255), r * H0
        g, pts = ImageDraw.Draw(big), [(u * W0, v * H0) for u, v in line]
        if len(pts) > 1:
            g.line(pts, 0, max(1, round(d * 2)))
        for x, y in pts:
            g.ellipse((x - d, y - d, x + d, y + d), 0)
        im = im.copy()
        im.putalpha(ImageChops.multiply(im.getchannel("A"), big.filter(ImageFilter.GaussianBlur(.8))))
    return im


def oval(m, ratio):
    """병목을 타원으로. {"u","v","ru","rv","r"}. ratio: 상대 그림의 세로/가로. 돌리기는 실제 모양 그대로"""
    t, R = math.radians(m.get("r", 0)), ratio
    return [[round(m["u"] + m["ru"] * math.cos(i / 36 * math.tau) * math.cos(t) - m["rv"] * R * math.sin(i / 36 * math.tau) * math.sin(t), 4),
             round(m["v"] + m["ru"] / R * math.cos(i / 36 * math.tau) * math.sin(t) + m["rv"] * math.sin(i / 36 * math.tau) * math.cos(t), 4)] for i in range(36)]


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
    sizes, ovals = {}, {}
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
            one = Image.open(io.BytesIO(b))
            if one.size != size:
                bad.append(f"{name}: images의 크기가 서로 다릅니다. 같은 그림판 크기로 맞추세요: {f} {one.size}, 첫 장 {size}")
            if mime == "image/webp" and max(size) <= 2400:
                imgs.append(f"data:{mime};base64," + base64.b64encode(b).decode())
            else: # 편집기처럼 긴 쪽 2400까지, webp로
                one = one.convert("RGBA")
                one.thumbnail((2400, 2400), Image.LANCZOS)
                imgs.append(encode(one))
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
        if isinstance(m, dict):
            if all(is_num(m.get(k)) for k in ("u", "v", "ru", "rv")):
                ovals[l["id"]], m = m, None  # 상대 그림의 크기를 다 안 뒤에 바꿉니다
                l["mouth"] = None
            else:
                bad.append(f"{name}: 타원 mouth는 u v ru rv(그림 안 비율)가 있어야 합니다: {m}")
                m = l["mouth"] = None
        if m is not None and not (isinstance(m, list) and 3 <= len(m) < 200 and all(isinstance(q, list) and len(q) == 2 and all(map(is_num, q)) for q in m)):
            bad.append(f"{name}: mouth는 [[u, v], ...] 점 3개 이상이어야 합니다")
            l["mouth"] = None
        if l.get("way") is not None:
            try:
                l["way"] = points(l)
                assert 1 <= len(l["way"]) <= 8 and all(set(q) == {"u", "v", "w"} and all(map(is_num, q.values())) and 2 <= q["w"] <= 600 for q in l["way"])
            except (AssertionError, TypeError, IndexError, KeyError):
                bad.append(f"{name}: way는 [[u, v, 너비], ...] 점 1~8개여야 합니다: {l['way']}")
                l["way"] = None
        if l.get("fx") not in (None, "blink", "talk"):
            bad.append(f"{name}: fx는 blink나 talk여야 합니다: {l['fx']}")
        spots, soften = l.pop("paint", None), l.pop("soften", 0)
        if not (isinstance(soften, int) and 0 <= soften <= 12):
            bad.append(f"{name}: soften은 0~12의 정수여야 합니다: {soften}")
            soften = 0
        if spots:
            l["soft"] = paint(spots, 1 / sizes[l["id"]] / l.get("tall", 1), name, bad, soften)
        for k in ("up", "clip", "to", "wl"):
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
            l.setdefault("flex", 0 if l.get("squash") else 1)  # 따로 안 적으면 뚜껑이 아니라 병목이 변합니다
            own, o = "deep" in l, by[l["to"]]
            if l["id"] in ovals:
                l["mouth"] = oval(ovals[l["id"]], sizes[o["id"]] * o.get("tall", 1))
            hook(l, by[l["to"]], sizes)
            if l.get("way") and not own: # 길이를 안 적으면 길 끝까지
                l["deep"] = way_len(l, by[l["to"]], sizes)
            for k, v in dict(ex=.5, ey=.5, gw=70, deep=180, mx=0, my=0).items(): # 편집기의 기본값
                l.setdefault(k, v)
    slits = dict(d.get("slits") or {})
    for l in layers:
        if l.get("sp") and l["sp"] not in slits:
            bad.append(f"{l['name']}: sp가 가리키는 가르기가 slits에 없습니다")
    bones = [] if bad else skeleton(d, layers, sizes, bad)
    rub, brush = {l["id"]: l.pop("erase", None) for l in layers}, {l["id"]: l.pop("influence", None) for l in layers}
    for l in [] if bad else list(layers):
        if l.get("split"):
            splits(l, layers, slits, bones, sizes, bad)
    for l in [] if bad else layers:
        if rub.get(l["id"]): # 가른 뒤에 지웁니다. 가르며 남은 자국을 다듬는 데 쓰기 좋게
            l["imgs"] = [encode(erase(decode(u), rub[l["id"]], l["name"], bad)) for u in l["imgs"]]
    groups = {}
    for l in layers:
        groups.setdefault(l.get("sp") or l["id"], []).append(l)
    for g in [] if bad else groups.values(): # 갈라진 조각들은 이어진 곳의 영향을 함께 씁니다
        if any(brush.get(l["id"]) for l in g):
            need_numpy()
            C = np.frombuffer(base64.b64decode(slits[g[0]["sp"]]), "uint8").reshape(N, N).astype(int) if g[0].get("sp") else look(decode(g[0]["imgs"][0]))
            Wt = {l["id"]: {i: np.frombuffer(base64.b64decode(t), "uint8").reshape(N, N).astype(float) for i, t in l["wt"].items()} if l.get("wt") else influence(full(l), tall(l, sizes), C, bones) for l in g}
            for l in g:
                if brush.get(l["id"]):
                    touch(Wt[l["id"]], brush[l["id"]], full(l), tall(l, sizes), bones, l["name"], bad)
                    for o in g:
                        if o is not l:
                            for i in Wt[l["id"]]:
                                if i in Wt[o["id"]]:
                                    Wt[o["id"]][i] = np.where(C & 32, Wt[l["id"]][i], Wt[o["id"]][i])
            for l in g:
                l["wt"], l["rig"] = {i: b64(a) for i, a in Wt[l["id"]].items()}, True
    moods = [] if bad else reactions(src, d, layers, sizes, bad)
    keys = {} if bad else poses(d, bones, layers, sizes, bad)
    rig = ({"bones": bones} if bones else {}) | ({"keys": keys} if keys else {}) | ({"slits": slits} if slits else {}) | ({"moods": moods} if moods else {}) | ({"corner": "off"} if d.get("corner") == "off" else {})
    extra = set(d) - {"guest", "layers", "bones", "keys", "slits", "human", "starter", "v", "moods", "blink", "talk", "corner"}
    if extra:
        bad.append(f"모르는 항목입니다: {', '.join(sorted(extra))}")
    if bad:
        sys.exit("고칠 곳이 있습니다.\n- " + "\n- ".join(bad))
    for l in layers:
        if l.get("to"):
            fits(l, by[l["to"]], sizes)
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
    out |= {k: d[k] for k in ("bones", "keys", "slits", "moods", "corner") if d.get(k)}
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
    left는 오려낸 자리: mend 둘레 색으로 메움, hole 비워 둠, keep 그대로 남김.
    조각마다 원래 그림판 크기 그대로 저장하므로, 모두 fit: height로 놓으면 자리가 맞습니다."""
    src = pathlib.Path(src)
    im = Image.open(src).convert("RGBA")
    W0, H0 = im.size
    for name, c in json.loads(pathlib.Path(plan).read_text("utf-8")).items():
        bad = []
        mask = select(im, c, name, bad)
        if bad or c.get("left", "mend") not in ("mend", "hole", "keep"):
            sys.exit("고칠 곳이 있습니다.\n- " + "\n- ".join(bad or [f"{name}: left는 mend, hole, keep 중 하나여야 합니다"]))
        edge = mask.filter(ImageFilter.GaussianBlur(c.get("soft", 1)))
        part = im.copy()
        part.putalpha(ImageChops.multiply(im.getchannel("A"), edge))
        out = src.with_name(f"{src.stem}_{name}.png")
        part.save(out)
        print(out)
        if c.get("left") == "keep":
            continue
        hole = mask.filter(ImageFilter.MaxFilter(max(1, W0 // 500) * 2 + 1))
        alpha, left = im.getchannel("A"), im.copy()
        left.putalpha(ImageChops.multiply(alpha, ImageChops.invert(hole)))
        # 이음새 근처만 메웁니다. 전부 메우면 조각이 움직일 때 뒤에 허연 자국이 보입니다
        near = 0 if c.get("left") == "hole" else c.get("fill", .06)
        im = fill(left, alpha, near) if near else left
    out = src.with_name(f"{src.stem}_남은것.png")
    im.save(out)
    print(out)


GATE = """async ([t, zoom, heat, id, open]) => { const pk = Stage.text2pack(t), l = pk.layers.find(q => q.id == id || q.name == id); if (!l || !l.to) return {no: pk.layers.filter(q => q.to).map(q => q.id + '(' + q.name + ')').join(', ') || '없음'};
  await Promise.all(pk.layers.flatMap(l => l.imgs).map(u => Stage.img(u).decode())); const o = pk.layers.find(q => q.id == l.to); if (open) { l.hid = false; pk.layers.splice(pk.layers.indexOf(l), 1); pk.layers.push(l) }
  const c = document.createElement('canvas'); c.width = 2560; c.height = 1290; const x = c.getContext('2d'), one = document.createElement('canvas'); one.width = 1280; one.height = 548; const g = one.getContext('2d'), tiny = document.createElement('canvas').getContext('2d');
  const s = {x: .5, y: .5, vx: 0, vy: 0, tx: .5, ty: .5, lag: .5, lagv: 0, lagy: .5, lagyv: 0, trustV: heat}; let T = 1, jump = 0, old = null; const I = new DOMMatrix(), a = l.ga * Math.PI / 180, n = [Math.cos(a), Math.sin(a)], t0 = Stage.spot(l, l.tx, l.ty, I), e0 = Stage.spot(o, l.ex, l.ey, I), side = (t0[0] - e0[0]) * -n[1] + (t0[1] - e0[1]) * n[0], away = (e0[0] - t0[0]) * n[0] + (e0[1] - t0[1]) * n[1], [zx, zy, z] = zoom || [(t0[0] + e0[0] * 3) / 4, (t0[1] + e0[1] * 3) / 4, 1.4];
  const step = () => { Stage.follow(s, 2200); T += 1 / 60; tiny.setTransform(.08, 0, 0, .08, 0, 0); Stage.draw(tiny, pk, s, T); const q = Stage.gate(pk, l.id); if (q && q.Z) { const v = [...q.Z.L, ...q.Z.R]; if (old) v.forEach((p, i) => jump = Math.max(jump, Math.abs(p - old[i]))); old = v } };
  let short = 0; const go = (d, k) => { const X = e0[0] - t0[0] + n[0] * d, Y = e0[1] - t0[1] + n[1] * d, f = (v, m) => m ? v / m / 2 : Math.abs(v) > 4 ? 9 : 0, hx = f(X, l.mx), hy = f(-Y, l.my); short = Math.max(short, Math.abs(hx) - .5, Math.abs(hy) - .5); const x0 = s.tx, y0 = s.ty, x1 = .5 + Math.max(-.5, Math.min(.5, hx)), y1 = .5 + Math.max(-.5, Math.min(.5, hy)); for (let i = 1; i <= k; i++) { s.tx = x0 + (x1 - x0) * i / k; s.ty = y0 + (y1 - y0) * i / k; step() } for (let i = 0; i < 25; i++) step() };
  const D = l.deep, list = [['떨어져 있을 때', -Math.min(away, 60)], ['닿아서 버틸 때', l.hard * .6], ['막 들어갔을 때', Math.max(l.hard * 1.3, D * .15)], ['절반', D * .5], ['3/4', D * .75], ['끝까지', D], ['되돌아 나올 때 절반', D * .5], ['입구 근처', D * .1], ['뺀 뒤', -60 - l.pull * 2]], rows = [];
  x.fillStyle = '#222'; x.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 20; i++) step(); list.forEach(([name, d], i) => { go(d, 40); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#4a4a4a'; g.fillRect(0, 0, 1280, 548); g.setTransform(z, 0, 0, z, 640 - zx * z, 274 - zy * z); T += 1e-4; Stage.draw(g, pk, s, T); const q = Stage.gate(pk, l.id), m = v => Math.max(0, ...v).toFixed(1);
    rows.push(name + ': ' + (q.on ? '들어감, 깊이 ' + Math.round(q.s) + ' / ' + Math.round(D) : q.touch ? '닿아서 버팀, 누른 힘 ' + Math.round(Math.min(1, q.p) * 100) + '%' : '떨어짐') + (q.Z ? ', 벌어짐 왼쪽 벽 ' + m(q.Z.L) + ' 오른쪽 벽 ' + m(q.Z.R) : '')); const px = (i % 3) * 854, py = Math.floor(i / 3) * 430; x.drawImage(one, px, py + 52, 844, 361); x.fillStyle = '#ffe08a'; x.font = '32px sans-serif'; x.fillText(name, px + 12, py + 38) });
  rows.push('한 프레임에 병목이 가장 크게 변한 정도: ' + jump.toFixed(1) + '점 (6보다 크면 튀어 보입니다)'); if (Math.abs(side) > l.gw / 2) rows.push('참고: 처음 자리가 입구의 옆으로 ' + Math.round(Math.abs(side)) + '점 비켜 있습니다'); if (short > .01) rows.push('손을 끝까지 끌어도 닿지 않는 장면이 있습니다. mx, my를 키우거나 deep을 줄이세요'); return {png: c.toDataURL(), rows} }"""


def preview(src, editor, out=None, zoom=None, heat=60, face=False, gate=None, inside=False):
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
        if gate:
            r = g.evaluate(GATE, [t, zoom, heat, gate, inside])
            b.close()
            if "no" in r:
                sys.exit(f"걸리는 조각이 아닙니다: {gate}. 있는 것: {r['no']}")
            Image.open(io.BytesIO(base64.b64decode(r["png"].split(",")[1]))).save(out)
            return print("\n".join([str(out), *r["rows"]]))
        zoom = zoom or (640, 274, 1)
        data = g.evaluate("""async ([t, [zx, zy, z], heat, face]) => { const pk = Stage.text2pack(t); await Promise.all(pk.layers.flatMap(l => l.imgs).map(u => Stage.img(u).decode()));
          const shots = [['가만히', 0, 0], ['왼쪽 끝', -1, 0], ['오른쪽 끝', 1, 0], ['위 끝', 0, 1], ['아래 끝', 0, -1], ['가운데로 돌아온 직후', 0, 0, 7], ['멈춘 뒤 1초', 0, 0, 60]], c = document.createElement('canvas'); c.width = 2560; c.height = 1290;
          const x = c.getContext('2d'), one = document.createElement('canvas'); one.width = 1280; one.height = 548; const g = one.getContext('2d'), tiny = document.createElement('canvas').getContext('2d'), s = {x: .5, y: .5, vx: 0, vy: 0, tx: .5, ty: .5, lag: .5, lagv: 0, lagy: .5, lagyv: 0, trustV: heat}; let T = 1;
          const step = () => { Stage.follow(s, 2200); T += 1 / 60; tiny.setTransform(.08, 0, 0, .08, 0, 0); Stage.draw(tiny, pk, s, T) }; // 중간은 작게 계산하고 찍을 때만 크게
          x.fillStyle = '#222'; x.fillRect(0, 0, c.width, c.height); shots.forEach(([n, X, Y, k], i) => { if (i == 5) { s.tx = 1; for (let q = 0; q < 40; q++) step() } s.tx = .5 + X / 2; s.ty = .5 + Y / 2;
            for (let q = 0; q < (k || 60); q++) step(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#4a4a4a'; g.fillRect(0, 0, 1280, 548); g.setTransform(z, 0, 0, z, 640 - zx * z, 274 - zy * z); T += 1e-4; Stage.draw(g, pk, s, T);
            const px = (i % 3) * 854, py = Math.floor(i / 3) * 430; x.drawImage(one, px, py + 52, 844, 361); x.fillStyle = '#ffe08a'; x.font = '32px sans-serif'; x.fillText(n, px + 12, py + 38) }); if (face) { x.fillStyle = '#222'; x.fillRect(0, 0, c.width, c.height); const list = [[null, '원래 얼굴'], ...(pk.moods || []).map(m => [m.id, m.name]), ['blink', '눈 깜빡임'], ['talk', '말할 때']].slice(0, 9); list.forEach(([id, n], i) => { const h = {x: .5, y: .5, vx: 0, vy: 0, lag: .5, lagv: 0, lagy: .5, lagyv: 0, trustV: heat, sp: 0, hold: true, tr: {}, face: id == 'blink' || id == 'talk' ? null : id, blink: id == 'blink', talkNow: id == 'talk'}; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#4a4a4a'; g.fillRect(0, 0, 1280, 548); g.setTransform(z, 0, 0, z, 640 - zx * z, 274 - zy * z); Stage.draw(g, pk, h, 1); const px = (i % 3) * 854, py = Math.floor(i / 3) * 430; x.drawImage(one, px, py + 52, 844, 361); x.fillStyle = '#ffe08a'; x.font = '32px sans-serif'; x.fillText(n, px + 12, py + 38) }) } return c.toDataURL() }""", [t, list(zoom), heat, face])
        b.close()
    im = Image.open(io.BytesIO(base64.b64decode(data.split(",")[1])))
    im.save(out)
    print(out)


def ruler(im, zoom, note=None):
    """그림의 한 곳을 확대하고 눈금을 그립니다. zoom: 가운데 u, v, 배율. 돌려주는 함수는 그림 안의 자리를 화면 자리로 바꿉니다."""
    W, H = im.size
    u, v, z = zoom
    k = 1200 / max(W, H) * z  # 원래 그림의 화소 하나가 화면에서 몇 점인지
    vw, vh = round(1200 * W / max(W, H)), round(1200 * H / max(W, H))
    x0, y0 = max(0, min(u * W - vw / k / 2, W - vw / k)), max(0, min(v * H - vh / k / 2, H - vh / k))
    bg = Image.new("RGBA", (vw, vh), (120, 120, 120, 255))
    bg.alpha_composite(im.convert("RGBA").resize((vw, vh), Image.LANCZOS if k < 1 else Image.BICUBIC, (x0, y0, min(W, x0 + vw / k), min(H, y0 + vh / k))))
    bg = bg.convert("RGB")
    d, font = ImageDraw.Draw(bg, "RGBA"), ImageFont.load_default(20)
    at = lambda a, b: ((a * W - x0) * k, (b * H - y0) * k)
    marks = []
    for n, size, o, axis in ((vw, W, x0, 0), (vh, H, y0, 1)):
        step = min((s for s in (.001, .002, .005, .01, .02, .05, .1) if s * size * k >= 85), default=.1)
        for i in range(int(o / size / step * 5), int((o + n / k) / size / step * 5) + 2):
            c, big = (i * step / 5 * size - o) * k, i % 5 == 0
            if 0 < c < n:
                d.line((c, 0, c, vh) if axis == 0 else (0, c, vw, c), (255, 220, 0, 190) if big else (90, 200, 255, 70), 1)
                if big and 30 < c < n - 20:
                    marks.append((("u", "v")[axis] + f"{i * step / 5:.3f}".rstrip("0").lstrip("0").rstrip(".").ljust(2, "0"), *((c, 14) if axis == 0 else (36, c))))
    if note:
        note(d, at, k)
    for t, x, y in marks: # 숫자는 바탕을 깔고 맨 위에
        a, b, c, e = d.textbbox((x, y), t, font, anchor="mm")
        d.rectangle((a - 4, b - 3, c + 4, e + 3), (20, 20, 20))
        d.text((x, y), t, (255, 235, 120), font, anchor="mm")
    return bg


def grid(src, zoom=(.5, .5, 1)):
    src = pathlib.Path(src)
    out = src.with_name(src.stem + "_grid.png")
    ruler(Image.open(src), zoom).save(out)
    print(out)


def show(src, who, zoom=(.5, .5, 1), bone=None):
    """묶은 파일에서 한 조각을 꺼내, 적은 자리들을 그림 위에 그립니다."""
    src = pathlib.Path(src)
    t = src.read_text("utf-8")
    d = json.loads(t[t.index("{"):t.rindex("}") + 1])
    L = {l["id"]: l for l in d["layers"]}
    l = L.get(who) or next((q for q in d["layers"] if q["name"] == who), None)
    if not l:
        sys.exit("그런 조각이 없습니다. 있는 조각: " + ", ".join(f"{q['id']}({q['name']})" for q in d["layers"]))
    ims = {i: decode(q["imgs"][0]) for i, q in L.items()}
    sizes = {i: im.height / im.width for i, im in ims.items()}
    q, h, im, bones = full(l), tall(l, sizes), ims[l["id"]], d.get("bones") or []
    un, B = unplace(q, h), next((b for b in bones if bone in (b["id"], b["name"])), None)
    if bone and not B:
        sys.exit("그런 뼈가 없습니다. 있는 뼈: " + ", ".join(f"{b['id']}({b['name']})" for b in bones))
    if B:
        need_numpy()
        C = np.frombuffer(base64.b64decode(d["slits"][l["sp"]]), "uint8").reshape(N, N).astype(int) if l.get("sp") else look(im)
        w = np.frombuffer(base64.b64decode(l["wt"][B["id"]]), "uint8").reshape(N, N) if l.get("wt") else influence(q, h, C, bones).get(B["id"], np.zeros((N, N)))
        m = Image.fromarray(np.clip(np.asarray(w) * .7, 0, 255).astype("uint8")).resize(im.size, Image.BICUBIC)
        im = im.convert("RGBA")
        red = Image.new("RGBA", im.size, (255, 40, 40, 255))
        red.putalpha(ImageChops.multiply(m, im.getchannel("A")))
        im.alpha_composite(red)
    rows = []

    def note(g, at, k):
        font, s = ImageFont.load_default(17), k * im.width / q["w"]  # s: 장면 점 하나가 화면에서 몇 점인지
        S = lambda p: at(*un(*p))

        def dot(p, c, name="", r=6):
            g.ellipse((p[0] - r, p[1] - r, p[0] + r, p[1] + r), c, (0, 0, 0))
            if name:
                a = g.textbbox((p[0] + 11, p[1] - 9), name, font)
                g.rectangle((a[0] - 3, a[1] - 2, a[2] + 3, a[3] + 2), (0, 0, 0, 170))
                g.text((p[0] + 11, p[1] - 9), name, c, font)
        for b in [b for b in bones if l.get("rig") and (not l.get("bs") or b["id"] in l["bs"])]:
            a, z = S((b["x"], b["y"])), S(tip(b))
            g.line((*a, *z), (0, 0, 0), 5)
            g.line((*a, *z), (120, 255, 140), 3)
            dot(a, (120, 255, 140), b["id"], 5)
            u, v = un(b["x"], b["y"])
            rows.append(f"뼈 {b['id']}: 관절 {u:.4f}, {v:.4f} 방향 {b['a']:.1f}도 길이 {b['len']:.0f}")
        for n, p in enumerate(l.get("pins") or [], 1):
            c = {"fix": (255, 120, 120), "move": (120, 200, 255), "soft": (255, 170, 240)}[p["k"]]
            dot(at(p["u"], p["v"]), c, f"{n} {p['k']}")
            if p["k"] == "soft":
                (x, y), r = at(p["u"], p["v"]), p["r"] * im.height * k
                g.ellipse((x - r, y - r, x + r, y + r), None, c, 2)
        for o in d["layers"]:
            if o.get("to") == l["id"]: # 이 조각에 걸리는 것: 입구와 길
                if o.get("mouth"):
                    P = [at(*p) for p in o["mouth"]]
                    g.line(P + P[:1], (0, 255, 255), 2)
                P, (a, b) = way_line(o, l, sizes), girth(o, l, sizes)
                for e in (1, -1):
                    side = []
                    for i, p in enumerate(P):
                        y, z = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]
                        m = math.dist(y[:2], z[:2]) or 1
                        side.append(S((p[0] - (z[1] - y[1]) / m * p[2] / 2 * e, p[1] + (z[0] - y[0]) / m * p[2] / 2 * e)))
                    g.line(side, (90, 170, 255), 2)
                g.line([S(p[:2]) for p in P], (90, 170, 255, 150), 1)
                f = place(q, h)
                for i, p in enumerate(o.get("way") or [], 1):
                    dot(at(p["u"], p["v"]), (90, 170, 255), f"{i} w{p['w']:g}", 4)
                E, c = S(P[0][:2]), math.radians(o["ga"] - q["r"])
                nx, ny = -math.sin(c) * a / 2 * s, math.cos(c) * a / 2 * s
                back = -14
                g.line((E[0] + nx + back * math.cos(c), E[1] + ny + back * math.sin(c), E[0] - nx + back * math.cos(c), E[1] - ny + back * math.sin(c)), (255, 170, 60), 4)
                dot(E, (0, 255, 255), f"mouth {b:.0f} / cap {a:.0f}", 5)
                rows.append(f"입구({o['name']}): {o['ex']:.4f}, {o['ey']:.4f} 방향 {o['ga']}도 너비 {b:.1f}, 뚜껑 굵기 {a:.1f}(주황 줄), 길 {way_len(o, l, sizes)}")
        if l.get("to") in L:
            T, c = at(q["tx"], q["ty"]), math.radians(q["ga"] - q["r"])
            g.line((*T, T[0] + math.cos(c) * 60, T[1] + math.sin(c) * 60), (120, 255, 140), 3)
            dot(T, (120, 255, 140), "tip")
            rows.append(f"끝점: {q['tx']:.4f}, {q['ty']:.4f} 들어가는 방향 {q['ga']}도")
    out = src.with_name(f"{src.stem}_{l['id']}_show.png")
    ruler(im, zoom, note).save(out)
    print("\n".join([str(out)] + rows))


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) in (2, 3) and a[0] == "pack":
        pack(*a[1:])
    elif len(a) == 3 and a[0] == "unpack":
        unpack(*a[1:])
    elif len(a) in (2, 3) and a[0] == "grid":
        try:
            zoom = [float(v) for v in a[2].removeprefix("--zoom=").split(",")] if len(a) > 2 else (.5, .5, 1)
            assert len(zoom) == 3 and zoom[2] >= 1
        except (ValueError, AssertionError):
            sys.exit(__doc__)
        grid(a[1], zoom)
    elif len(a) >= 3 and a[0] == "show":
        o = dict(q[2:].split("=", 1) for q in a[3:] if q.startswith("--") and "=" in q)
        try:
            zoom, bone = [float(v) for v in o.pop("zoom", ".5,.5,1").split(",")], o.pop("bone", None)
            assert len(zoom) == 3 and zoom[2] >= 1 and not o
        except (ValueError, AssertionError):
            sys.exit(__doc__)
        show(a[1], a[2], zoom, bone)
    elif len(a) == 3 and a[0] == "cut":
        cut(*a[1:])
    elif a[:1] == ["preview"]:
        face, inside, a = "--faces" in a, "--open" in a, [q for q in a if q not in ("--faces", "--open")]
        o = dict(q[2:].split("=", 1) for q in a if q.startswith("--") and "=" in q)
        a = [q for q in a[1:] if not q.startswith("--")]
        try:
            zoom, heat, gate = [float(v) for v in o.pop("zoom").split(",")] if "zoom" in o else None, float(o.pop("heat", 60)), o.pop("gate", None)
            assert (not zoom or len(zoom) == 3 and zoom[2] > 0) and not o and (gate or not inside) and len(a) in (2, 3)
        except (ValueError, AssertionError):
            sys.exit(__doc__)
        preview(*a, zoom=zoom, heat=heat, face=face, gate=gate, inside=inside)
    else:
        sys.exit(__doc__)
