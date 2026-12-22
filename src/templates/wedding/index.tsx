import { api, explain } from "@/lib/api";
import type { Props } from "../model";
import { useState } from "react";
import { Reel, Clock } from "../shared";
import Image from "next/image";
import "./style.css";
export default function Experience({ data: d, mode }: Props) {
  const [status, note] = useState("");
  const [open, set] = useState(false),
    [rsvp, save] = useState<{ guest: string; reply: string }>(),
    [share, copy] = useState("");
  async function invite() {
    const text = [
      d.recipientName + " & " + d.senderName,
      d.message,
      d.specialDate,
      d.venue,
      ...d.timelineEvents.map((t) => t.date + " · " + t.title + " · " + t.note),
      d.mapLink,
      mode === "published" ? location.href : "",
    ]
      .filter(Boolean)
      .join("\n");
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        copy("Invitation copied");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") copy(text);
    }
  }
  return (
    <div className="flow">
      <div className="invitation">
        <Image src="/icon5.webp" width={148} height={148} alt="" />
        <span className="eyebrow">Together with our families</span>
        <h1>
          {d.recipientName} <em>&</em> {d.senderName}
        </h1>
        <p>
          {new Date(d.specialDate! + "T00:00:00Z").toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </p>
        {!open ? (
          <button onClick={() => set(true)}>Open invitation</button>
        ) : (
          <p>{d.message}</p>
        )}
      </div>
      {open && (
        <>
          <Clock date={d.specialDate!} />
          <h2>The celebrations</h2>
          {d.timelineEvents.map((t, i) => (
            <div key={i}>
              <span className="eyebrow">{t.date}</span>
              <h3>{t.title}</h3>
              <p>{t.note}</p>
            </div>
          ))}
          <h3>{d.venue}</h3>
          {d.mapLink && (
            <a
              className="action"
              target="_blank"
              rel="noreferrer"
              href={d.mapLink}
            >
              Open map ↗
            </a>
          )}
          <Reel d={d} />
          {d.acceptRsvp !== false && (
            <>
              <h2>RSVP</h2>
              <p>
                {mode === "published"
                  ? "Your reply will be shared with the host."
                  : "Preview only. No response will be sent."}
              </p>
              <form
                className="flow"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const entry = new FormData(e.currentTarget);
                  const response = {
                    guest: String(entry.get("guest")),
                    reply: String(entry.get("reply")),
                  };
                  if (mode === "published") {
                    try {
                      await api("rsvp", {
                        ...response,
                        token: location.pathname.split("/").pop(),
                      });
                      note("Reply sent. ");
                    } catch (e) {
                      note(explain(e));
                      return;
                    }
                  }
                  save(response);
                }}
              >
                <label>
                  Your name
                  <input name="guest" required maxLength={100} />
                </label>
                <select name="reply" aria-label="Attendance">
                  <option>Attending</option>
                  <option>Unable to attend</option>
                </select>
                <button disabled={mode === "published" && !!rsvp}>
                  {mode === "published" ? "Send RSVP" : "Preview RSVP"}
                </button>
              </form>
              <p role="status">
                {status}
                {rsvp && rsvp.guest + " · " + rsvp.reply}
              </p>
            </>
          )}
          <button className="primary" onClick={invite}>
            Share invitation
          </button>
          <p role="status">{share}</p>
        </>
      )}
    </div>
  );
}
