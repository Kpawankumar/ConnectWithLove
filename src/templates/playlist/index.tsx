import type { Props } from "../model";
import { useState, useContext } from "react";
import { End, Photo, Sound } from "../shared";

import "./style.css";
export default function Experience({ data: d }: Props) {
  const { time, duration, playing, toggle, changeTrack, seek } =
    useContext(Sound);
  const [track, set] = useState(0),
    [end, finish] = useState(false);
  const count = Math.max(1, d.photos.length);
  function change(i: number) {
    const next = (i + count) % count;
    set(next);
    changeTrack(d.music?.[next] || "/audio/" + (next % 3) + ".mp3");
  }
  return end ? (
    <End d={d} />
  ) : (
    <div className="flow">
      <span className="eyebrow">Side A · for {d.recipientName}</span>
      <div className={"sleeve " + (playing ? "spinning" : "")}>
        <Photo d={d} i={track} />
      </div>
      <h1>{d.photoCaptions[track] || "Track " + (track + 1)}</h1>
      <p>
        {d.senderName} · {track + 1} / {count}
      </p>
      <input
        aria-label="Seek"
        type="range"
        min={0}
        step={0.1}
        max={duration}
        value={time}
        onChange={(e) => {
          seek(Number(e.target.value));
        }}
      />
      <div className="inline">
        <button aria-label="Previous track" onClick={() => change(track - 1)}>
          ↤
        </button>
        <button className="primary" onClick={toggle}>
          {playing ? "Pause" : "Play"}
        </button>
        <button aria-label="Next track" onClick={() => change(track + 1)}>
          ↦
        </button>
      </div>
      <button onClick={() => finish(true)}>Read liner notes</button>
    </div>
  );
}
