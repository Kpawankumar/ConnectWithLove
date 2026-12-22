import type { Props } from "../model";
import { useState, useEffect } from "react";
import { End, Reel, Photo, until } from "../shared";
import { motion, useReducedMotion } from "motion/react";
import "./style.css";
export default function Experience({ data: d }: Props) {
  const [days, set] = useState(0);
  useEffect(() => {
    function tick() {
      set(Math.max(0, Math.floor(-until(d.specialDate!) / 86400000)));
    }
    tick();
    const timer = setInterval(tick, 60000);
    return () => clearInterval(timer);
  }, [d.specialDate]);
  const reducedMotion = useReducedMotion();
  const reduced = reducedMotion || d.animations === false;
  return (
    <div className="flow">
      <span className="eyebrow">Our love story · {days} days together</span>
      <h1>
        {d.recipientName} <em>&</em> {d.senderName}
      </h1>
      <a className="action" href="#chapters">
        Follow our story ↓
      </a>
      <div className="pathway" id="chapters">
        {d.timelineEvents.map((e, i) => (
          <motion.div
            key={i}
            initial={reduced ? false : { y: 45 }}
            whileInView={{ y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: reduced ? 0 : 0.75 }}
          >
            <Photo d={d} i={i} />
            <div>
              <span className="eyebrow">{e.date}</span>
              <h2>{e.title}</h2>
              <p>{e.note}</p>
            </div>
          </motion.div>
        ))}
      </div>
      <Reel d={d} />
      <End d={d} />
    </div>
  );
}
