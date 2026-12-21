"use client";
import Image from "next/image";
import { Heart, Music2, Pause, MailOpen, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { products, type Product } from "@/data/products";
function Music({ hero }: { hero: boolean }) {
  const audio = useRef<AudioContext | null>(null);
  const [playing, set] = useState(false);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  function toggle() {
    if (audio.current) {
      void audio.current.close();
      audio.current = null;
      set(false);
      return;
    }
    const context = new AudioContext();
    audio.current = context;
    set(true);
    const notes = [0, 4, 7, 12, 11, 7, 4, 2, 5, 9, 12, 16, 14, 11, 7, 0];
    notes.forEach((n, i) => {
      const tone = context.createOscillator(),
        volume = context.createGain(),
        start = context.currentTime + i * 0.48;
      tone.frequency.value = 261.63 * 2 ** (n / 12);
      volume.gain.setValueAtTime(0, start);
      volume.gain.linearRampToValueAtTime(0.12, start + 0.03);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 1.8);
      tone.connect(volume).connect(context.destination);
      if (i === notes.length - 1)
        tone.onended = () => {
          if (audio.current === context) {
            void context.close();
            audio.current = null;
            set(false);
          }
        };
      tone.start(start);
      tone.stop(start + 1.8);
    });
  }
  return (
    <button
      className={hero ? "sound" : "music"}
      onClick={toggle}
      aria-label={playing ? "Stop music" : "Play music"}
      aria-pressed={playing}
    >
      {playing ? <Pause size={17} /> : <Music2 size={17} />}{" "}
      {hero && (
        <span aria-hidden="true">
          {[8, 16, 24, 13, 20, 10, 26, 16, 9, 18, 12, 6].map((h, i) => (
            <i key={i} style={{ height: h, animationDelay: i * 0.07 + "s" }} />
          ))}
        </span>
      )}
    </button>
  );
}
export function GiftPreview({
  product: p = products[0],
  name,
  message,
  photos = [],
  hero = false,
}: {
  product?: Product;
  name?: string;
  message?: string;
  photos?: string[];
  hero?: boolean;
}) {
  const [step, set] = useState(0);
  const reduced = useReducedMotion();
  const pictures = photos.length
    ? photos
    : p.type === "Album"
      ? Array.from(new Set([p.thumbnail, "/photo3.webp", "/photo1.webp"]))
      : [p.thumbnail];
  const last = step === pictures.length;
  return (
    <div
      className={hero ? "phone" : "gift"}
      style={{ background: "linear-gradient(155deg,#fffaf5," + p.color + ")" }}
    >
      {p.musicSupport && <Music hero={hero} />}
      <motion.div
        className="screen"
        key={step}
        initial={step && !reduced ? { opacity: 0, y: 10 } : false}
        animate={{ opacity: 1, y: 0 }}
      >
        {!step ? (
          <>
            <Heart className="pink" fill="currentColor" size={20} />
            <b>{name ? "For " + name : hero ? "For my love" : p.name}</b>
            <div className="snap">
              <Image
                src={pictures[0]}
                unoptimized={!!photos.length}
                alt=""
                width={320}
                height={320}
                priority={hero}
              />
              <Heart size={17} fill="currentColor" />
            </div>
            <span>
              {hero
                ? "A little surprise for you"
                : p.type === "Letter"
                  ? "A letter just for you"
                  : "A little something for you"}
            </span>
          </>
        ) : (
          <>
            {p.type === "Album" && (
              <Image
                className="memory"
                width={300}
                height={300}
                alt={"Memory " + step}
                unoptimized={!!photos.length}
                src={pictures[step - 1]}
              />
            )}
            {last ? (
              <p aria-live="polite">{message || p.message}</p>
            ) : (
              <span>
                Memory {step} of {pictures.length}
              </span>
            )}
          </>
        )}
        <button className="btn small" onClick={() => set(last ? 0 : step + 1)}>
          {last ? (
            <>
              <RotateCcw size={15} />
              Replay
            </>
          ) : step ? (
            "Next memory"
          ) : (
            <>
              Tap to open <MailOpen size={15} />
            </>
          )}
        </button>
      </motion.div>
    </div>
  );
}
export function Stage() {
  return (
    <div className="stage">
      <div className="scene">
        <svg className="thread" viewBox="0 0 560 540" aria-hidden>
          <path
            d="M-20 326Q114 345 112 237C111 169 28 259 130 271S362 445 490 347S440 286 482 349Q528 396 615 302"
            fill="none"
            stroke="#ec8094"
            strokeWidth="1.6"
            strokeDasharray="6 6"
          />
        </svg>
        <div className="souvenir">
          <Image alt="" width={170} height={170} src="/photo3.webp" />
          Us, always ♡
        </div>
        <Image
          className="letter"
          alt=""
          width={154}
          height={154}
          src="/icon8.webp"
        />
        <Image
          className="hearts"
          alt=""
          width={84}
          height={84}
          src="/icon2.webp"
        />
        <div className="stars" aria-hidden>
          ✦
        </div>
        <GiftPreview hero />
      </div>
    </div>
  );
}
export function Envelope() {
  const [open, set] = useState(false);
  return (
    <button
      className="envelope"
      onClick={() => set(!open)}
      aria-expanded={open}
    >
      {open ? (
        <span>Out of all my favourite memories, you’re in every one. ♡</span>
      ) : (
        <Image width={190} height={190} src="/icon8.webp" alt="" />
      )}
      {open ? "Seal it again" : "Tap to open your letter"}
    </button>
  );
}
