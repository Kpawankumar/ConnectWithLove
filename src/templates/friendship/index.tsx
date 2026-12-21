import type { Props } from "../model";
import { useState } from "react";
import { End, Burst, Reel } from "../shared";

import "./style.css";
export default function Experience({ data: d }: Props) {
  const [step, set] = useState(-2),
    [score, mark] = useState(0);
  const q = d.questions[step];
  return (
    <div className="flow">
      {step === -2 ? (
        <>
          <span className="eyebrow">The unofficial bestie club</span>
          <div className="smiley">☺</div>
          <h1>Hey, {d.recipientName}!</h1>
          <p>Ready for our friendship test?</p>
          <button onClick={() => set(-1)}>Roll the evidence</button>
        </>
      ) : step === -1 ? (
        <>
          <Reel d={d} />
          <button onClick={() => set(0)}>Start quiz</button>
        </>
      ) : q ? (
        <>
          <span className="eyebrow">
            Round {step + 1} / {d.questions.length}
          </span>
          <h2>{q.prompt}</h2>
          {q.options.map((o, i) => (
            <button
              key={i}
              onClick={() => {
                if (i === q.answer) mark(score + 1);
                set(step + 1);
              }}
            >
              {o}
            </button>
          ))}
        </>
      ) : (
        <>
          <Burst />
          <div className="certificate">
            <span className="eyebrow">Friendship certificate</span>
            <h2>{d.recipientName}</h2>
            <p>Certified best friend of {d.senderName}</p>
            <strong>
              Quiz · {score}/{d.questions.length} · Friendship · ∞
            </strong>
          </div>
          <End d={d} />
        </>
      )}
    </div>
  );
}
