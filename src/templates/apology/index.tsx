import type { Props } from "../model";
import { useState } from "react";
import { End, Reel } from "../shared";

import "./style.css";
export default function Experience({ data: d }: Props) {
  const [open, set] = useState(false),
    [response, choose] = useState("");
  return (
    <div className="flow">
      <svg className="sprout" viewBox="0 0 220 186" aria-hidden>
        <circle cx="110" cy="90" r="85" fill="#fff9df" />
        <path
          d="M112 157Q86 103 139 41M107 120Q105 93 57 75"
          fill="none"
          stroke="#42674a"
          strokeWidth="4"
        />
        <path
          fill="#739765"
          d="M115 85Q113 27 174 26Q175 83 115 85M96 95Q31 105 35 57Q90 49 96 95"
        />
        <path d="M58 147Q110 123 162 147L162 159H58Z" fill="#ae815c" />
      </svg>
      {!open ? (
        <>
          <h1>{d.recipientName}, I’m sorry.</h1>
          <p>Read this only when you’re ready.</p>
          <button onClick={() => set(true)}>Read my apology</button>
        </>
      ) : (
        <>
          <End d={d} />
          {d.photos.length > 0 && (
            <details>
              <summary>A memory, if you’d like</summary>
              <Reel d={d} />
            </details>
          )}
          <p>No reply needed. Your choice stays here.</p>
          <div className="inline">
            {["I need time", "I’m ready to talk"].map((v) => (
              <button
                key={v}
                aria-pressed={response === v}
                onClick={() => choose(v)}
              >
                {v}
              </button>
            ))}
          </div>
          <p role="status">
            {response === "I need time"
              ? "Take all the time you need."
              : response
                ? "Thank you for listening. You can reach out when it feels right."
                : ""}
          </p>
        </>
      )}
    </div>
  );
}
