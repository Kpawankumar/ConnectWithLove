import type { Props } from "../model";
import { useState, useRef } from "react";
import { End, Photo } from "../shared";

import "./style.css";
export default function Experience({ data: d }: Props) {
  const [active, set] = useState<number | null>(null),
    [seen, mark] = useState<number[]>([]),
    [end, finish] = useState(false);
  const count = Math.max(d.photos.length, 1),
    points = [
      [10, 26],
      [42, 12],
      [82, 20],
      [60, 42],
      [26, 46],
      [10, 76],
      [46, 87],
      [76, 75],
      [90, 49],
      [45, 62],
    ].slice(0, count);
  const dialog = useRef<HTMLDialogElement>(null);
  return end ? (
    <End d={d} />
  ) : (
    <div className="flow">
      <span className="eyebrow">
        {seen.length} / {count} stars found
      </span>
      <h1>Our little universe</h1>
      <p>Tap a star, {d.recipientName}</p>
      <div className="orbit">
        <i />
        <svg viewBox="0 0 100 100" aria-hidden>
          <polyline
            points={seen.map((i) => points[i].join(",")).join(" ")}
            stroke="currentColor"
            strokeWidth=".45"
            fill="none"
          />
        </svg>
        {points.map(([x, y], i) => (
          <button
            key={i}
            aria-label={"Star " + (i + 1)}
            aria-pressed={seen.includes(i)}
            style={{ left: x + "%", top: y + "%" }}
            onClick={() => {
              set(i);
              if (!seen.includes(i)) mark([...seen, i]);
              dialog.current?.showModal();
            }}
          >
            ✦
          </button>
        ))}
      </div>
      {seen.length === count && (
        <button className="primary" onClick={() => finish(true)}>
          Read the stars
        </button>
      )}
      <dialog ref={dialog} aria-label="Memory">
        {active !== null && (
          <>
            <Photo d={d} i={active} />
            <p>{d.photoCaptions[active] || d.message}</p>
          </>
        )}
        <button onClick={() => dialog.current?.close()}>Back to sky</button>
      </dialog>
    </div>
  );
}
