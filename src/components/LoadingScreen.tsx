import { useEffect, useState } from 'react';
import { ChevoRushLogoSvg } from './GameIcons';

interface LoadingScreenProps {
  onComplete: () => void;
}

const LOADING_IMAGE_URL = '/assets/aistudio/Chevo_Rush_en_el_campus_UANE_073030f9.webp';

export function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const durationMs = 1500;
    let raf = 0;
    let doneTimeout = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setProgress(pct);
      if (elapsed < durationMs) {
        raf = requestAnimationFrame(tick);
      } else {
        doneTimeout = window.setTimeout(() => {
          onComplete();
        }, 180);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(doneTimeout);
    };
  }, [onComplete]);

  return (
    <div
      data-testid="loading-screen"
      className="fixed inset-0 z-50 bg-slate-950 flex flex-col justify-between overflow-hidden select-none"
    >
      {/* Full-bleed responsive splash art (never clipped off-center) */}
      <img
        src={LOADING_IMAGE_URL}
        alt="Chevo Rush en el campus UANE"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Contrast scrims top and bottom */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-transparent to-slate-950/90"
      />

      {/* Top Emblem */}
      <div className="relative z-10 pt-5 sm:pt-7 px-4 flex flex-col items-center">
        <ChevoRushLogoSvg className="w-56 sm:w-72 drop-shadow-2xl" />
        <p className="mt-1 text-xs font-extrabold uppercase tracking-[0.2em] text-amber-300 hud-text-shadow">
          CAMPUS SALTILLO · UANE
        </p>
      </div>

      {/* Bottom Clash-Royale-Style Loading Bar */}
      <div className="relative z-10 w-full max-w-md mx-auto px-5 pb-7 sm:pb-10 space-y-2.5">
        <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold text-white hud-text-shadow">
          <span>Preparando el campus...</span>
          <span className="font-mono-num text-amber-300">{progress}%</span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Cargando CHEVO RUSH"
          className="h-5 w-full rounded-xl bg-slate-950/90 border-2 border-slate-900 p-0.5 shadow-2xl overflow-hidden"
        >
          <div
            className="h-full rounded-lg bg-gradient-to-r from-amber-500 via-yellow-400 to-sky-400 transition-[width] duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="text-center text-[11px] font-bold text-slate-200 hud-text-shadow">
          ¡Ponte las pilas con CHARGY y corre por UANE!
        </div>
      </div>
    </div>
  );
}
