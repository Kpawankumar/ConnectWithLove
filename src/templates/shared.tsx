import { createContext, useEffect, useState } from "react";
import Image from "next/image";
import type { GiftData } from "./model";
export const Sound = createContext<{
  time: number;
  duration: number;
  playing: boolean;
  toggle: () => void;
  changeTrack: (s: string) => void;
  seek: (time: number) => void;
}>({
  time: 0,
  duration: 18,
  playing: false,
  toggle: () => {},
  changeTrack: () => {},
  seek: () => {},
});
export function photo(d: GiftData, i = 0) {
  return d.photos[i % d.photos.length] || "/icon7.webp";
}
export function Photo({ d, i = 0 }: { d: GiftData; i?: number }) {
  return (
    <Image
      className="portrait"
      loading="eager"
      width={500}
      height={500}
      unoptimized
      src={photo(d, i)}
      alt={d.photoCaptions[i] || "Memory " + (i + 1)}
    />
  );
}
export function Reel({ d }: { d: GiftData }) {
  const [index, set] = useState(0),
    count = d.photos.length;
  if (!count) return <p className="eyebrow">With love from {d.senderName}</p>;
  return (
    <figure className="reel">
      <Photo d={d} i={index} />
      <figcaption aria-live="polite">{d.photoCaptions[index]}</figcaption>
      {count > 1 && (
        <div className="inline">
          <button
            aria-label="Previous photo"
            onClick={() => set((index + count - 1) % count)}
          >
            ←
          </button>
          {index + 1} / {count}
          <button
            aria-label="Next photo"
            onClick={() => set((index + 1) % count)}
          >
            →
          </button>
        </div>
      )}
    </figure>
  );
}
export function End({ d }: { d: GiftData }) {
  return (
    <div className="dedication" data-ending>
      <h2>{d.recipientName},</h2>
      <p>{d.letter || d.message}</p>
      <div>— {d.senderName}</div>
    </div>
  );
}
export function Burst() {
  return (
    <div aria-hidden className="burst">
      {Array.from({ length: 50 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37) % 100) + "%",
            background: "hsl(" + i * 47 + " 85% 72%)",
            animationDelay: (i % 9) * 0.095 + "s",
          }}
        />
      ))}
    </div>
  );
}
export function until(date: string) {
  return new Date(date + "T00:00:00+05:30").getTime() - Date.now();
}
export function Clock({ date, finish }: { date: string; finish?: () => void }) {
  const [time, set] = useState<number | null>(null);
  useEffect(() => {
    function tick() {
      const left = until(date);
      set(left);
      if (left <= 0) finish?.();
    }
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [date, finish]);
  if (time === null) return <div>✧</div>;
  if (time <= 0) return <div>It’s time!</div>;
  return (
    <div className="countdown" aria-live="off">
      {[86400, 3600, 60, 1].map((n, i) => (
        <div key={n}>
          {String(
            Math.floor(time / 1000 / n) % [Infinity, 24, 60, 60][i],
          ).padStart(2, "0")}
          <span>{["Days", "Hours", "Min", "Sec"][i]}</span>
        </div>
      ))}
    </div>
  );
}
