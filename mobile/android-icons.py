"""Generate the legacy Android launcher PNGs without extra dependencies."""
from pathlib import Path
import struct
import zlib

ROOT = Path(__file__).parent / "android/app/src/main/res"
HEX = [(50,10),(84,29),(84,69),(50,90),(16,70),(16,30)]
F = [(35,72),(35,29),(68,29),(68,36),(43,36),(43,46),(64,46),(64,53),(43,53),(43,72)]

def inside(x, y, points):
    hit = False
    j = len(points) - 1
    for i, (a, b) in enumerate(points):
        c, d = points[j]
        if (b > y) != (d > y) and x < (c-a)*(y-b)/(d-b)+a:
            hit = not hit
        j = i
    return hit

def edge(x, y, a, b):
    dx, dy = b[0]-a[0], b[1]-a[1]
    t = max(0, min(1, ((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)))
    return (x-a[0]-t*dx)**2 + (y-a[1]-t*dy)**2 < 2.25

def chunk(name, data):
    name = name.encode()
    return struct.pack(">I", len(data)) + name + data + struct.pack(">I", zlib.crc32(name+data))

def icon(size, rounded):
    data = bytearray()
    for y in range(size):
        data.append(0)
        for x in range(size):
            px, py = x*100/size, y*100/size
            lit = inside(px, py, F) or any(edge(px, py, a, HEX[(i+1)%6]) for i, a in enumerate(HEX))
            alpha = 0 if rounded and (px-50)**2+(py-50)**2 > 2500 else 255
            data.extend((int(157-py*.6), int(245-py*.8), 245, alpha) if lit else (20,35,56,alpha))
    header = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk("IHDR",header) + chunk("IDAT",zlib.compress(data)) + chunk("IEND",b"")

for density, size in [("mdpi",48),("hdpi",72),("xhdpi",96),("xxhdpi",144),("xxxhdpi",192)]:
    folder = ROOT / ("mipmap-" + density)
    (folder / "ic_launcher.png").write_bytes(icon(size, False))
    (folder / "ic_launcher_round.png").write_bytes(icon(size, True))
