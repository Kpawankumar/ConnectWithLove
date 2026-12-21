import type { Props } from "../model";
import { useState } from "react";
import { End, Burst, Reel } from "../shared";

import "./style.css";
export default function Experience({ data: d }: Props) {
  const [step, set] = useState(0);
  const labels = [
    "Turn on lights",
    "Light candles",
    "Make a wish",
    "Blow out candles",
    "Cut the cake",
    "See memories",
    "Read birthday letter",
  ];
  return (
    <div className={"flow party " + (step ? "lit" : "")}>
      {step < 6 ? (
        <>
          <div className="garland">
            {Array.from({ length: 11 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
          <span className="eyebrow">Birthday bakery · {d.recipientName}</span>
          <h1>
            {
              [
                "Psst…",
                "A cake for you",
                "Close your eyes",
                "Now, big breath!",
                "Your first slice",
                "Happy birthday!",
              ][step]
            }
          </h1>
          {step ? (
            <div className={"layercake " + (step === 5 ? "sliced" : "")}>
              <div>
                {[0, 1, 2, 3, 4].map((n) => (
                  <i key={n}>{step >= 2 && step < 4 && <b />}</i>
                ))}
              </div>
              <span />
              <em />
            </div>
          ) : (
            <div className="bulb">☼</div>
          )}
          {step === 5 && <Burst />}
        </>
      ) : step === 6 ? (
        <Reel d={d} />
      ) : (
        <End d={d} />
      )}
      {step < 7 && (
        <button className="primary" onClick={() => set(step + 1)}>
          {labels[step]}
        </button>
      )}
    </div>
  );
}
