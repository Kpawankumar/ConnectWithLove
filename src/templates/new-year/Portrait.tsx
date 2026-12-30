import { useEffect, useRef } from "react";

function surface(width: number, height = width) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c.getContext("2d")!;
}
function flower() {
  const brush = surface(48);
  brush.translate(24, 24);
  brush.fillStyle = "white";
  for (let i = 0; i < 8; i++) {
    brush.rotate(Math.PI / 4);
    brush.beginPath();
    brush.ellipse(0, 11, 5, 12, 0, 0, Math.PI * 2);
    brush.fill();
  }
  brush.fillStyle = "#ffe79b";
  brush.beginPath();
  brush.arc(0, 0, 6, 0, Math.PI * 2);
  brush.fill();
  return brush.canvas;
}

const ease = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

export default function Portrait({
  src,
  still,
}: {
  src: string;
  still: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const img = new Image();
    let frame = 0,
      disposed = false;
    const compact = navigator.hardwareConcurrency <= 4 || innerWidth < 650;
    const bloom = flower();
    let elapsed = 0;
    function resize() {
      if (
        disposed ||
        !canvas ||
        !ctx ||
        !canvas.clientWidth ||
        !canvas.clientHeight
      )
        return;
      cancelAnimationFrame(frame);
      const scale = Math.min(
        devicePixelRatio || 1,
        (compact ? 1280 : 1860) /
          Math.max(canvas.clientWidth, canvas.clientHeight),
      );
      const w = (canvas.width = Math.round(canvas.clientWidth * scale)),
        h = (canvas.height = Math.round(canvas.clientHeight * scale));
      const unit = Math.min(w, h);
      const picture = surface(w, h);
      const hasImage = img.naturalWidth > 0;
      if (hasImage) {
        const cover = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        const iw = img.naturalWidth * cover,
          ih = img.naturalHeight * cover;
        picture.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
      }
      const spacing = Math.sqrt((w * h) / (compact ? 4200 : 8000));
      const nx = Math.ceil(w / spacing) + 2,
        ny = Math.ceil(h / spacing) + 2;
      const tile = 16;
      const atlas = surface(nx * tile, ny * tile);
      const dots = Array.from({ length: nx * ny }, (_, i) => {
        const col = i % nx,
          row = Math.floor(i / nx);
        const x = (col - 0.5) * spacing,
          y = (row - 0.5) * spacing;
        const sx = col * tile,
          sy = row * tile;
        atlas.drawImage(bloom, sx, sy, tile, tile);
        const a = Math.random() * 2 * Math.PI;
        const r = i % 8 === 0 ? 1 : Math.sqrt(Math.random());
        const phase = Math.random() * Math.PI * 2;
        // Rays intersect the viewport perimeter, then continue beyond it.
        const dx = Math.cos(phase),
          dy = Math.sin(phase);
        const reach =
          (0.6 + Math.random() * 0.21) /
          Math.max(Math.abs(dx) / w, Math.abs(dy) / h);
        return {
          x,
          y,
          sx,
          sy,
          phase,
          dx: dx * reach,
          dy: dy * reach,
          hx: Math.sin(a) ** 3 * r,
          hy:
            ((-13 * Math.cos(a) +
              5 * Math.cos(2 * a) +
              2 * Math.cos(3 * a) +
              Math.cos(4 * a)) *
              r) /
              16 -
            0.12,
          rim: r > 0.97,
          delay: Math.random(),
          color: i % 4,
        };
      });
      atlas.globalCompositeOperation = "source-in";
      atlas.drawImage(picture.canvas, 0, 0, nx * tile, ny * tile);
      const flowers = ["#ff779b", "#ffd4a2", "#f24874", "#ffd9de"].map((c) => {
        const brush = surface(48);
        brush.drawImage(bloom, 0, 0);
        brush.globalCompositeOperation = "source-in";
        brush.fillStyle = c;
        brush.fillRect(0, 0, 48, 48);
        return brush.canvas;
      });
      let previous = performance.now();
      function draw(now: number) {
        if (!ctx || !canvas || disposed) return;
        if (!document.hidden)
          elapsed += Math.min(0.12, Math.max(0, (now - previous) / 1000));
        previous = now;
        const t = still ? 12 : elapsed;
        const fade = hasImage ? ease((t - 9.35) / 1.65) : 0;
        ctx.clearRect(0, 0, w, h);
        const radius = unit * 0.398 * (1 + 0.035 * Math.sin(t * 2.4));
        if (fade < 1)
          for (const d of dots) {
            const gather = ease((t - d.delay * 0.75) / 1.95);
            const p = hasImage ? ease((t - 5.7 - d.delay * 1.6) / 3.35) : 0;
            const scattered = Math.sin(p * Math.PI);
            const fleck =
              1 - gather + scattered * (d.color === 0 ? 1.05 : 0.22);
            const swirl = unit * 0.09 * scattered;
            const x =
              w / 2 +
              (d.hx * radius + Math.cos(t + d.phase) * unit * 0.005) *
                gather *
                (1 - p) +
              (d.x - w / 2) * p +
              d.dx * fleck +
              swirl * Math.sin(d.phase + t);
            const y =
              h * 0.49 +
              (d.hy * radius + Math.sin(t + d.phase) * unit * 0.006) *
                gather *
                (1 - p) +
              (d.y - h * 0.49) * p +
              d.dy * fleck +
              swirl * Math.cos(d.phase + t);
            const s =
              (1 - p) *
                unit *
                (d.rim ? 0.015 : 0.01) *
                (0.85 + 0.25 * Math.sin(t * 2 + d.phase)) +
              p * spacing * 0.79;
            if (x < -s || x > w + s || y < -s || y > h + s) continue;
            ctx.globalAlpha = 0.78 + 0.22 * Math.sin(t * 1.6 + d.phase);
            if (p < 0.42)
              ctx.drawImage(
                d.rim ? bloom : flowers[d.color],
                x - s,
                y - s,
                s * 2,
                s * 2,
              );
            else
              ctx.drawImage(
                atlas.canvas,
                d.sx,
                d.sy,
                tile,
                tile,
                x - s,
                y - s,
                2 * s,
                2 * s,
              );
          }
        if (t < 8) {
          ctx.globalAlpha = ease(t / 2) * (1 - ease((t - 5.7) / 2.3));
          for (let i = 0; i < 10; i++) {
            ctx.save();
            ctx.translate(
              w * 0.5 + unit * 0.43 * Math.sin(i * 11 + t * 0.46),
              h * 0.5 + unit * 0.41 * Math.sin(i * 7 + t * 0.65),
            );
            ctx.rotate(Math.sin(t + i) * 0.5);
            ctx.scale(
              (unit / 900) * (0.26 + 0.74 * Math.abs(Math.sin(i + t * 7))),
              unit / 900,
            );
            ctx.fillStyle = ["#fa99bc", "#ffdf88", "#c4eeff"][i % 3];
            for (const side of [-1, 1]) {
              ctx.beginPath();
              ctx.ellipse(side * 11, -6, 9, 18, side * 0.82, 0, Math.PI * 2);
              ctx.ellipse(side * 7, 8, 7, 10, side * -0.5, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
        }
        if (fade) {
          ctx.globalAlpha = fade;
          ctx.drawImage(picture.canvas, 0, 0);
        }
        ctx.globalAlpha = 1;
        if (fade === 1 || (!hasImage && t >= 5.7))
          canvas.dataset.ready = "true";
        else frame = requestAnimationFrame(draw);
      }
      draw(previous);
    }
    const observer = new ResizeObserver(resize);
    function begin() {
      if (!disposed && canvas) observer.observe(canvas);
    }
    img.onload = img.onerror = begin;
    if (src) img.src = src;
    else begin();
    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [src, still]);
  return (
    <canvas
      ref={ref}
      className="ny-garden"
      role="img"
      aria-label={
        src ? "A heart of flowers forming a portrait" : "A heart of flowers"
      }
    />
  );
}
