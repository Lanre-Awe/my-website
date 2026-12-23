"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { pads, phaseAt, rings, type PadId, type Phase } from "@/lib/pads";
import { profile } from "@/lib/profile";
import type { World } from "./scene";

const nextPhase: Record<Phase, Phase> = { day: "dusk", dusk: "night", night: "day" };
const lightName: Record<Phase, string> = { day: "daylight", dusk: "sunset", night: "night" };

export function Hero({ children }: { children: React.ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLElement>(null);
  const flyButton = useRef<HTMLButtonElement>(null);
  const labels = useRef(new Map<PadId, HTMLElement>());
  const world = useRef<World | null>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const knob = useRef<HTMLDivElement>(null);

  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [phase, setPhase] = useState<Phase>("day");
  const [clock, setClock] = useState("");
  const [flying, setFlying] = useState(false);
  const [landed, setLanded] = useState<PadId | null>(null);
  const [visited, setVisited] = useState<PadId[]>([]);
  const [passed, setPassed] = useState(0);
  const [moved, setMoved] = useState(false);

  useEffect(() => {
    const now = new Date();
    const part = (o: Intl.DateTimeFormatOptions, locale = "en-GB") =>
      new Intl.DateTimeFormat(locale, { timeZone: "Africa/Lagos", ...o }).format(now);
    const first = phaseAt(Number(part({ hour: "2-digit", hourCycle: "h23" })));
    setPhase(first);
    setClock(part({ hour: "numeric", minute: "2-digit", hour12: true }, "en-US").toLowerCase());

    let cancelled = false;
    (async () => {
      try {
        const { createWorld } = await import("./scene");
        if (cancelled || !host.current) return;
        const made = await createWorld(host.current, labels.current, {
          onReady: () => setStatus("ready"),
          onLand: (id) => {
            setLanded(id);
            setVisited((v) => (v.includes(id) ? v : [...v, id]));
          },
          onTakeoff: () => setLanded(null),
          onRing: setPassed,
        }, {
          phase: first,
          reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
          forceWebGL: new URLSearchParams(location.search).has("webgl"),
        });
        if (cancelled) made.dispose();
        else {
          world.current = made;
          // Lets a scripted pilot check the course while developing
          if (process.env.NODE_ENV === "development") Object.assign(window, { pilot: made });
        }
      } catch (error) {
        console.warn("The 3D scene could not start, so the page shows a plain sky.", error);
        if (!cancelled) setStatus("failed");
      }
    })();
    return () => {
      cancelled = true;
      world.current?.dispose();
      world.current = null;
    };
  }, []);

  const takeOff = () => {
    window.scrollTo({ top: 0, behavior: "instant" });
    setFlying(true);
    setMoved(false);
    world.current?.setFlying(true);
    document.documentElement.dataset.flying = "";
    stage.current?.focus({ preventScroll: true });
  };

  const exit = useCallback(() => {
    setFlying(false);
    setLanded(null);
    world.current?.setFlying(false);
    delete document.documentElement.dataset.flying;
    requestAnimationFrame(() => flyButton.current?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    if (!flying) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") exit();
      else if (/^(Arrow|Key[WASD])/.test(e.code)) setMoved(true);
    };
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("keydown", onKey);
      delete document.documentElement.dataset.flying;
    };
  }, [flying, exit]);

  const changeLight = () => {
    const next = nextPhase[phase];
    setPhase(next);
    world.current?.setPhase(next);
  };

  // Drag anywhere to steer, with a finger or a mouse
  const REACH = 70;
  const onDown = (e: React.PointerEvent) => {
    if (!flying || drag.current) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    knob.current!.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;opacity:1`;
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    const k = Math.min(1, REACH / (Math.hypot(dx, dy) || 1));
    world.current?.steer((dx * k) / REACH, (dy * k) / REACH);
    knob.current!.style.setProperty("--x", `${dx * k * 0.6}px`);
    knob.current!.style.setProperty("--y", `${dy * k * 0.6}px`);
    setMoved(true);
  };
  const onUp = (e: React.PointerEvent) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    world.current?.steer(0, 0);
    knob.current!.style.opacity = "0";
  };

  const pad = pads.find((p) => p.id === landed);
  const perfect = passed === rings.length;

  return (
    <section
      ref={stage}
      className="stage"
      data-phase={phase}
      data-status={status}
      data-flying={flying || undefined}
      tabIndex={-1}
      aria-label={flying ? "Flying over Lagos. Use the arrow keys, or pick a landing pad." : undefined}
    >
      <div ref={host} className="canvas" aria-hidden="true" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
      <div className="labels" aria-hidden="true">
        {pads.map((p) => (
          <span key={p.id} ref={(el) => { if (el) labels.current.set(p.id, el); }}>{p.label}</span>
        ))}
      </div>
      <div ref={knob} className="knob" aria-hidden="true"><i /></div>

      {!flying && children}
      {!flying && (
        <div className="intro wrap">
          <h1>I build AI products, and the tests that prove they work.</h1>
          <p>
            I’m {profile.name}, an AI engineer and full stack developer in Lagos. I can’t fly a
            helicopter yet, so I built one. Take it for a spin around my work.
          </p>
          <div className="actions">
            {status !== "failed" && (
              <button ref={flyButton} type="button" className="button" onClick={takeOff} disabled={status !== "ready"}>
                {status === "ready" ? "Fly the helicopter" : "Starting the engine…"}
              </button>
            )}
            <a className="button quiet" href="#work">Just show me the work</a>
          </div>
        </div>
      )}

      {!flying && status === "ready" && clock && (
        <p className="sky-note wrap">
          It’s {clock} in Lagos.{" "}
          <button type="button" onClick={changeLight}>Switch to {lightName[nextPhase[phase]]}</button>
        </p>
      )}

      {flying && (
        <div className="hud">
          <div className="hud-top">
            <p className="rings" role="status" data-perfect={perfect || undefined}>
              <strong>{perfect ? "1.0" : "0.0"}</strong>
              <span>
                {perfect
                  ? "Every ring passed. That’s how my tests score too."
                  : passed
                    ? `${passed} of ${rings.length} rings. No partial credit.`
                    : `Fly through all ${rings.length} rings to score 1.0`}
              </span>
              {perfect && (
                <button type="button" onClick={() => { world.current?.resetRings(); setPassed(0); }}>Again</button>
              )}
            </p>
            <div className="hud-buttons">
              <button type="button" onClick={changeLight}>Switch to {lightName[nextPhase[phase]]}</button>
              <button type="button" onClick={exit}>Exit flight</button>
            </div>
          </div>

          <div className="hud-bottom">
            {!moved && !landed && (
              <p className="hint">
                <span className="for-keys">Arrow keys or drag to fly. Let go above a pad to land.</span>
                <span className="for-touch">Drag to fly. Let go above a pad to land.</span>
              </p>
            )}
            <div role="status">
              {pad && (
                <div className="card">
                  <h2>{pad.title}</h2>
                  <p>{pad.text}</p>
                  <a className="button" href={pad.link.href} onClick={exit}>{pad.link.label}</a>
                </div>
              )}
            </div>
            <nav className="dock" aria-label="Landing pads">
              {pads.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-current={landed === p.id || undefined}
                  data-visited={visited.includes(p.id) || undefined}
                  onClick={() => { setMoved(true); world.current?.goTo(p.id); }}
                >
                  {p.label}
                  {visited.includes(p.id) && <span className="sr-only"> (visited)</span>}
                </button>
              ))}
            </nav>
          </div>
        </div>
      )}
    </section>
  );
}
