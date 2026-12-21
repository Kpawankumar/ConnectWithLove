import type { Props } from "../model";
import { useState } from "react";
import { End, Burst, Reel } from "../shared";

import "./style.css";
export default function Experience({ data: d }: Props) {
  const [step, set] = useState(0);
  return (
    <div className="flow">
      <span className="eyebrow">Special delivery · {d.recipientName}</span>
      {step < 2 ? (
        <>
          <h1>Open your gift</h1>
          <button
            className={"parcel " + (step ? "untied" : "")}
            onClick={() => set(step + 1)}
            aria-label={step ? "Lift lid" : "Untie ribbon"}
          >
            <b />
          </button>
          <p>{step ? "Lift the lid" : "Tap the ribbon"}</p>
        </>
      ) : step === 2 ? (
        <>
          <Burst />
          <h2>First, a memory</h2>
          <Reel d={d} />
          <button onClick={() => set(3)}>Open the hidden note</button>
        </>
      ) : (
        <End d={d} />
      )}
    </div>
  );
}
