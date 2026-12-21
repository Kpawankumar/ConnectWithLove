import type { Props } from "../model";
import { useState, useRef } from "react";
import { End, Photo } from "../shared";

import "./style.css";
export default function Experience({ data: d }: Props) {
  const [i, set] = useState(0),
    x = useRef(0),
    length = d.photos.length;
  return (
    <div className="flow">
      <span className="eyebrow">
        The {d.recipientName} collection · {i + 1} / {length + 1}
      </span>
      <div
        className="book"
        onTouchStart={(e) => (x.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - x.current;
          if (Math.abs(dx) > 45)
            set(Math.max(0, Math.min(length, i - Math.sign(dx))));
        }}
      >
        {i === length ? (
          <End d={d} />
        ) : (
          <figure key={i}>
            <Photo d={d} i={i} />
            <figcaption>{d.photoCaptions[i] || "Memory " + (i + 1)}</figcaption>
          </figure>
        )}
      </div>
      <div className="inline">
        {i > 0 && <button onClick={() => set(i - 1)}>Previous page</button>}
        {i < length && <button onClick={() => set(i + 1)}>Turn page →</button>}
      </div>
    </div>
  );
}
