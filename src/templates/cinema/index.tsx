import type { Props } from "../model";
import { useState } from "react";
import { End, Photo } from "../shared";

import "./style.css";
export default function Experience({ data: d }: Props) {
  const [stage, set] = useState(0),
    [viewer, pick] = useState(""),
    [index, go] = useState(0);
  const chapters = d.photos.length ? d.photos : [""];
  return stage === 0 ? (
    <div className="flow premiere">
      <span className="eyebrow">A film by {d.senderName}</span>
      <h1>AFTERGLOW</h1>
      <p>One life. {chapters.length} chapters.</p>
      <button onClick={() => set(1)}>Enter cinema</button>
    </div>
  ) : stage === 1 ? (
    <div className="flow">
      <h2>Who’s watching?</h2>
      <div className="inline">
        {[d.recipientName, d.senderName].map((name, i) => (
          <button
            className="viewer"
            key={i}
            onClick={() => {
              pick(name);
              set(2);
            }}
          >
            <Photo d={d} i={i} />
            {name}
          </button>
        ))}
      </div>
    </div>
  ) : stage === 2 ? (
    <div className="flow">
      <h2>Welcome, {viewer}</h2>
      <p>Select a chapter</p>
      <div className="posters">
        {chapters.map((_, i) => (
          <button
            key={i}
            onClick={() => {
              go(i);
              set(3);
            }}
          >
            <Photo d={d} i={i} />
            Scene {i + 1}
          </button>
        ))}
      </div>
    </div>
  ) : stage === 3 ? (
    <div className="film">
      <Photo key={index} d={d} i={index} />
      <div>
        <span className="eyebrow">
          Scene {index + 1} of {chapters.length}
        </span>
        <h2>{d.photoCaptions[index]}</h2>
        {chapters.length > 1 && (
          <input
            aria-label="Scene"
            type="range"
            min="1"
            max={chapters.length}
            value={index + 1}
            onChange={(e) => go(+e.target.value - 1)}
          />
        )}
        <div className="inline">
          <button onClick={() => set(2)}>Chapters</button>
          <button
            onClick={() =>
              index + 1 === chapters.length ? set(4) : go(index + 1)
            }
          >
            {index + 1 === chapters.length ? "Credits" : "Next scene"}
          </button>
        </div>
      </div>
    </div>
  ) : (
    <End d={d} />
  );
}
