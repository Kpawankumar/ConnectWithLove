import { useState } from "react";
import { api, explain } from "@/lib/api";
import { audioBytes, presets, trackSource, type Draft } from "./draft";
import type { UseFormSetValue } from "react-hook-form";
export default function MusicEditor({
  id,
  form,
  set,
  images,
  onUpload,
  busy,
  lock,
}: {
  id: string;
  form: Draft;
  set: UseFormSetValue<Draft>;
  images: Record<string, string>;
  onUpload: (id: string, src: string) => void;
  busy: boolean;
  lock: (b: boolean) => void;
}) {
  const [error, warn] = useState("");
  const tracks = form.tracks;
  const available = presets
    .map((title, i) => ({ id: String(i), title }))
    .filter((t) => !tracks.some((s) => s.id === t.id));
  const src = (key: string) => images[key] || trackSource(key);
  function add(key: string, title: string) {
    set("tracks", [...tracks, { id: key, title, note: "", dedicate: true }]);
  }
  async function upload(file: File) {
    warn("");
    if (file.size > audioBytes || !file.name.toLowerCase().endsWith(".mp3"))
      return warn("Choose an MP3 up to 8 MB.");
    lock(true);
    try {
      const res = await fetch("/api/upload?draft=" + id, {
        method: "POST",
        headers: { "Content-Type": "audio/mpeg" },
        body: file,
      });
      const data = await res.json();
      if (!res.ok) return warn(data.error || "Could not add this song.");
      onUpload(data.id, data.src);
      add(data.id, file.name.slice(0, -4).slice(0, 120));
    } catch (e) {
      warn(explain(e));
    } finally {
      lock(false);
    }
  }
  async function remove(key: string) {
    lock(true);
    warn("");
    try {
      if (key.length > 1) await api("delete-photo", { id: key });
      if (form.music === key && key.length > 1) set("music", "0");
      set(
        "tracks",
        tracks.filter((t) => t.id !== key),
      );
    } catch (e) {
      warn(explain(e));
    } finally {
      lock(false);
    }
  }
  return (
    <fieldset className="music-edit" disabled={busy}>
      <legend>Soundtrack</legend>
      <label>
        Background music
        <select
          value={form.music}
          onChange={(e) => set("music", e.target.value)}
        >
          {presets.map((title, i) => (
            <option key={i} value={i}>
              {title}
            </option>
          ))}
          {tracks
            .filter((t) => t.id.length > 1)
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.title || "Our song"}
              </option>
            ))}
        </select>
      </label>
      <audio
        controls
        preload="none"
        aria-label="Preview background music"
        src={src(form.music)}
      />
      <p>
        Add up to three songs. Choose any upload above for background music, or
        share it with a note in the scrapbook.
      </p>
      {tracks.some((t) => t.dedicate) && (
        <label>
          Playlist heading
          <input
            maxLength={80}
            value={form.songHeading}
            onChange={(e) => set("songHeading", e.target.value)}
          />
        </label>
      )}
      {tracks.map((t, i) => (
        <div key={t.id}>
          <label>
            Song title
            <input
              maxLength={120}
              value={t.title}
              onChange={(e) => set(`tracks.${i}.title`, e.target.value)}
            />
          </label>
          <audio
            controls
            preload="none"
            aria-label={"Listen to " + t.title}
            src={src(t.id)}
          />
          <label>
            <input
              type="checkbox"
              checked={t.dedicate}
              onChange={(e) => set(`tracks.${i}.dedicate`, e.target.checked)}
            />
            Include in scrapbook
          </label>
          {t.dedicate && (
            <label>
              Why this song?
              <input
                value={t.note}
                maxLength={240}
                onChange={(e) => set(`tracks.${i}.note`, e.target.value)}
              />
            </label>
          )}
          <button type="button" className="pink" onClick={() => remove(t.id)}>
            Remove song
          </button>
        </div>
      ))}
      {tracks.length < 3 && (
        <>
          <label>
            Add an MP3
            <input
              type="file"
              accept=".mp3,audio/mpeg"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void upload(f);
              }}
            />
          </label>
          <small>
            Up to 8 MB each. Only upload music you have permission to share.
          </small>
          <label>
            Or dedicate a sample
            <select
              value=""
              onChange={(e) =>
                add(e.target.value, presets[Number(e.target.value)])
              }
            >
              <option value="" disabled>
                Choose a song
              </option>
              {available.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      {busy && <small role="status">Please wait…</small>}
      {error && <p role="alert">{error}</p>}
    </fieldset>
  );
}
