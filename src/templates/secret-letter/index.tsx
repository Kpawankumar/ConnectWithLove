import type { Props } from "../model";
import { useState } from "react";
import { End, Reel } from "../shared";

import "./style.css";
export default function Experience({ data: d }: Props) {
  const [step, set] = useState(0);
  return (
    <div className="flow">
      {step < 2 ? (
        <>
          <span className="eyebrow">Private correspondence · 01</span>
          <h1>For {d.recipientName}</h1>
          <button
            className={"mailpiece " + (step ? "unsealed" : "")}
            onClick={() => set(step ? 2 : 1)}
            aria-label={step ? "Read letter" : "Break wax seal"}
          >
            <span>{step ? "Read letter" : ""}</span>
            <b aria-hidden />
          </button>
          <p>{step ? "Take out the letter" : "Tap the wax seal to open"}</p>
        </>
      ) : step === 2 ? (
        <>
          <End d={d} />
          <button onClick={() => set(3)}>Turn the page</button>
        </>
      ) : (
        <>
          <Reel d={d} />
          <div className="pulse">♥</div>
          <p>{d.message}</p>
        </>
      )}
    </div>
  );
}
