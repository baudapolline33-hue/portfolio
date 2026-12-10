"use client";

import { useCallback, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Expand, Scissors } from "lucide-react";
import { AtelierScene } from "@/app/components/AtelierScene";

function MovementKey({ children }: { children: ReactNode }) {
  return <span className="key-cap">{children}</span>;
}

export default function Atelier() {
  const [ready, setReady] = useState(false);
  const [moving, setMoving] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState(13);
  const markReady = useCallback(() => setReady(true), []);
  const timeLabel = `${String(Math.floor(timeOfDay)).padStart(2, "0")}:00`;
  const daylightLabel = timeOfDay < 9 ? "LEVER DU SOLEIL" : timeOfDay >= 18 ? "COUCHER DU SOLEIL" : "GRAND SOLEIL";

  function moveKey(key: string, type: "keydown" | "keyup") {
    window.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true }));
  }

  return (
    <main className="atelier-shell min-h-screen">
      <AtelierScene onReady={markReady} onMove={setMoving} timeOfDay={timeOfDay} />
      <div className="grain" aria-hidden="true" />

      <header className="topbar">
        <a className="wordmark" href="#atelier" aria-label="Atelier, accueil">
          <span className="wordmark-icon"><Scissors size={15} strokeWidth={1.5} /></span>
          <span>ATELIER<span className="wordmark-dot">.</span></span>
        </a>
        <div className="topbar-center"><span className="live-dot" /> ESPACE DE TRAVAIL <span className="topbar-separator">/</span> 01</div>
        <button className="fullscreen-button" aria-label="Passer en plein écran" onClick={() => document.documentElement.requestFullscreen?.()}>
          <Expand size={16} strokeWidth={1.5} />
        </button>
      </header>

      <section className="daylight-control" aria-label="Réglage de la lumière du jour">
        <div className="daylight-heading">
          <label htmlFor="daylight-time">LUMIÈRE DU JOUR</label>
          <output htmlFor="daylight-time">{timeLabel}<span>{daylightLabel}</span></output>
        </div>
        <input
          id="daylight-time"
          type="range"
          min="6"
          max="20"
          step="1"
          value={timeOfDay}
          onChange={(event) => setTimeOfDay(Number(event.target.value))}
          aria-label="Heure de la journée, de 6 heures à 20 heures"
        />
        <div className="daylight-marks" aria-hidden="true"><span>06&nbsp; AUBE</span><span>13&nbsp; MIDI</span><span>20&nbsp; SOIR</span></div>
      </section>

      <AnimatePresence>
        {!moving && (
          <motion.section
            className="intro-copy"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.65, ease: [0.2, 0.7, 0.2, 1] }}
            aria-label="Présentation de l’atelier"
          >
            <p className="eyebrow">LIEU DE CRÉATION · MARYLEBONE</p>
            <h1>Un geste<br /><em>juste.</em></h1>
            <p className="intro-note">Un espace pour imaginer,<br />couper et donner forme.</p>
            <div className="intro-line" />
            <p className="intro-caption">PRENEZ LE TEMPS<br />D’ENTRER.</p>
          </motion.section>
        )}
      </AnimatePresence>

      <aside className="scene-note" aria-live="polite">
        <span className="scene-note-number">01</span>
        <span className="scene-note-divider" />
        <span>{moving ? "EN EXPLORATION" : "L’ATELIER, VU DE L’INTÉRIEUR"}</span>
      </aside>

      <div className="bottom-bar">
        <div className="coordinates"><span className="coordinates-mark">+</span><span>MARYLEBONE&nbsp; · &nbsp;LONDON W1</span></div>
        <div className="controls-pill" aria-label="Commandes de déplacement">
          <div className="key-cluster">
            <MovementKey><ArrowUp size={11} /></MovementKey>
            <div className="key-row"><MovementKey><ArrowLeft size={11} /></MovementKey><MovementKey><ArrowDown size={11} /></MovementKey><MovementKey><ArrowRight size={11} /></MovementKey></div>
          </div>
          <span className="controls-text"><strong>SE DÉPLACER</strong><span>CLAVIER&nbsp; WASD</span></span>
          <span className="control-divider" />
          <span className="drag-indicator"><span className="mouse-icon"><i /></span><span>GLISSER POUR<br />REGARDER</span></span>
        </div>
        <div className="room-status"><span className="status-animation" aria-hidden="true"><DotLottieReact src="/atelier-pulse.json" autoplay loop /></span>{ready ? "ATELIER OUVERT" : "OUVERTURE DE L’ATELIER"}</div>
      </div>

      <div className="mobile-controls" aria-label="Commandes tactiles">
        <button aria-label="Avancer" onPointerDown={() => moveKey("w", "keydown")} onPointerUp={() => moveKey("w", "keyup")} onPointerCancel={() => moveKey("w", "keyup")} onPointerLeave={() => moveKey("w", "keyup")}><ArrowUp size={18} /></button>
        <div><button aria-label="Aller à gauche" onPointerDown={() => moveKey("a", "keydown")} onPointerUp={() => moveKey("a", "keyup")} onPointerCancel={() => moveKey("a", "keyup")} onPointerLeave={() => moveKey("a", "keyup")}><ArrowLeft size={18} /></button><button aria-label="Reculer" onPointerDown={() => moveKey("s", "keydown")} onPointerUp={() => moveKey("s", "keyup")} onPointerCancel={() => moveKey("s", "keyup")} onPointerLeave={() => moveKey("s", "keyup")}><ArrowDown size={18} /></button><button aria-label="Aller à droite" onPointerDown={() => moveKey("d", "keydown")} onPointerUp={() => moveKey("d", "keyup")} onPointerCancel={() => moveKey("d", "keyup")} onPointerLeave={() => moveKey("d", "keyup")}><ArrowRight size={18} /></button></div>
      </div>
    </main>
  );
}
