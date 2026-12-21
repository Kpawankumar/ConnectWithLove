import type { Props } from "../model";
import { useState, useRef, useEffect } from "react";
import { End, Photo } from "../shared";

import "./style.css";
export default function Experience({ data: d }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [open, reveal] = useState(false),
    [i, set] = useState(0);
  const length = Math.max(d.photos.length, d.reasons.length);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    ctx.globalCompositeOperation = "source-over";
    const sheen = ctx.createLinearGradient(0, 0, 300, 280);
    ["#80798e", "#f3edf5", "#9692a4", "#dfdeef", "#8b8299"].forEach((c, n) =>
      sheen.addColorStop(n / 4, c),
    );
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 300, 300);
    ctx.fillStyle = "#8e253e";
    ctx.font = "108px Georgia";
    ctx.textAlign = "center";
    ctx.fillText("♥", 150, 180);
    ctx.globalCompositeOperation = "destination-out";
  }, [i]);
  function scratch(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = e.currentTarget,
      ctx = c.getContext("2d", { willReadFrequently: true }),
      r = c.getBoundingClientRect();
    if (!ctx || !c.hasPointerCapture(e.pointerId)) return;
    ctx.beginPath();
    ctx.arc(
      ((e.clientX - r.left) * 300) / r.width,
      ((e.clientY - r.top) * 300) / r.height,
      28,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    const pixels = ctx.getImageData(0, 0, 300, 300).data;
    let erased = 0;
    for (let j = 3; j < pixels.length; j += 28) if (!pixels[j]) erased++;
    if (erased > (pixels.length / 28) * 0.48) reveal(true);
  }
  return i === length ? (
    <End d={d} />
  ) : (
    <div className="flow">
      <span className="eyebrow">
        Lucky draw · {i + 1} / {length}
      </span>
      <h1>Scratch my heart</h1>
      <div className="foil">
        <div aria-hidden={!open}>
          <Photo d={d} i={i} />
        </div>
        {!open && (
          <canvas
            ref={canvas}
            width="300"
            height="300"
            aria-label="Scratch the heart"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              scratch(e);
            }}
            onPointerMove={scratch}
          />
        )}
      </div>
      {open ? (
        <>
          <p>{d.reasons[i] || d.photoCaptions[i] || d.message}</p>
          <button
            onClick={() => {
              set(i + 1);
              reveal(false);
            }}
          >
            {i === length - 1 ? "Collect surprise" : "Next card"}
          </button>
        </>
      ) : (
        <>
          <p>Rub the silver foil to see what’s underneath.</p>
          <button onClick={() => reveal(true)}>
            Reveal without scratching
          </button>
        </>
      )}
    </div>
  );
}
