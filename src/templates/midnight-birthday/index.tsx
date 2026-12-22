import type { Props } from "../model";
import { useState, useCallback } from "react";
import { End, Burst, Reel, Clock } from "../shared";

import "./style.css";
export default function Experience({ data: d, mode }: Props) {
  const [step, set] = useState(d.showCountdown === false ? 1 : 0);
  const finish = useCallback(() => set(1), []);
  return (
    <div className="flow">
      <div className="balloons" aria-hidden>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <i key={i} style={{ animationDelay: -i * 0.8 + "s" }} />
        ))}
      </div>
      {!step ? (
        <>
          <span className="eyebrow">{d.specialDate} · 12 AM IST</span>
          <div className="moon">☾</div>
          <h1>
            Almost your day,
            <br />
            {d.recipientName}
          </h1>
          <Clock date={d.specialDate!} finish={finish} />
          {mode !== "published" && (
            <button onClick={finish}>Skip countdown</button>
          )}
        </>
      ) : step === 1 ? (
        <>
          <Burst />
          <h1>Happy birthday, {d.recipientName}!</h1>
          <Reel d={d} />
          <button className="primary" onClick={() => set(2)}>
            One last wish
          </button>
        </>
      ) : (
        <End d={d} />
      )}
    </div>
  );
}
