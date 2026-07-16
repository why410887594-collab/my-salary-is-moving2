import os, subprocess
from PIL import Image, ImageDraw, ImageFont

OUT = "/Users/one/WorkBuddy/2026-07-16-03-41-22/salary-app/build"
os.makedirs(OUT, exist_ok=True)
S = 1024
R = 200  # 圆角半径

def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

TOP = (244, 215, 142)   # 顶部亮金
BOT = (212, 162, 56)    # 底部暗金
EDGE = (176, 130, 40)   # 描边深金
SHADOW = (52, 36, 12, 150)
TEXT = (42, 30, 10, 255)

# 1) 竖向金色渐变
grad = Image.new("RGBA", (S, S))
px = grad.load()
for y in range(S):
    t = y / (S - 1)
    c = lerp(TOP, BOT, t)
    for x in range(S):
        px[x, y] = (c[0], c[1], c[2], 255)

# 2) 圆角遮罩 + 合成
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=R, fill=255)
base = Image.new("RGBA", (S, S), (0, 0, 0, 0))
base.paste(grad, (0, 0), mask)

# 3) 描边
ImageDraw.Draw(base).rounded_rectangle([6, 6, S - 7, S - 7], radius=R - 6, outline=EDGE, width=10)

# 4) 文字「薪」：先阴影后主字，居中
font = ImageFont.truetype("/System/Library/Fonts/STHeiti Medium.ttc", 720, index=0)
txt = "薪"
sh = Image.new("RGBA", (S, S), (0, 0, 0, 0))
sd = ImageDraw.Draw(sh)
bbox = sd.textbbox((0, 0), txt, font=font)
tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
cx = (S - tw) / 2 - bbox[0]
cy = (S - th) / 2 - bbox[1]
sd.text((cx + 7, cy + 9), txt, font=font, fill=SHADOW)
ImageDraw.Draw(base).text((cx, cy), txt, font=font, fill=TEXT)
base = Image.alpha_composite(sh, base)

base.save(os.path.join(OUT, "icon-1024.png"))

# 5) 生成 iconset（Mac .icns 所需多尺寸）
iconset = os.path.join(OUT, "AppIcon.iconset")
os.makedirs(iconset, exist_ok=True)
def save_at(size, name):
    base.resize((size, size), Image.LANCZOS).save(os.path.join(iconset, name))
for s in [16, 32, 64, 128, 256, 512, 1024]:
    save_at(s, f"icon_{s}x{s}.png")
save_at(32, "icon_16x16@2x.png")
save_at(64, "icon_32x32@2x.png")
save_at(256, "icon_128x128@2x.png")
save_at(512, "icon_256x256@2x.png")
save_at(1024, "icon_512x512@2x.png")

# 6) iconutil 合成 .icns
icns = os.path.join(OUT, "icon.icns")
if os.path.exists(icns):
    os.remove(icns)
subprocess.run(["iconutil", "-c", "icns", iconset, "-o", icns], check=True)
print("ICNS bytes:", os.path.getsize(icns))

# 7) Windows .ico（多尺寸）
ico = os.path.join(OUT, "icon.ico")
base.resize((256, 256), Image.LANCZOS).save(
    ico, sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
)
print("ICO bytes:", os.path.getsize(ico))
print("DONE")
