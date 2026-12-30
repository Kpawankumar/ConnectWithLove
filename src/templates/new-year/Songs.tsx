import { useContext, useState } from "react";
import { Sound } from "../shared";
import type { GiftData } from "../model";
import { Play, Pause } from "lucide-react";
export default function Songs({
  songs,
  heading,
}: {
  songs: NonNullable<GiftData["songs"]>;
  heading?: string;
}) {
  const sound = useContext(Sound);
  const [chosen, select] = useState(-1);
  return (
    <section className="ny-songs">
      <h3>{heading?.trim() || "Songs that remind me of you"}</h3>
      {songs.map(({ title, note, src }, i) => {
        const active = chosen === i && sound.playing;
        return (
          <button
            key={i}
            aria-label={(active ? "Pause " : "Play ") + title}
            onClick={() => {
              if (chosen === i) sound.toggle();
              else {
                select(i);
                sound.changeTrack(src);
              }
            }}
          >
            <span aria-hidden>
              {active ? <Pause size={16} /> : <Play size={16} />}
            </span>
            <span>
              <strong>{title}</strong>
              {note && <small>{note}</small>}
            </span>
          </button>
        );
      })}
    </section>
  );
}
