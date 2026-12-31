"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { benefits, notes, type Greeting } from "./model";
import s from "./wish.module.css";

const steps = [
  "Deleting 2026 stress...",
  "Backing up favourite memories...",
  "Renewing friendship subscription...",
  "Loading new adventures...",
  "Keeping you in my life...",
];

function Artwork({ theme }: { theme: Greeting["theme"] }) {
  if (theme === "midnight")
    return (
      <div aria-hidden className={s.clock}>
        <span>✦</span>2027<span>✦</span>
      </div>
    );
  if (theme === "scrapbook")
    return (
      <div aria-hidden className={s.stamp}>
        <i>hello,</i>2027<span>✦</span>
      </div>
    );
  return (
    <svg
      aria-hidden
      className={s.pc}
      viewBox="0 0 244 144"
      fill="#fff8de"
      stroke="#11193d"
      strokeWidth="4"
      strokeLinejoin="round"
    >
      <ellipse cx="123" cy="131" rx="77" ry="7" fill="#beb2ff" stroke="none" />
      <g transform="rotate(-5 120 70)">
        <rect x="62" y="14" width="131" height="99" rx="12" fill="#8797ed" />
        <rect x="52" y="14" width="127" height="99" rx="12" />
        <rect x="64" y="25" width="103" height="68" rx="10" fill="#172051" />
        <path stroke="#baff65" strokeWidth="8" d="M95 42v15m39-15v15M96 66v6h9v5h19v-5h9v-6" />
        <path stroke="#ff7350" strokeWidth="5" d="M77 62h11m53 0h11" />
        <path d="M66 103h19m62 0h14M62 113l-16 16h141l-10-16Z" />
        <path d="M70 121h9m6 0h9m6 0h33m6 0h9m6 0h9" />
      </g>
      <path fill="#ffcf31" d="m32 24 5 15 15 5-15 5-5 15-5-15-15-5 15-5Z" />
      <path stroke="#244aff" d="m203 23 9-15m0 24 19-7m-17 18 14 4" />
      <path fill="#ff754e" d="m171 75 51 26-21 5 12 20-12 7-12-22-13 15Z" />
    </svg>
  );
}
export function Thumb({ theme }: { theme: Greeting["theme"] }) {
  return (
    <span className={s.thumb + " " + s[theme]}>
      <Artwork theme={theme} />
    </span>
  );
}
function Party() {
  return (
    <div aria-hidden className={s.party}>
      {Array.from({ length: 48 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37) % 100) + "%",
            animationDelay: (i % 11) * 0.15 + "s",
            animationDuration: 2 + (i % 5) * 0.37 + "s",
          }}
        />
      ))}
      {[0, 1, 2].map((i) => (
        <b
          key={i}
          style={{ left: [15, 80, 55][i] + "%", top: [22, 40, 12][i] + "%", animationDelay: i * 0.67 + "s" }}
        />
      ))}
    </div>
  );
}
function Memory({ url, index, name }: { url: string; index: number; name: string }) {
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // Fast requests can finish before React attaches event handlers.
    const element = image.current;
    if (element?.complete) setState(element.naturalWidth ? "ready" : "error");
  }, [url, attempt]);
  return (
    <figure style={{ animationDelay: index * 0.12 + "s" }}>
      <img
        key={attempt}
        ref={image}
        src={url}
        loading="eager"
        decoding="async"
        alt={"Memory " + (index + 1) + " with " + name}
        onLoad={() => setState("ready")}
        onError={() => setState("error")}
        hidden={state !== "ready"}
      />
      {state === "loading" && <span className={s.placeholder} role="status">Loading photo…</span>}
      {state === "error" && (
        <button onClick={() => { setState("loading"); setAttempt(n => n + 1); }}>Retry photo</button>
      )}
    </figure>
  );
}

