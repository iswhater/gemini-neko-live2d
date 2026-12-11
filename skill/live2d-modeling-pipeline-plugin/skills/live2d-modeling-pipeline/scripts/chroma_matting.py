"""
Reusable studio-grade chroma-key (#00FF00) alpha matting & analytical foreground
color recovery (zero green fringe) for Live2D multi-pass part extraction.

Usage (Python API):
    from chroma_matting import chroma_key_rgba
    rgba = chroma_key_rgba(Image.open("raw_pass_green.png"))
    rgba.save("clean_part.png")

Usage (CLI):
    python chroma_matting.py input.png output.png [--t-low 24] [--t-high 140]
"""
from __future__ import annotations
import argparse
from PIL import Image


def chroma_key_rgba(
    img: Image.Image,
    t_low: float = 24.0,
    t_high: float = 140.0,
    despill_margin: int = 6,
) -> Image.Image:
    """
    Convert an RGB image on a flat #00FF00 chroma-key green background into a
    clean, fringe-free straight-alpha RGBA image using analytical foreground recovery.
    Separates even pure white lace, stockings, and sclera cleanly via G - max(R, B).
    """
    rgb = img.convert("RGB")
    w, h = rgb.size
    src = rgb.tobytes()

    out = bytearray(w * h * 4)
    inv_span = 1.0 / max(1.0, (t_high - t_low))

    for idx in range(w * h):
        p3 = idx * 3
        p4 = idx * 4
        r = src[p3]
        g = src[p3 + 1]
        b = src[p3 + 2]

        max_rb = r if r >= b else b
        ge = g - max_rb

        if ge <= t_low:
            out[p4] = r
            out[p4 + 1] = min(g, max_rb + despill_margin) if ge > despill_margin else g
            out[p4 + 2] = b
            out[p4 + 3] = 255
        elif ge >= t_high:
            out[p4] = 0
            out[p4 + 1] = 0
            out[p4 + 2] = 0
            out[p4 + 3] = 0
        else:
            t = (ge - t_low) * inv_span
            a = 1.0 - (t * t * (3.0 - 2.0 * t))
            alpha_i = int(round(a * 255.0))
            if alpha_i <= 2:
                out[p4] = out[p4 + 1] = out[p4 + 2] = out[p4 + 3] = 0
            else:
                inv_a = 1.0 / max(a, 0.08)
                fr = min(255, max(0, int(round(r * inv_a))))
                fb = min(255, max(0, int(round(b * inv_a))))
                fg_raw = int(round((g - (1.0 - a) * 255.0) * inv_a))
                fg_cap = max(fr, fb) + despill_margin
                fg = min(255, max(0, min(fg_raw, fg_cap)))
                out[p4] = fr
                out[p4 + 1] = fg
                out[p4 + 2] = fb
                out[p4 + 3] = alpha_i

    res = Image.frombytes("RGBA", (w, h), bytes(out))
    return despill_edge_halo(res, margin=despill_margin)


def despill_edge_halo(rgba: Image.Image, margin: int = 4) -> Image.Image:
    """Suppress residual JPEG chroma-bleed green halo on pixels touching transparency."""
    w, h = rgba.size
    buf = bytearray(rgba.tobytes())

    def alpha_at(x: int, y: int) -> int:
        return buf[(y * w + x) * 4 + 3]

    for y in range(1, h - 1):
        row = y * w
        for x in range(1, w - 1):
            p4 = (row + x) * 4
            a = buf[p4 + 3]
            if a == 0:
                continue
            if (
                a < 245
                or alpha_at(x - 1, y) < 200
                or alpha_at(x + 1, y) < 200
                or alpha_at(x, y - 1) < 200
                or alpha_at(x, y + 1) < 200
            ):
                r, g, b = buf[p4], buf[p4 + 1], buf[p4 + 2]
                cap = (r if r >= b else b) + margin
                if g > cap:
                    buf[p4 + 1] = min(255, cap)
    return Image.frombytes("RGBA", (w, h), bytes(buf))


def normalize_straight_blush(
    rgba: Image.Image,
    blush_rgb: tuple[int, int, int] = (255, 130, 148),
    max_alpha: int = 145,
) -> Image.Image:
    """Prevent 'black blush' in Cubism/WebGL by enforcing pure warm coral-pink RGB
    with alpha-only intensity modulation."""
    w, h = rgba.size
    src = rgba.tobytes()
    out = bytearray(w * h * 4)
    br, bg, bb = blush_rgb
    scale = max_alpha / 255.0
    for idx in range(w * h):
        p4 = idx * 4
        a = int(round(src[p4 + 3] * scale))
        if a > 0:
            out[p4] = br
            out[p4 + 1] = bg
            out[p4 + 2] = bb
            out[p4 + 3] = a
    return Image.frombytes("RGBA", (w, h), bytes(out))


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Chroma-key (#00FF00) RGBA extraction with analytical despill")
    ap.add_argument("input", help="Input RGB image on #00FF00 background")
    ap.add_argument("output", help="Output clean RGBA PNG")
    ap.add_argument("--t-low", type=float, default=24.0)
    ap.add_argument("--t-high", type=float, default=140.0)
    ap.add_argument("--despill", type=int, default=6)
    args = ap.parse_args()
    res = chroma_key_rgba(Image.open(args.input), args.t_low, args.t_high, args.despill)
    res.save(args.output, "PNG")
    print(f"[chroma_matting] Saved fringe-free RGBA: {args.output}")
