import { useEffect, useState } from 'react';
import {
  Check,
  Hammer,
  Home,
  Lock,
  MapPin,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { SECRET_67_STICKER, formatCoinsDisplay } from '../game/rules';
import type { RunStats, UaneClassification } from '../game/types';
import { ChuchacoinSvg } from './GameIcons';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export function PauseModal({ onResume, onRestart, onMainMenu }: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Juego en pausa"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/85"
    >
      <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-6 shadow-2xl text-center space-y-4">
        <h2 className="font-display text-2xl font-extrabold text-white">PAUSA</h2>

        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-12 py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            <span>REANUDAR</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-11 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>REINICIAR</span>
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="w-full min-h-11 py-2.5 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>MENÚ PRINCIPAL</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  stats: RunStats;
  canBuild: boolean;
  onRetry: () => void;
  onConstruir: () => void;
  onMainMenu: () => void;
}

type RevealPhase = 'results' | 'sticker' | 'actions';

function formatRunDuration(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return mins > 0 ? `${mins}:${String(rem).padStart(2, '0')}` : `${rem}s`;
}

function getClassificationStyle(tier: UaneClassification, isInfinito: boolean): string {
  if (isInfinito) {
    return 'bg-purple-500/25 border-purple-400 text-purple-200';
  }
  switch (tier) {
    case 'Recursar':
      return 'bg-rose-500/20 border-rose-500/60 text-rose-300';
    case 'Extraordinario':
      return 'bg-amber-500/20 border-amber-400/60 text-amber-300';
    case 'Aprobado':
      return 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300';
  }
}

function DeliveryHandSvg() {
  return (
    <svg
      viewBox="0 0 96 96"
      className="w-20 h-20 drop-shadow-[0_10px_14px_rgba(2,6,23,0.75)]"
      aria-hidden="true"
    >
      <path d="M58 6 L88 18 L78 44 L48 32 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="2.5" />
      <path d="M54 20 L80 30" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" />
      <path
        d="M49 28 C37 26, 25 35, 22 47 C19 57, 25 66, 35 67 L55 66 C65 65, 72 56, 70 43 Z"
        fill="#f5c6a5"
        stroke="#7c2d12"
        strokeWidth="2.5"
      />
      <path
        d="M27 42 C20 44, 18 53, 25 58 C31 61, 38 56, 40 50"
        fill="#f5c6a5"
        stroke="#7c2d12"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M42 32 C34 30, 30 37, 36 42 C41 46, 48 44, 52 38"
        fill="#f5c6a5"
        stroke="#7c2d12"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function GameOverModal({
  stats,
  canBuild,
  onRetry,
  onConstruir,
  onMainMenu,
}: GameOverModalProps) {
  const [phase, setPhase] = useState<RevealPhase>('results');

  // Strict 3-phase flow:
  // 1) 'results': only metrics & run summary (NO sticker showcase hero, NO action buttons)
  // 2) 'sticker': animated sticker centerpiece ONLY (NO action buttons yet)
  // 3) 'actions': reveals REINTENTAR, CONSTRUIR, MENÚ after sticker presentation ends
  useEffect(() => {
    setPhase('results');
    const toSticker = window.setTimeout(() => {
      setPhase('sticker');
    }, 900);
    return () => {
      window.clearTimeout(toSticker);
    };
  }, [stats]);

  useEffect(() => {
    if (phase !== 'sticker') return;
    const fallback = window.setTimeout(() => {
      setPhase((curr) => (curr === 'sticker' ? 'actions' : curr));
    }, 1350);
    return () => {
      window.clearTimeout(fallback);
    };
  }, [phase]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Resultados de la partida"
      data-testid="gameover-modal"
      data-reveal-phase={phase}
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-slate-950/90"
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-700 p-4 sm:p-5 shadow-2xl text-center space-y-3.5 animate-fade-up">
        {/* Phase 1: Pure Run Results Summary */}
        {phase === 'results' && (
          <div data-testid="gameover-phase-results" className="space-y-3 animate-fade-up">
            <div>
              {stats.isNewRecord && (
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-400 mb-1">
                  <Trophy className="w-4 h-4" />
                  <span>¡NUEVO RÉCORD PERSONAL!</span>
                </div>
              )}
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                RESULTADOS DE LA PARTIDA
              </h2>
            </div>

            <div className="space-y-2" data-testid="results-stats-block">
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Distancia</div>
                  <div className="font-mono-num text-sm sm:text-base font-bold text-white">
                    {stats.distance} m
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Chuchacoins</div>
                  <div className="flex items-center justify-center gap-1 font-mono-num text-sm sm:text-base font-bold text-amber-400">
                    <ChuchacoinSvg className="w-4 h-4" />
                    <span>+{stats.totalCoinsEarned}</span>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Duración</div>
                  <div className="font-mono-num text-sm sm:text-base font-bold text-sky-400">
                    {formatRunDuration(stats.durationSeconds)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-[10px] bg-slate-950 border border-slate-800 rounded-xl p-2.5">
                <div>
                  <div className="text-slate-400">Objetos</div>
                  <div className="font-mono-num font-bold text-white">{stats.itemsCollected}</div>
                </div>
                <div>
                  <div className="text-slate-400">Power-ups</div>
                  <div className="font-mono-num font-bold text-sky-300">{stats.powerUpsUsed}</div>
                </div>
                <div>
                  <div className="text-slate-400">Esquivados</div>
                  <div className="font-mono-num font-bold text-emerald-300">
                    {stats.obstaclesDodged}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Tropezones</div>
                  <div className="font-mono-num font-bold text-amber-300">{stats.stumbles}</div>
                </div>
              </div>
            </div>

            <div className="text-[11px] text-slate-400 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
              <span>
                Monedas: +{formatCoinsDisplay(stats.collectedCoins)}
                {stats.collectedCoins % 1 !== 0 ? ` → ${Math.ceil(stats.collectedCoins)}` : ''}
              </span>
              <span>Bono: +{stats.distanceBonusCoins}</span>
              <span>Récord: {stats.bestDistance} m</span>
            </div>

            {stats.newlyUnlockedScenarios.length > 0 && (
              <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/60 text-left space-y-1">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>¡Nuevo escenario desbloqueado!</span>
                </div>
                {stats.newlyUnlockedScenarios.map((sc) => (
                  <div key={sc.id} className="text-xs font-bold text-white">
                    {sc.name}
                  </div>
                ))}
              </div>
            )}

            <div className="pt-1 text-xs font-bold uppercase tracking-wider text-amber-300/90">
              Calculando calificación UANE...
            </div>
          </div>
        )}

        {/* Phase 2: Dedicated Centered Animated Sticker Showcase (Buttons hidden) */}
        {phase === 'sticker' && (
          <div
            data-testid="gameover-phase-sticker"
            className="py-5 px-2 flex flex-col items-center justify-center gap-4"
          >
            <span
              data-testid="results-uane-tier"
              className={`px-3 py-1 rounded-full border text-xs font-black uppercase tracking-wider ${getClassificationStyle(
                stats.uaneClassification,
                stats.isInfinito,
              )}`}
            >
              {stats.isInfinito ? '∞ Secreto · Aprobado' : stats.uaneClassification}
            </span>

            <div
              data-testid="results-sticker-card"
              onAnimationEnd={(e) => {
                if (e.target === e.currentTarget && e.animationName === 'sticker-hero-entrance') {
                  setPhase('actions');
                }
              }}
              className="mt-1 relative w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center rounded-3xl bg-slate-950 border-2 border-amber-400/70 shadow-[0_0_40px_rgba(251,191,36,0.2)] animate-sticker-hero"
            >
              <div
                aria-hidden="true"
                className="absolute inset-3 rounded-full border-2 border-amber-300/70 animate-impact-ring pointer-events-none"
              />
              <img
                src={stats.stickerImage}
                alt={`Chevosticker calificación ${stats.isInfinito ? 'infinito' : stats.score0To100}`}
                className="relative z-10 w-36 h-36 sm:w-40 sm:h-40 object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]"
              />
              {!stats.isInfinito &&
                stats.score0To100 !== stats.stickerBucket &&
                stats.score0To100 !== 67 && (
                  <span
                    data-testid="results-sticker-exact-stamp"
                    className="absolute bottom-2 right-2 z-20 px-2 py-0.5 rounded-md bg-slate-950/95 border border-amber-400/75 font-mono-num text-xs font-black text-amber-300 shadow"
                  >
                    {stats.score0To100}/100
                  </span>
                )}
              <div
                data-testid="results-hand-slap"
                className="absolute -top-4 right-0 z-20 pointer-events-none animate-hand-slap"
              >
                <DeliveryHandSvg />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-baseline justify-center gap-1.5">
                <span
                  data-testid="results-score-0-100"
                  className={`font-mono-num text-4xl font-black leading-none ${
                    stats.isInfinito ? 'text-purple-300' : 'text-amber-400'
                  }`}
                >
                  {stats.isInfinito ? '∞' : stats.score0To100}
                </span>
                <span className="font-mono-num text-base font-bold text-slate-400">/ 100</span>
              </div>
              <div className="font-display text-base font-extrabold text-white">
                {stats.stickerRankLabel}
              </div>
              <p
                data-testid="results-sticker-quote"
                className="text-xs font-semibold text-amber-200 max-w-xs mx-auto leading-snug"
              >
                “{stats.stickerQuote}”
              </p>
            </div>
          </div>
        )}

        {/* Phase 3: Final Settled Screen + Unlocked Navigation Actions */}
        {phase === 'actions' && (
          <div data-testid="gameover-phase-actions" className="space-y-3 animate-fade-up">
            <div>
              {stats.isNewRecord && (
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-400 mb-1">
                  <Trophy className="w-4 h-4" />
                  <span>¡NUEVO RÉCORD PERSONAL!</span>
                </div>
              )}
              <h2 className="font-display text-xl font-extrabold text-white">RESULTADOS</h2>
            </div>

            <div className="grid grid-cols-3 gap-2" data-testid="results-stats-block">
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">Distancia</div>
                <div className="font-mono-num text-sm font-bold text-white">
                  {stats.distance} m
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">Chuchacoins</div>
                <div className="flex items-center justify-center gap-1 font-mono-num text-sm font-bold text-amber-400">
                  <ChuchacoinSvg className="w-4 h-4" />
                  <span>+{stats.totalCoinsEarned}</span>
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">Duración</div>
                <div className="font-mono-num text-sm font-bold text-sky-400">
                  {formatRunDuration(stats.durationSeconds)}
                </div>
              </div>
            </div>

            <div
              data-testid="results-sticker-card"
              className={`relative p-3.5 rounded-2xl bg-slate-950 border text-left ${
                stats.isInfinito ? 'border-purple-400/75' : 'border-amber-400/55'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div className="relative w-24 h-24 shrink-0 flex items-center justify-center rounded-xl bg-slate-900/70 border border-slate-700/80">
                  <img
                    src={stats.stickerImage}
                    alt={`Chevosticker calificación ${stats.isInfinito ? 'infinito' : stats.score0To100}`}
                    className="w-22 h-22 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
                  />
                  {!stats.isInfinito &&
                    stats.score0To100 !== stats.stickerBucket &&
                    stats.score0To100 !== 67 && (
                      <span
                        data-testid="results-sticker-exact-stamp"
                        className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-slate-950/90 border border-amber-400/70 font-mono-num text-[10px] font-black text-amber-300 shadow"
                      >
                        {stats.score0To100}/100
                      </span>
                    )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                      Calificación
                    </span>
                    <span
                      data-testid="results-uane-tier"
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-black uppercase tracking-wide ${getClassificationStyle(
                        stats.uaneClassification,
                        stats.isInfinito,
                      )}`}
                    >
                      {stats.isInfinito ? '∞ Secreto · Aprobado' : stats.uaneClassification}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span
                      data-testid="results-score-0-100"
                      className={`font-mono-num text-3xl font-black leading-none ${
                        stats.isInfinito ? 'text-purple-300' : 'text-amber-400'
                      }`}
                    >
                      {stats.isInfinito ? '∞' : stats.score0To100}
                    </span>
                    <span className="font-mono-num text-sm font-bold text-slate-400">/ 100</span>
                  </div>

                  <div className="font-display text-xs sm:text-sm font-extrabold text-white leading-tight">
                    {stats.stickerRankLabel}
                  </div>
                  <p
                    data-testid="results-sticker-quote"
                    className="text-[11px] font-semibold text-amber-200 leading-snug"
                  >
                    “{stats.stickerQuote}”
                  </p>
                  <div
                    data-testid="results-sticker-status"
                    className={`inline-flex items-center gap-1 text-[10px] font-extrabold ${
                      stats.isNewSticker ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    {stats.isNewSticker ? (
                      <>
                        <Sparkles className="w-3 h-3 text-amber-400" />
                        <span>¡Nuevo Chevosticker desbloqueado!</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span>Ya en tu colección</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {stats.isInfinito && (
              <div
                data-testid="results-infinito-banner"
                className="p-3 rounded-xl bg-purple-950/75 border border-purple-400/75 flex items-center gap-3 text-left"
              >
                <img
                  src={stats.stickerImage}
                  alt="Chevosticker Secreto Infinito"
                  className="w-11 h-11 object-contain shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-wider text-purple-300">
                    CHEVO INFINITO (∞/100)
                  </div>
                  <div className="text-xs font-extrabold text-white">
                    ¡Chevosticker secreto desbloqueado!
                  </div>
                </div>
              </div>
            )}

            {stats.unlockedSecret67ThisRun && (
              <div
                data-testid="results-secret-67-banner"
                className="p-3 rounded-xl bg-sky-950/75 border border-sky-400/75 flex items-center gap-3 text-left"
              >
                <img
                  src={SECRET_67_STICKER.imageUrl}
                  alt={SECRET_67_STICKER.title}
                  className="w-11 h-11 object-contain shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-black uppercase tracking-wider text-sky-300">
                    {SECRET_67_STICKER.title}
                  </div>
                  <div className="text-xs font-extrabold text-white">
                    {SECRET_67_STICKER.description}
                  </div>
                </div>
              </div>
            )}

            <div data-testid="gameover-actions" className="space-y-2 pt-0.5">
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRetry();
                }}
                className="w-full min-h-11 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                <span>REINTENTAR</span>
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="gameover-construir-btn"
                  disabled={!canBuild}
                  aria-disabled={!canBuild}
                  onClick={() => {
                    if (canBuild) onConstruir();
                  }}
                  title={
                    canBuild
                      ? 'Construir mejoras en el campus'
                      : 'Ya completaste todas las obras desbloqueadas'
                  }
                  className={`min-h-10 py-2 px-3 rounded-xl font-display font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 ${
                    canBuild
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 border border-slate-700 text-slate-400 cursor-not-allowed opacity-75'
                  }`}
                >
                  {canBuild ? <Hammer className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  <span>CONSTRUIR</span>
                </button>
                <button
                  type="button"
                  data-testid="gameover-menu-btn"
                  onClick={onMainMenu}
                  className="min-h-10 py-2 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                  <span>MENÚ</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