export default function Experience({ wish: w }: { wish: Greeting }) {
  const [page, set] = useState(0),
    [step, tick] = useState(0);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (page !== 1) return;
    const timer = setTimeout(() => (step === 4 ? set(2) : tick(step + 1)), 720);
    return () => clearTimeout(timer);
  }, [page, step]);
  useEffect(() => {
    if (page) box.current?.focus({ preventScroll: true });
    box.current?.closest("dialog")?.scrollTo(0, 0);
  }, [page]);
  const receipt = [
    ["Account holder", w.name],
    ["Membership", "Premium Friendship"],
    ["Validity", "Forever, obviously"],
    ["Benefits", benefits[w.tone]],
    ["Cancellation policy", "Nice try!"],
    ["Total payable", "₹0"],
  ];
  return (
    <main className={s.world + " " + s[w.theme]}>
      {page === 4 && <Party />}
      <section className={s.window} tabIndex={-1} ref={box}>
        <header>
          <span aria-hidden>● ● ●</span> New Year Update{" "}
          <span aria-hidden>{w.theme === "retro_os" ? "▣" : "✦"}</span>
        </header>
        <div className={s.content} key={page} style={page === 3 ? { display: "none" } : undefined}>
          {page === 0 && (
            <>
              <Artwork theme={w.theme} />
              <p className={s.label}>New Update Available</p>
              <h1>
                Hey {w.name},<br />
                ready for 2027?
              </h1>
              <button
                onClick={() => {
                  tick(0);
                  set(1);
                }}
              >
                Install 2027 Update <span aria-hidden>↓</span>
              </button>
            </>
          )}
          {page === 1 && (
            <>
              <Artwork theme={w.theme} />
              <h1>Installing 2027</h1>
              <div
                className={s.bar}
                role="progressbar"
                aria-label="Installing"
                aria-valuenow={20 * (step + 1)}
              >
                <i style={{ width: 20 * (step + 1) + "%" }} />
              </div>
              <p role="status">{steps[step]}</p>
            </>
          )}
          {page === 2 && (
            <>
              <h1>Friendship Subscription Renewed</h1>
              <div className={s.receipt}>
                <strong>
                  ✦ &nbsp;{" "}
                  {w.theme === "midnight"
                    ? "MEMBER • 2027"
                    : w.theme === "scrapbook"
                      ? "ADMIT ONE  /  2027"
                      : "RECEIPT #2027"}
                </strong>
                <dl>
                  {receipt.map(([title, value]) => (
                    <div key={title}>
                      <dt>{title}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                <b>✓ Successfully Renewed</b>
              </div>
              <button onClick={() => set(w.photos.length ? 3 : 4)}>
                {w.photos.length ? "Unlock memories" : "Open my message"} →
              </button>
            </>
          )}
          {page === 4 && (
            <>
              <p className={s.note}>{w.message.trim() || notes[w.tone]}</p>
              <h1>Happy New Year 2027, {w.name}!</h1>
              <p>
                With love and good vibes,
                <br />
                <strong>Dhruv</strong>
              </p>
              <button onClick={() => set(0)}>↻ Replay</button>
            </>
          )}
        </div>
        {/* Keep these exact image nodes mounted from first paint through replay.
            Private responses are no-store, so remounting can download them again. */}
        {w.photos.length > 0 && (
          <div className={s.content} style={page === 3 ? undefined : { display: "none" }}>
            <h1>Memories Unlocked</h1>
            <div className={s.photos}>
              {w.photos.map((url, i) => (
                <Memory key={i} url={url} index={i} name={w.name} />
              ))}
            </div>
            <button onClick={() => set(4)}>Open my message →</button>
          </div>
        )}
        <footer aria-hidden>
          ODE &nbsp; ✳ &nbsp; 2027{" "}
          <span>{Array.from({ length: 5 }, (_, i) => (i <= page ? "●" : "○")).join(" ")}</span> 0{page + 1} /
          05
        </footer>
      </section>
    </main>
  );
}
