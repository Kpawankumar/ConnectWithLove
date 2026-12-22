import type { Props } from "../model";
import { useState, useRef, useEffect } from "react";
import { End, Burst, Reel, photo } from "../shared";

import "./style.css";
export default function Experience({ data: d }: Props) {
  const [pieces, set] = useState([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const [selected, select] = useState<number | null>(null),
    [hint, show] = useState(d.showHints ?? false),
    [done, finish] = useState(false);
  const drag = useRef<number | null>(null);
  useEffect(() => {
    const list = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    for (let i = 8; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    if (list.every((v, i) => v === i)) list.reverse();
    const frame = requestAnimationFrame(() => set(list));
    return () => cancelAnimationFrame(frame);
  }, []);
  function swap(a: number, b: number) {
    const list = [...pieces];
    [list[a], list[b]] = [list[b], list[a]];
    set(list);
    select(null);
    if (list.every((v, i) => v === i)) finish(true);
  }
  return done ? (
    <div className="flow">
      <Burst />
      <Reel d={d} />
      <End d={d} />
    </div>
  ) : (
    <div className="flow">
      <span className="eyebrow">A puzzle for {d.recipientName}</span>
      <h1>Piece us together</h1>
      <div className="tiles">
        {pieces.map((p, i) => (
          <button
            key={i}
            data-tile={i}
            aria-label={"Piece " + (p + 1) + ", position " + (i + 1)}
            aria-pressed={selected === i}
            style={{
              backgroundImage: "url(" + JSON.stringify(photo(d)) + ")",
              backgroundPosition:
                (p % 3) * 50 + "% " + Math.floor(p / 3) * 50 + "%",
            }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = i;
            }}
            onPointerUp={(e) => {
              const target = document
                .elementFromPoint(e.clientX, e.clientY)
                ?.closest<HTMLElement>("[data-tile]")?.dataset.tile;
              if (
                target !== undefined &&
                drag.current !== null &&
                Number(target) !== drag.current
              )
                swap(drag.current, Number(target));
              else if (target !== undefined) {
                if (selected === null) select(i);
                else swap(selected, i);
              }
              drag.current = null;
            }}
            onClick={(e) => {
              if (e.detail === 0) {
                if (selected === null) select(i);
                else swap(selected, i);
              }
            }}
          >
            {hint && <span>{p + 1}</span>}
          </button>
        ))}
      </div>
      <p>Drag or select two tiles to swap. Arrange them left to right.</p>
      <div className="inline">
        <button onClick={() => show(!hint)}>
          {hint ? "Hide numbers" : "Hint"}
        </button>
        <button onClick={() => finish(true)}>Skip puzzle</button>
      </div>
    </div>
  );
}
