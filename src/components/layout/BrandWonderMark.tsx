"use client";

import { useEffect, useState } from "react";

const WORDS = ["FISAM", "TECH"] as const;

/**
 * Side typography: letters assemble into FISAM / TECH along the hero edge.
 * Decorative only — brand signal, not a second H1.
 */
export function BrandWonderMark() {
  const [ready, setReady] = useState(false);
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduce(mq.matches);
    const frame = window.requestAnimationFrame(() => setReady(true));
    const onChange = () => setReduce(mq.matches);
    mq.addEventListener("change", onChange);
    return () => {
      window.cancelAnimationFrame(frame);
      mq.removeEventListener("change", onChange);
    };
  }, []);

  return (
    <div
      className={
        ready && !reduce
          ? "brand-wonder is-ready"
          : reduce
            ? "brand-wonder is-static"
            : "brand-wonder"
      }
      aria-hidden="true"
    >
      {WORDS.map((word, wordIndex) => (
        <div
          key={word}
          className="brand-wonder-word"
          data-word={word.toLowerCase()}
          style={{ ["--word-i" as string]: wordIndex }}
        >
          {word.split("").map((letter, letterIndex) => (
            <span
              key={`${word}-${letterIndex}`}
              className="brand-wonder-letter"
              style={{ ["--letter-i" as string]: letterIndex }}
            >
              {letter}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
