import { useState, useEffect, useRef, useCallback } from "react";
import type { Props } from "../model";
import { End, Photo } from "../shared";
import Portrait from "./Portrait";
import Sky from "./Sky";
import Songs from "./Songs";
import Show from "./Show";
import { useReducedMotion } from "motion/react";
import { ArrowRight, RotateCcw } from "lucide-react";
import "./style.css";

type Scene = 0 | 1 | 2 | 3 | 4 | 5 | 7 | "roses" | "heart";
function cinema(scene: Scene) {
  return scene === "roses" || scene === "heart" || scene === 4;
}

export default function NewYear({ data: d }: Props) {
  const premium = d.templateId === "CWL016";
  const [scene, setScene] = useState<Scene>(0);
  const [destination, fade] = useState<Scene | null>(null);
  const reduced = useReducedMotion();
  const still = d.animations === false || !!reduced;
  const travel = useCallback(
    (target: Scene) => {
      if (!still && (cinema(target) || cinema(scene))) fade(target);
      else setScene(target);
    },
    [scene, still],
  );
  useEffect(() => {
    if (destination === null) return;
    const timer = setTimeout(
      () => {
        setScene(destination);
        fade(null);
      },
      still ? 0 : 740,
    );
    return () => clearTimeout(timer);
  }, [destination, still]);
  const advance = useCallback(
    () => travel(scene === "roses" ? 4 : 7),
    [travel, scene],
  );
  const [count, setCount] = useState(10);
  const [open, unseal] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scene === 1) {
      if (
        !count ||
        still ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        const done = setTimeout(() => setScene(2), 0);
        return () => clearTimeout(done);
      }
      const timer = setTimeout(() => setCount(count - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [scene, count, still]);
  useEffect(() => {
    if (scene || open) {
      panel.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [scene, open]);
  function next(label: string, target: Scene) {
    return (
      <button className="primary" onClick={() => travel(target)}>
        {label} <ArrowRight aria-hidden size={17} />
      </button>
    );
  }
  return (
    <div
      className={
        "ny ny-" +
        scene +
        (cinema(scene) ? " ny-cinema" : "") +
        (destination !== null ? " ny-fading" : "")
      }
      ref={panel}
      tabIndex={-1}
    >
      {scene !== 3 && !cinema(scene) && <Sky />}
      <div className="ny-veil" aria-hidden />
      <div key={scene} className="ny-stage" inert={destination !== null}>
        {(scene === "roses" || scene === "heart") && (
          <Show feature={scene} still={still} advance={advance} />
        )}
        {scene === 0 && (
          <>
            <span className="ny-date">31 December · 2026</span>
            <h1>
              Before <em>2027</em>
              <br />
              begins…
            </h1>
            <p className="ny-hand">For {d.recipientName}, with love</p>
            {next("Start the countdown", 1)}
          </>
        )}
        {scene === 1 && (
          <>
            <div className="ny-count" aria-hidden key={count}>
              {count || "♥"}
            </div>
            {next("Skip countdown", 2)}
          </>
        )}
        {scene === 2 && (
          <>
            <div className="ny-curtains" aria-hidden>
              <i />
              <i />
            </div>
            <span className="ny-date">01 January · 2027</span>
            <h1>
              Happy New Year,
              <br />
              <em>{d.recipientName}!</em>
            </h1>
            <p>Before we make new memories, let’s visit my favourites.</p>
            {next("Look back with me", 3)}
          </>
        )}
        {scene === 3 && (
          <>
            <span className="ny-date">Our little scrapbook</span>
            <h2>
              The year <em>of us</em>
            </h2>
            <svg className="ny-pair" aria-hidden viewBox="0 0 180 94">
              <path
                d="M91 31C54 11 84 -4 91 12C103 -4 125 12 91 31Z"
                fill="#ce3863"
              />
              {[0, 1].map((i) => (
                <g
                  key={i}
                  transform={i ? "translate(180 0) scale(-1 1)" : undefined}
                  stroke="#713540"
                  strokeWidth="2"
                  strokeLinejoin="round"
                >
                  <path d="M43 80v9m10-9v9M38 90h7m3 0h8" />
                  <path
                    fill={i ? "#f8b8a1" : "#fffbea"}
                    d="M6 60Q24 63 34 36C48 1 98 25 82 65Q74 88 39 82Q16 80 6 60Z"
                  />
                  <path fill="#fbb653" d="M83 43l8 5-8 4Z" />
                  <path
                    d="M61 40q4 7 8 0M50 58q-18 24-25 6"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <ellipse
                    cx="61"
                    cy="51"
                    rx="6"
                    ry="3"
                    fill="#ee8192"
                    stroke="none"
                  />
                </g>
              ))}
            </svg>
            {d.photos.length ? (
              <div className="ny-memories">
                {d.photos.map((src, i) => (
                  <figure key={i}>
                    <Photo d={d} i={i} />
                    <figcaption>
                      {d.photoCaptions[i] || "Memory " + (i + 1)}
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <p className="ny-hand">The best part of my year? You.</p>
            )}
            {d.songs?.length ? (
              <Songs songs={d.songs} heading={d.songHeading} />
            ) : null}
            {premium
              ? next("Walk into the garden", "roses")
              : next("Find my letter", 5)}
          </>
        )}
        {scene === 4 && (
          <>
            <h2>A garden for you</h2>
            <Portrait src={d.photos[0] || ""} still={still} />
            <p className="ny-hand">Every bloom reminds me of you.</p>
            <div className="ny-continue">
              <button onClick={() => travel("roses")} aria-label="Replay roses">
                <RotateCcw size={17} />
              </button>
              {next("Find my letter", 5)}
            </div>
          </>
        )}
        {scene === 5 &&
          (open ? (
            <>
              <End d={d} />
              {next("Light up the sky", premium ? "heart" : 7)}
            </>
          ) : (
            <>
              <h2>A letter for {d.recipientName}</h2>
              <button
                className="ny-envelope"
                onClick={() => unseal(true)}
                aria-label="Break the seal"
              >
                <span>♥</span>
              </button>
              <p className="ny-hand">Tap the seal to read my letter</p>
            </>
          ))}
        {scene === 7 && (
          <>
            <span className="ny-date">You &amp; me</span>
            <h1 className="ny-year">2027</h1>
            <p>Another 365 days. Still you, {d.recipientName}.</p>
            <p className="ny-hand">With love, {d.senderName}</p>
          </>
        )}
      </div>
    </div>
  );
}
