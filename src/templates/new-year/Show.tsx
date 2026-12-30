import { useEffect, useState, useRef } from "react";
import { Pause, Play, RotateCcw, ArrowRight } from "lucide-react";
import type { Feature } from "./particles/stage";
import Image from "next/image";

export default function Show({
  feature,
  still,
  advance,
}: {
  feature: Feature;
  still: boolean;
  advance: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const elapsed = useRef(0);
  const roses = feature === "roses";
  useEffect(() => {
    if (still || fallback || paused) return;
    const world = canvas.current?.closest(".world");
    let timer: number;
    function wake() {
      world?.classList.remove("ny-idle");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => world?.classList.add("ny-idle"), 2800);
    }
    wake();
    window.addEventListener("pointermove", wake);
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
      world?.classList.remove("ny-idle");
    };
  }, [paused, still, fallback]);
  const label = roses
    ? "A bouquet of crimson roses opening, one by one"
    : "A flock of birds forming a heart made of love notes";
  useEffect(() => {
    const target = canvas.current;
    if (!target || fallback) return;
    let stopped = false,
      frame = 0;
    let dispose: (() => void) | undefined;
    const fail = () => {
      if (!stopped) setFallback(true);
    };
    import("./particles/stage")
      .then(({ createStage }) => {
        if (stopped) return;
        const stage = createStage(target, feature, fail);
        dispose = stage.dispose;
        const duration = roses ? 14.4 : 16.9;
        let previous = performance.now();
        const tick = (now: number) => {
          if (stopped) return;
          const dt = Math.max(0, (now - previous) / 1000);
          if (still) {
            stage.render(roses ? 12.9 : 7.1);
            target.dataset.ready = "true";
            return;
          }
          if (pausedRef.current || document.hidden) previous = now;
          else if (dt >= 1 / 45) {
            previous = now;
            elapsed.current += Math.min(dt, 0.25);
            stage.render(elapsed.current);
            if (elapsed.current > 0.5 && !target.dataset.ready)
              target.dataset.ready = "true";
            if (elapsed.current >= duration) {
              advance();
              return;
            }
          }
          frame = requestAnimationFrame(tick);
        };
        tick(previous);
      })
      .catch(fail);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      dispose?.();
    };
  }, [feature, roses, advance, still, fallback]);
  function toggle(value: boolean) {
    pausedRef.current = value;
    setPaused(value);
  }
  return (
    <>
      {fallback ? (
        <Image
          className="ny-film ny-backup"
          alt={label}
          src={"/previews/" + feature + "-still.webp"}
          fill
          unoptimized
        />
      ) : (
        <canvas
          ref={canvas}
          role="img"
          aria-label={label}
          className="ny-film"
          data-film={feature}
        />
      )}
      <div className="ny-film-nav" role="group" aria-label="Animation controls">
        {!still && !fallback && (
          <>
            <button
              aria-label="Replay scene"
              onClick={() => {
                elapsed.current = 0;
                toggle(false);
              }}
            >
              <RotateCcw />
            </button>
            <button
              aria-label={paused ? "Resume scene" : "Pause scene"}
              onClick={() => toggle(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
          </>
        )}
        <button
          onClick={() => {
            if (roses || still || fallback) advance();
            else {
              elapsed.current = Math.max(13.5, elapsed.current);
              toggle(false);
            }
          }}
        >
          {roses ? "Reveal portrait" : "Show fireworks"} <ArrowRight />
        </button>
      </div>
    </>
  );
}
