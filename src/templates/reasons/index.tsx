import type { Props } from "../model";
import { useState } from "react";
import { End, Reel } from "../shared";

import "./style.css";
export default function Experience({ data: d }: Props) {
  const [seen, set] = useState<number[]>([]),
    [face, show] = useState(false);
  const remaining = d.reasons.map((_, i) => i).filter((i) => !seen.includes(i));
  function draw(random: boolean) {
    set([
      ...seen,
      remaining[random ? Math.floor(Math.random() * remaining.length) : 0],
    ]);
    show(true);
  }
  if (!remaining.length && !face)
    return (
      <div className="flow">
        <Reel d={d} />
        <End d={d} />
      </div>
    );
  return (
    <div className="flow">
      <h1>Why I love you</h1>
      <span>
        {seen.length} of {d.reasons.length} · {d.recipientName}
      </span>
      <progress value={seen.length} max={d.reasons.length} />
      <button
        key={String(face)}
        className={"reason " + (face ? "front" : "")}
        onClick={() => (face ? show(false) : draw(false))}
      >
        {face ? d.reasons[seen[seen.length - 1]] : "♥"}
      </button>
      {face ? (
        <button onClick={() => show(false)}>
          {remaining.length ? "Next card" : "Read dedication"}
        </button>
      ) : (
        <div className="inline">
          <button onClick={() => draw(false)}>Reveal card</button>
          <button onClick={() => draw(true)}>Random reason</button>
        </div>
      )}
    </div>
  );
}
