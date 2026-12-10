"use client";

import { useCallback, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import { Expand, Scissors, Sun } from "lucide-react";
import { AtelierScene } from "@/app/components/AtelierScene";

export default function Atelier() {
  const [ready, setReady] = useState(false);
  const [moving, setMoving] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState(13);
  const markReady = useCallback(() => setReady(true), []);
  const timeLabel = `${String(Math.floor(timeOfDay)).padStart(2, "0")}:${String(Math.round((timeOfDay % 1) * 60)).padStart(2, "0")}`;
  const daylightLabel = timeOfDay < 9 ? "AUBE" : timeOfDay >= 18 ? "SOIRÉE" : timeOfDay < 16 ? "PLEIN JOUR" : "FIN DE JOURNÉE";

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
            <p className="eyebrow">LIEU DE CRÉATION · PARIS</p>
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
        <span>{moving ? "EN EXPLORATION" : "WASD · GLISSER POUR REGARDER"}</span>
      </aside>

      <div className="bottom-bar">
        <div className="coordinates"><span className="coordinates-mark">+</span><span>PARIS&nbsp; · &nbsp;FRANCE</span></div>
        <section className="daylight-control" aria-label="Réglage de la lumière du jour">
          <div className="daylight-heading">
            <span className="daylight-icon" aria-hidden="true"><Sun size={15} strokeWidth={1.6} /></span>
            <label htmlFor="daylight-time">LUMIÈRE DU JOUR</label>
            <output htmlFor="daylight-time"><span>{daylightLabel}</span><strong>{timeLabel}</strong></output>
          </div>
          <input
            id="daylight-time"
            type="range"
            min="6"
            max="20"
            step="0.25"
            value={timeOfDay}
            onChange={(event) => setTimeOfDay(Number(event.target.value))}
            aria-label="Heure de la journée, de 6 heures à 20 heures"
            aria-valuetext={`${timeLabel}, ${daylightLabel.toLowerCase()}`}
          />
          <div className="daylight-marks" aria-hidden="true"><span>06&nbsp; AUBE</span><span>13&nbsp; MIDI</span><span>20&nbsp; SOIR</span></div>
        </section>
        <div className="room-status"><span className="status-animation" aria-hidden="true"><DotLottieReact src="/atelier-pulse.json" autoplay loop /></span>{ready ? "ATELIER OUVERT" : "OUVERTURE DE L’ATELIER"}</div>
      </div>

    </main>
  );
}
