"use client";
import Image from "next/image";
import { useEffect, useState, useRef, useEffectEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { findProduct, type Product } from "@/data/products";
import { api, explain } from "@/lib/api";
import { compose, validate, type Draft } from "./draft";
import Engine from "./Engine";
import Photos from "./Photos";
import "./editor.css";
type Saved = {
  id: string;
  content: Draft;
  images: Record<string, string>;
  revision: number;
  protected: boolean;
  email: string | null;
  local: boolean;
};
const steps = [
  "Recipient",
  "Your words",
  "Photos",
  "Design",
  "Privacy",
  "Preview",
];
const notes = {
  "en-IN":
    "You have a way of turning an ordinary Tuesday into a story worth keeping.",
  "hi-IN": "तुम्हारे साथ बिताया हर छोटा सा पल मेरे लिए एक खूबसूरत याद है।",
  "hi-Latn":
    "Tumhare saath ek simple si chai bhi meri favourite memory ban jaati hai.",
};
export default function Editor({ slug }: { slug: string }) {
  const [saved, load] = useState<Saved>(),
    [error, warn] = useState("");
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("draft") || undefined;
    const timer = setTimeout(
      () =>
        api<Saved>("open", { slug, id })
          .then(load)
          .catch((e) => warn(explain(e))),
      0,
    );
    return () => clearTimeout(timer);
  }, [slug]);
  return saved ? (
    <Workspace p={findProduct(slug)!} saved={saved} />
  ) : (
    <section className="center" role="status">
      {error || "Opening your draft…"}
    </section>
  );
}
function Workspace({ p, saved }: { p: Product; saved: Saved }) {
  const { register, control, subscribe, setValue, getValues } = useForm<Draft>({
    defaultValues: saved.content,
  });
  const form = useWatch({ control }) as Draft,
    step = form.step,
    d = p.demo,
    wedding = p.slug === "wedding";
  const [notice, status] = useState(
      saved.revision ? "Draft recovered" : "Draft ready",
    ),
    [error, warn] = useState(""),
    [busy, uploading] = useState(false);
  const [pass, password] = useState(""),
    [secure, lock] = useState(saved.protected),
    [mobile, size] = useState(false),
    [checkout, review] = useState(false),
    [email, contact] = useState(saved.email || "");
  const revision = useRef(saved.revision),
    queue = useRef(Promise.resolve()),
    delay = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [images, setImages] = useState(saved.images);
  const [pending, wait] = useState(false);
  function save(buy = false, secret = "") {
    clearTimeout(delay.current);
    const content = getValues();
    const task = queue.current.then(async () => {
      status("Saving…");
      const result = await api<{
        revision: number;
        protected: boolean;
        access?: string;
        orderId: string;
      }>(buy ? "checkout" : "save", {
        id: saved.id,
        content,
        revision: revision.current,
        password: secret || undefined,
        email: buy ? email : undefined,
      });
      if (buy) {
        location.assign(
          result.access ? "/order/" + result.access : "/account/orders",
        );
        return;
      }
      revision.current = result.revision;
      lock(result.protected);
      status("Saved");
    });
    queue.current = task.catch((e) => {
      status("Unsaved");
      warn(explain(e));
    });
    return task;
  }
  const autosave = useEffectEvent(() => {
    void save();
  });
  useEffect(() => {
    const unsubscribe = subscribe({
      formState: { values: true },
      callback: () => {
        clearTimeout(delay.current);
        status("Saving…");
        delay.current = setTimeout(() => autosave(), 650);
      },
    });
    return () => {
      unsubscribe();
      clearTimeout(delay.current);
    };
  }, [subscribe]);
  useEffect(() => {
    const timer = setInterval(() => {
      api<Saved>("open", { slug: p.slug, id: saved.id })
        .then((r) => setImages(r.images))
        .catch((e) => warn(explain(e)));
    }, 600000);
    return () => clearInterval(timer);
  }, [saved.id, p.slug]);
  function check(until: number) {
    for (let i = 0; i < until; i++) {
      const issue = validate(p, getValues(), i);
      if (issue) {
        warn(issue);
        setValue("step", i);
        return false;
      }
    }
    if (until === 5 && form.protect && (!secure || pass) && pass.length < 8) {
      setValue("step", 4);
      warn("Choose a password with at least 8 characters.");
      return false;
    }
    return true;
  }
  async function advance(to: number, buy = false) {
    if (pending || busy) return;
    warn("");
    if (step === 4 && form.protect && pass && pass.length < 8) {
      warn("Choose a password with at least 8 characters.");
      return;
    }
    if ((to > step || buy) && !check(to)) return;
    if (buy && (!email || !email.includes("@"))) {
      warn("Enter your email for the order.");
      return;
    }
    wait(true);
    const from = step;
    if (!buy) setValue("step", to);
    try {
      await save(buy, form.protect && pass.length >= 8 ? pass : "");
      if (pass.length >= 8) password("");
      window.scrollTo({ top: 0, behavior: "instant" });
    } catch {
      setValue("step", from);
    } finally {
      wait(false);
    }
  }
  const composed = compose(p, form);
  if (step === 5 && composed.success && !checkout) {
    const data = {
      ...composed.data,
      photos: composed.data.photos.map((id) => images[id] || id),
    };
    return (
      <div className={"preview-shell " + (mobile ? "mobile" : "")}>
        <div className="preview-tools">
          <button aria-pressed={!mobile} onClick={() => size(false)}>
            Desktop
          </button>
          <button aria-pressed={mobile} onClick={() => size(true)}>
            Mobile
          </button>
          <button className="btn small" onClick={() => review(true)}>
            Continue to checkout
          </button>
        </div>
        <Engine mode="editor" data={data} edit={() => advance(4)} />
      </div>
    );
  }
  const field = (key: keyof Draft, label: string, max = 120) => (
    <label>
      {label}
      <input maxLength={max} {...register(key)} />
    </label>
  );
  const area = (key: keyof Draft, label: string, max = 5000) => (
    <label>
      {label}
      <textarea rows={4} maxLength={max} {...register(key)} />
    </label>
  );
  const dark = [
    "cinema",
    "universe",
    "playlist",
    "midnight-birthday",
    "birthday-cake",
  ].includes(p.slug);
  return (
    <div className="studio">
      <div className="between">
        <h1>{p.name}</h1>
        <div className="row">
          <small aria-live="polite">{notice}</small>
          <button
            type="button"
            className="pink"
            disabled={busy || pending}
            onClick={() => advance(step)}
          >
            Save draft
          </button>
        </div>
      </div>
      <div className="workspace">
        <aside>
          <Image width={320} height={270} alt="" src={p.thumbnail} />
          {steps.map((name, i) => (
            <button
              key={name}
              aria-label={name}
              aria-current={step === i ? "step" : undefined}
              disabled={busy || pending}
              onClick={() => {
                review(false);
                void advance(i);
              }}
            >
              <span>{i + 1}</span>
              <b>{name}</b>
            </button>
          ))}
        </aside>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            void advance(Math.min(5, step + 1), step === 5);
          }}
        >
          <small>
            STEP {step + 1} OF 6 · {steps[step]}
          </small>
          {step === 0 && (
            <>
              <h2>Who’s it for?</h2>
              {field("name", wedding ? "Bride’s name" : "Recipient’s name")}
              {field("sender", wedding ? "Groom’s name" : "Sender’s name")}
              <label>
                Occasion
                <select {...register("occasion")}>
                  {p.categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                {wedding
                  ? "Wedding"
                  : p.slug === "love-story"
                    ? "First day together"
                    : p.slug === "midnight-birthday"
                      ? "Birthday"
                      : "Special"}{" "}
                date {d.specialDate ? "(India time)" : "(optional)"}
                <input type="date" {...register("date")} />
              </label>
              {!wedding && field("relationship", "Relationship (optional)")}
              <label>
                Preferred language
                <select {...register("language")}>
                  <option value="en-IN">English</option>
                  <option value="hi-IN">हिन्दी</option>
                  <option value="hi-Latn">Hinglish</option>
                </select>
              </label>
            </>
          )}
          {step === 1 && (
            <>
              <h2>In your own words</h2>
              {field("greeting", "Greeting (optional)", 200)}
              {area("message", "Your message")}
              <button
                type="button"
                className="sample"
                onClick={() => setValue("message", notes[form.language])}
              >
                Use an editable sample in your language
              </button>
              {!wedding && area("letter", "Long letter (optional)")}
              {field("closing", "Closing note (optional)", 300)}
              {!!d.timelineEvents.length &&
                area(
                  "events",
                  wedding
                    ? "Schedule · time | ceremony | details, one per line"
                    : "Milestones · date | title | note, one per line",
                  10000,
                )}
              {wedding && (
                <>
                  {field("venue", "Venue", 300)}
                  {field("map", "Map link (HTTPS)", 2048)}
                </>
              )}
              {!!d.reasons.length &&
                area(
                  "reasons",
                  p.slug === "reasons"
                    ? "Reasons · one per line, up to 100"
                    : "Scratch notes · one per line, up to 4",
                  20000,
                )}
              {!!d.questions.length &&
                area(
                  "questions",
                  "Quiz · question | correct answer | other answer, one per line",
                )}
            </>
          )}
          {step === 2 && (
            <>
              <h2>Collect your memories</h2>
              <Photos
                id={saved.id}
                limit={p.maximumPhotos}
                photos={form.photos}
                images={images}
                busy={uploading}
                change={(v) => setValue("photos", v)}
                onImage={(id, src) =>
                  setImages((prev) => ({ ...prev, [id]: src }))
                }
              />
              {!form.photos.length && (
                <label>
                  <input type="checkbox" {...register("samples")} />
                  Use sample photos if none selected
                </label>
              )}
            </>
          )}
          {step === 3 && (
            <>
              <h2>Set the mood</h2>
              <label>
                Color theme
                <select {...register("theme")}>
                  <option value="original">Signature</option>
                  {dark ? (
                    <option value="dusk">Twilight</option>
                  ) : (
                    <option value="rose">Soft rose</option>
                  )}
                </select>
              </label>
              {!wedding && (
                <label>
                  Dedication font
                  <select {...register("font")}>
                    <option value="original">Original</option>
                    <option value="serif">Playfair Display</option>
                    <option value="hand">Caveat</option>
                  </select>
                </label>
              )}
              <label>
                Opening music
                <select {...register("music")}>
                  <option value="0">Evening walk</option>
                  <option value="1">Monsoon</option>
                  <option value="2">Marigolds</option>
                </select>
              </label>
              <audio
                controls
                preload="none"
                className="max-w-full"
                src={"/audio/" + form.music + ".mp3"}
              />
              <label>
                <input type="checkbox" {...register("animations")} />
                Enable animations
              </label>
              {wedding && (
                <label>
                  <input type="checkbox" {...register("acceptRsvp")} />
                  Collect RSVPs from guests
                </label>
              )}
              {p.slug === "puzzle" && (
                <label>
                  <input type="checkbox" {...register("showHints")} />
                  Start with numbered puzzle pieces
                </label>
              )}
              {p.slug === "midnight-birthday" && (
                <label>
                  <input type="checkbox" {...register("showCountdown")} />
                  Count down to midnight before the celebration
                </label>
              )}
              <p>
                Music starts when they press play. Their reduced motion
                preference takes priority.
              </p>
            </>
          )}
          {step === 4 && (
            <>
              <h2>Just between you</h2>
              <label>
                Sharing
                <select>
                  <option>Private link</option>
                </select>
              </label>
              <p>
                Anyone with the link can open it after payment and the unlock
                time. Add a password for extra privacy.
              </p>
              <label>
                <input type="checkbox" {...register("protect")} />
                Require a gift password
              </label>
              {form.protect && (
                <label>
                  {secure
                    ? "New password (leave blank to keep saved password)"
                    : "Gift password · at least 8 characters"}
                  <input
                    type="password"
                    value={pass}
                    maxLength={128}
                    autoComplete="new-password"
                    onChange={(e) => password(e.target.value)}
                  />
                </label>
              )}
              <label>
                Scheduled unlock (optional, India time)
                <input type="datetime-local" {...register("unlock")} />
              </label>
              <p>
                Valid for {p.validityDays} days from checkout or a later
                scheduled opening. Share passwords separately.
              </p>
            </>
          )}
          {step === 5 && (
            <>
              <h2>Review your order</h2>
              <p>
                {p.name} for {form.name} · {p.validityDays} days
              </p>
              <strong>₹{p.price} · Single purchase</strong>
              <label>
                Order email
                <input
                  type="email"
                  value={email}
                  required
                  onChange={(e) => contact(e.target.value)}
                />
              </label>
              <p>
                {saved.local
                  ? "Local demo. Create an unpaid order, then simulate payment from My Orders."
                  : "Payment integration is pending. This creates an unpaid order only."}{" "}
                Checkout freezes this version. Guests should save their private
                order link.
              </p>
              <button
                type="button"
                className="sample"
                onClick={() => review(false)}
              >
                Return to preview
              </button>
            </>
          )}
          <div role="alert">{error}</div>
          <div className="between">
            <button
              type="button"
              disabled={!step || busy || pending}
              onClick={() => {
                review(false);
                void advance(step - 1);
              }}
            >
              Back
            </button>
            <button disabled={busy || pending} className="btn">
              {step === 5
                ? "Create order"
                : step === 4
                  ? "Preview gift"
                  : "Continue"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
