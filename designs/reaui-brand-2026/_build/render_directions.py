#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ReaUI 艺术字 LOGO · 风格推荐轮方向稿
本地参数化路径手绘，不使用生成图；三条方向全部亮色主导。
"""
import math
import os
from PIL import Image, ImageDraw, ImageFont

SS = 2
S = 1024
OUT = "/Users/zhangyong/workspace/rea.ui/designs/reaui-brand-2026"
os.makedirs(os.path.join(OUT, "_build"), exist_ok=True)

PAPER = "#FFF8E4"
WHITE = "#FFFFFF"
A_MAIN = "#FF3D6E"
B_MAIN = "#7C5CFF"
B_LIGHT = "#CDBBFF"
C_MAIN = "#FFD620"
C_EDGE = "#3B6BE0"      # 亮蓝，≤8% 仅用于手绘结构线（无暗色）
C_CYAN = "#22C7D6"
C_LIME = "#B6E821"
C_PINK = "#FF8FA3"
INK = "#4A5680"
INK_LIGHT = "#7B86A8"
FONT_ZH = "/System/Library/Fonts/Hiragino Sans GB.ttc"
FONT_EN = "/System/Library/Fonts/HelveticaNeue.ttc"


def sc(v):
    return int(round(v * SS))


def arc_pts(cx, cy, rx, ry, a0, a1, n=64):
    out = []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n)
        out.append((cx + rx * math.cos(a), cy + ry * math.sin(a)))
    return out


def quad(p0, p1, p2, n=28):
    out = []
    for i in range(n + 1):
        t = i / n
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]
        out.append((x, y))
    return out


def jitter(pts, amp=4.0):
    out = []
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        t = i / max(1, n - 1)
        j = amp * (math.sin(5 * math.pi * t + 0.7) + 0.55 * math.sin(11 * math.pi * t + 1.9))
        px, py = pts[i - 1] if i > 0 else pts[0]
        nx, ny = pts[min(i + 1, n - 1)]
        dx, dy = nx - px, ny - py
        length = math.hypot(dx, dy) or 1
        out.append((x - dy / length * j, y + dx / length * j))
    return out


class Cv:
    def __init__(self, bg=PAPER):
        self.im = Image.new("RGB", (S * SS, S * SS), bg)
        self.d = ImageDraw.Draw(self.im)

    def line(self, pts, w, color, caps=True):
        q = [(sc(x), sc(y)) for x, y in pts]
        self.d.line(q, fill=color, width=sc(w), joint="curve")
        if caps:
            for x, y in (pts[0], pts[-1]):
                self.dot(x, y, w / 2, color)

    def dot(self, x, y, r, color):
        self.d.ellipse([sc(x - r), sc(y - r), sc(x + r), sc(y + r)], fill=color)

    def poly(self, pts, color):
        self.d.polygon([(sc(x), sc(y)) for x, y in pts], fill=color)

    def rect(self, box, color, radius=0):
        b = [sc(v) for v in box]
        if radius:
            self.d.rounded_rectangle(b, radius=sc(radius), fill=color)
        else:
            self.d.rectangle(b, fill=color)

    def outline_rect(self, box, color, width=8, radius=0):
        b = [sc(v) for v in box]
        if radius:
            self.d.rounded_rectangle(b, radius=sc(radius), outline=color, width=sc(width))
        else:
            self.d.rectangle(b, outline=color, width=sc(width))

    def star(self, cx, cy, r, color):
        pts = []
        for i in range(8):
            a = math.pi / 4 * i - math.pi / 2
            rr = r if i % 2 == 0 else r * 0.34
            pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
        self.poly(pts, color)

    def spaced_text(self, text, x, y, size, color, tracking, font_path):
        f = ImageFont.truetype(font_path, sc(size), index=0)
        for ch in text:
            self.d.text((sc(x), sc(y)), ch, font=f, fill=color)
            x += tracking

    def save(self, name):
        path = os.path.join(OUT, name)
        self.im.resize((S, S), Image.LANCZOS).save(path)
        return path


def direction_a():
    """A · 折返回环字：精确单线 art lettering 横排 reaUI，a 的右竖向上折成方环箭头。"""
    c = Cv()
    W = 62
    # r
    c.line([(80, 660), (80, 390)], W, A_MAIN)
    c.line(quad((80, 480), (132, 362), (204, 362)), W, A_MAIN)
    # e
    c.line(arc_pts(300, 525, 80, 135, 42, 318, 64), W, A_MAIN)
    c.line([(220, 525), (370, 525)], W, A_MAIN)
    # a
    c.line(arc_pts(470, 525, 80, 135, 0, 360, 80), W, A_MAIN, caps=False)
    c.line([(550, 350), (550, 660)], W, A_MAIN)
    # U
    c.line([(670, 390), (670, 570)] + arc_pts(724, 570, 54, 60, 180, 0, 30) + [(778, 390)], W, A_MAIN)
    # I
    c.line([(860, 390), (950, 390)], W, A_MAIN)
    c.line([(905, 390), (905, 660)], W, A_MAIN)
    c.line([(860, 660), (950, 660)], W, A_MAIN)
    # 折返回环：笔画不收笔，绕成缺一口的方环，箭头指回起点 = 画布改完回到代码
    c.line([(550, 350), (550, 190), (690, 190), (690, 330), (580, 330)], 38, A_MAIN)
    # 负形箭头：在环的粗笔画里挖出回路方向，外轮廓一笔不改
    c.poly([(598, 330), (628, 313), (628, 347)], PAPER)
    # 图形之外的副标（整行排版，不做逐字拆写）
    f = ImageFont.truetype(FONT_EN, sc(28), index=0)
    label = "DESIGN SOURCE IS CODE"
    bbox = c.d.textbbox((0, 0), label, font=f)
    tw = (bbox[2] - bbox[0]) / SS
    c.d.text((sc((S - tw) / 2), sc(782)), label, font=f, fill=A_MAIN)
    return c.save("direction-A-loop-counter.png")


def direction_b():
    """B · 断笔扫描字：离散几何大写 REAUI，一行断笔扫描线横贯，行尾一枚光标。"""
    c = Cv()
    M, L = B_MAIN, B_LIGHT
    xs = [111, 279, 447, 615, 783]

    def R(x):
        c.rect((x, 300, x + 54, 700), M)
        c.rect((x, 300, x + 130, 354), M)
        c.rect((x + 76, 300, x + 130, 500), M)
        c.rect((x, 460, x + 130, 514), M)
        c.poly([(x + 62, 514), (x + 104, 514), (x + 130, 700), (x + 88, 700)], M)

    def E(x):
        c.rect((x, 300, x + 54, 700), M)
        c.rect((x, 300, x + 130, 354), M)
        c.rect((x, 460, x + 112, 514), M)
        c.rect((x, 646, x + 130, 700), M)

    def A(x):
        c.poly([(x, 700), (x + 46, 700), (x + 70, 300), (x + 24, 300)], M)
        c.poly([(x + 70, 300), (x + 106, 300), (x + 130, 700), (x + 84, 700)], M)
        c.rect((x + 34, 486, x + 96, 540), M)
        c.poly([(x + 50, 470), (x + 65, 392), (x + 80, 470)], L)

    def U(x):
        c.rect((x, 300, x + 54, 646), M)
        c.rect((x + 76, 300, x + 130, 646), M)
        c.rect((x, 646, x + 130, 700), M)

    def I(x):
        c.rect((x, 300, x + 130, 354), M)
        c.rect((x + 38, 300, x + 92, 700), M)
        c.rect((x, 646, x + 130, 700), M)

    for fn, x in zip((R, E, A, U, I), xs):
        fn(x)
    # 断笔扫描线：一行源码把字切开，仍完整可读
    c.rect((70, 494, 954, 508), PAPER)
    # 行尾光标
    c.rect((930, 480, 966, 522), M)
    return c.save("direction-B-stencil-scanline.png")


def direction_c():
    """C · 手绘亮色字：抖动压感笔画 rea + UI，精确选区框与手绘字同框。"""
    c = Cv()
    W = 80
    strokes = [
        [(170, 660), (170, 340)],
        quad((170, 460), (215, 330), (285, 330)),
        arc_pts(420, 500, 90, 130, 42, 318, 64),
        [(330, 500), (500, 500)],
        arc_pts(650, 500, 90, 130, 0, 360, 80),
        [(740, 320), (740, 680)],
    ]
    qs = [jitter(s, 4.0) for s in strokes]
    # 两遍绘制：先全部亮蓝底线，再全部亮黄主笔，交叉处不留描边网格
    for q in qs:
        c.line(q, W + 14, C_EDGE)
    for q in qs:
        c.line(q, W, C_MAIN)
    # 字外的精确选区框 + 四角缩放手柄（人味笔画与编辑器框线同框）
    c.outline_rect((100, 230, 810, 740), C_CYAN, 8, 22)
    for hx, hy in ((100, 230), (810, 230), (100, 740), (810, 740)):
        c.rect((hx - 10, hy - 10, hx + 10, hy + 10), C_LIME, 3)
    # 框外的手账星
    c.star(900, 170, 40, "#FF5A8A")
    # 下行手绘小 UI
    w2 = 40
    small_u = [(390, 790), (390, 858)] + arc_pts(440, 858, 50, 40, 180, 0, 26) + [(490, 790)]
    q = jitter(small_u, 3.0)
    c.line(q, w2 + 10, C_EDGE)
    c.line(q, w2, C_MAIN)
    qi = jitter([(610, 790), (610, 890)], 3.0)
    c.line(qi, w2 + 10, C_EDGE)
    c.line(qi, w2, C_MAIN)
    c.line([(588, 790), (632, 790)], w2, C_MAIN)
    c.line([(588, 890), (632, 890)], w2, C_MAIN)
    return c.save("direction-C-handdrawn-bright.png")


def zh(size):
    return ImageFont.truetype(FONT_ZH, size, index=0)


def wrapped(d, text, x, y, font, color, per_line, line_h):
    for i in range(0, len(text), per_line):
        d.text((x, y + (i // per_line) * line_h), text[i:i + per_line], font=font, fill=color)


def comparison(items):
    W, H = 1800, 1260
    im = Image.new("RGB", (W, H), "#F2F5FF")
    d = ImageDraw.Draw(im)
    d.text((60, 36), "ReaUI · 三条艺术字方向", font=zh(46), fill=INK)
    d.text((60, 98), "亮色主导 / 本地参数化手绘 / 无暗色 / 无生成图", font=zh(20), fill=INK_LIGHT)
    for i, it in enumerate(items):
        x0 = 60 + i * 580
        d.rounded_rectangle([x0, 150, x0 + 540, 1180], radius=26, fill=WHITE)
        d.rounded_rectangle([x0, 150, x0 + 540, 162], radius=6, fill=it["color"])
        d.text((x0 + 30, 186), it["name"], font=zh(28), fill=INK)
        if it["pick"]:
            d.rounded_rectangle([x0 + 404, 184, x0 + 510, 226], radius=21, fill=it["color"])
            d.text((x0 + 424, 190), "主推", font=zh(20), fill=WHITE)
        thumb = Image.open(it["path"]).convert("RGB").resize((480, 480), Image.LANCZOS)
        im.paste(thumb, (x0 + 30, 240))
        bw = (thumb.resize((96, 96), Image.LANCZOS).convert("L")
              .point(lambda v: 255 if v > 232 else 0).convert("RGB"))
        im.paste(bw, (x0 + 30, 744))
        d.text((x0 + 140, 750), "黑白 32px 剪影", font=zh(20), fill=INK)
        d.text((x0 + 140, 782), "先立形状，再上颜色", font=zh(17), fill=INK_LIGHT)
        d.rounded_rectangle([x0 + 30, 852, x0 + 90, 892], radius=8, fill=it["color"])
        d.text((x0 + 106, 856), it["hex"], font=zh(20), fill=INK)
        wrapped(d, "巧思 · " + it["idea"], x0 + 30, 914, zh(20), INK, 23, 30)
        wrapped(d, "代价 · " + it["cost"], x0 + 30, 1010, zh(17), INK_LIGHT, 27, 27)
    path = os.path.join(OUT, "direction-comparison.png")
    im.save(path)
    return path


if __name__ == "__main__":
    a = direction_a()
    b = direction_b()
    cc = direction_c()
    items = [
        {"name": "A · 折返回环字", "color": A_MAIN, "hex": "#FF3D6E 亮玫红", "pick": True,
         "path": a,
         "idea": "a 的右竖不收笔，向上折成方环箭头：画布改完仍回到代码。",
         "cost": "折返环在 32px 退化成短线，需缩写版；横排字标留白偏多。"},
        {"name": "B · 断笔扫描字", "color": B_MAIN, "hex": "#7C5CFF 亮紫", "pick": False,
         "path": b,
         "idea": "一行源码把 REAUI 齐腰切断仍可读，行尾停着一枚光标。",
         "cost": "断笔在 32px 消失，需实字版；五个大写字母靠网格精度。"},
        {"name": "C · 手绘亮色字", "color": C_MAIN, "hex": "#FFD620 亮黄", "pick": False,
         "path": cc,
         "idea": "手绘字被一枚精确选区框框住，人味笔画与编辑器同框。",
         "cost": "16px 退化成色团，App 图标需另出亮色圆底版；四态要重做。"},
    ]
    print(comparison(items))
    for p in (a, b, cc):
        print(p)
