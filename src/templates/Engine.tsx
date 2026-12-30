"use client";
import {
  lazy,
  useRef,
  Suspense,
  useEffect,
  useState,
  type CSSProperties,
  type ComponentType,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Maximize,
  Minimize,
  RotateCcw,
  Volume2,
  VolumeX,
  Play,
  Pause,
} from "lucide-react";
import { products, schemas, onStorefront } from "@/data/products";
import type { Props } from "./model";
import { Sound } from "./shared";
import "./engine.css";
const registry: Record<string, ComponentType<Props>> = {
  CWL001: lazy(() => import("./secret-letter")),
  CWL002: lazy(() => import("./midnight-birthday")),
  CWL003: lazy(() => import("./birthday-cake")),
  CWL004: lazy(() => import("./gift-box")),
  CWL005: lazy(() => import("./love-story")),
  CWL006: lazy(() => import("./scrapbook")),
  CWL007: lazy(() => import("./reasons")),
  CWL008: lazy(() => import("./universe")),
  CWL009: lazy(() => import("./playlist")),
  CWL010: lazy(() => import("./scratch-card")),
  CWL011: lazy(() => import("./puzzle")),
  CWL012: lazy(() => import("./friendship")),
  CWL013: lazy(() => import("./apology")),
  CWL014: lazy(() => import("./cinema")),
  CWL016: lazy(() => import("./new-year")),
  CWL017: lazy(() => import("./new-year")),
  CWL015: lazy(() => import("./wedding")),
};
export default function Engine({
  data,
  mode,
  edit,
}: { edit?: () => void } & Props) {
  const [run, restart] = useState(0);
  const product = products.find(
    (p) =>
      p.id === data.templateId && p.templateVersion === data.templateVersion,
  );
  const [expired, setExpired] = useState<boolean | null>(null);
  useEffect(() => {
    if (mode !== "published" || !data.expiresAt) return;
    const deadline = Date.parse(data.expiresAt);
    function check() {
      setExpired(Date.now() >= deadline);
    }
    check();
    const timer = setInterval(check, 1000);
    return () => clearInterval(timer);
  }, [data.expiresAt, mode]);
  const parsed = schemas[data.templateId]?.safeParse(data);
  if (!product || !registry[product.id] || !parsed?.success)
    return <p role="alert">This gift version is unavailable.</p>;
  if (mode === "published" && data.expiresAt && expired === null)
    return <p>Checking gift…</p>;
  if (expired) return <p role="status">This gift has expired.</p>;
  const Template = registry[product.id];
  return (
    <div
      className={
        "world " + product.slug + (data.animations === false ? " still" : "")
      }
      data-theme={data.theme}
      data-font={data.font}
      lang={data.language}
      style={
        {
          "--paper": data.customColors?.background || product.color,
          "--pen": data.customColors?.ink || product.ink,
        } as CSSProperties
      }
    >
      <Session
        key={run}
        data={parsed.data}
        mode={mode}
        edit={edit}
        replay={() => {
          restart(run + 1);
          window.scrollTo({ top: 0, behavior: "instant" });
        }}
        slug={product.slug}
      >
        <Suspense fallback={<p role="status">Opening…</p>}>
          <Template data={parsed.data} mode={mode} />
        </Suspense>
      </Session>
    </div>
  );
}
function Session({
  data,
  mode,
  edit,
  replay,
  slug,
  children,
}: Props & {
  edit?: () => void;
  replay: () => void;
  slug: string;
  children: React.ReactNode;
}) {
  const simple = onStorefront(slug);
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, play] = useState(false),
    [muted, mute] = useState(false),
    [full, setFull] = useState(false),
    [supported, support] = useState<boolean | null>(null),
    [error, warn] = useState("");
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      support(!!document.fullscreenEnabled),
    );
    const change = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", change);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("fullscreenchange", change);
    };
  }, []);
  const [time, setTime] = useState(0),
    [duration, setDuration] = useState(18);
  function start() {
    warn("");
    audio.current?.play().catch((e) => {
      if (e.name !== "AbortError") warn("Audio unavailable");
    });
  }
  function toggle() {
    if (audio.current?.paused) start();
    else audio.current?.pause();
  }
  return (
    <Sound.Provider
      value={{
        playing,
        toggle,
        changeTrack(src) {
          if (audio.current) {
            audio.current.src = src;
            start();
          }
        },
        seek(t) {
          if (audio.current?.readyState) audio.current.currentTime = t;
        },
        time,
        duration,
      }}
    >
      <div
        className="controls"
        inert={supported === null}
        role="group"
        aria-label="Gift controls"
      >
        {mode === "gallery" ? (
          // The Wi-Fi gallery serves static HTML without a Next.js router endpoint.
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a aria-label="All gifts" href="/preview">
            <ArrowLeft />
          </a>
        ) : mode === "demo" ? (
          <Link aria-label="Back to gift" href={"/templates/" + slug}>
            <ArrowLeft />
          </Link>
        ) : edit ? (
          <button onClick={edit}>Edit</button>
        ) : null}
        <button aria-label="Replay" onClick={replay}>
          <RotateCcw />
        </button>
        <button
          aria-label={playing ? "Pause music" : "Play music"}
          onClick={toggle}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        {!simple && (
          <button
            aria-label={muted ? "Unmute" : "Mute"}
            onClick={() => mute(!muted)}
          >
            {muted ? <VolumeX /> : <Volume2 />}
          </button>
        )}
        {supported && (!simple || slug.startsWith("new-year")) && (
          <button
            aria-label={full ? "Exit fullscreen" : "Fullscreen"}
            onClick={async () => {
              try {
                if (full) await document.exitFullscreen();
                else await document.documentElement.requestFullscreen();
              } catch {
                warn("Fullscreen unavailable");
              }
            }}
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
        )}
        {mode === "demo" && (
          <Link
            href={
              (slug.startsWith("new-year") ? "/templates/" : "/customize/") +
              slug
            }
          >
            Personalize
          </Link>
        )}
      </div>
      <audio
        ref={audio}
        loop={slug.startsWith("new-year")}
        preload="none"
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        muted={muted}
        src={data.music?.[0] || "/audio/0.mp3"}
        onPlay={() => play(true)}
        onPause={() => play(false)}
        onEnded={() => play(false)}
      />
      {error && <div role="alert">{error}</div>}
      {data.voiceMessage && (
        <audio
          controls
          muted={muted}
          aria-label="Voice note"
          src={data.voiceMessage}
        />
      )}
      <div className="experience" inert={supported === null} aria-live="polite">
        {children}
      </div>
    </Sound.Provider>
  );
}
