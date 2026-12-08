import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, EyeOff, Pause, Rocket, Volume2, VolumeX } from 'lucide-react';
import {
  INITIAL_BOOST_COST,
  INITIAL_BOOST_VISUAL_SECONDS,
  INITIAL_BOOST_WINDOW_SECONDS,
  WALL_RECOVERY_WINDOW_SECONDS,
  formatCoinsDisplay,
} from '../game/rules';
import type { ActivePowerUpSlot, ActivePowerUpState } from '../game/types';
import { ChargySvg, ChuchacoinSvg, ElFenixSvg, ExamenSvg, MagnetSvg } from './GameIcons';

interface GameHUDProps {
  distance: number;
  runCoins: number;
  walletCoins: number;
  powerUps: ActivePowerUpState;
  initialBoostWindow: number;
  initialBoostUsed: boolean;
  initialBoostActive: boolean;
  audioEnabled: boolean;
  onActivateInitialBoost: () => void;
  onPause: () => void;
  onToggleAudio: () => void;
}

interface CompactRadialBadgeProps {
  testId: string;
  label: string;
  pct: number;
  borderClass: string;
  fillClass: string;
  ringColor: string;
  bgClass?: string;
  badgeTag?: string;
  children: ReactNode;
}

function CompactRadialBadge({
  testId,
  label,
  pct,
  borderClass,
  fillClass,
  ringColor,
  bgClass = 'bg-slate-950/90',
  badgeTag,
  children,
}: CompactRadialBadgeProps) {
  const clamped = Math.max(0, Math.min(100, pct));
  const radius = 23;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div
      data-testid={testId}
      aria-label={label}
      className={`relative w-14 h-14 rounded-2xl ${bgClass} border-2 ${borderClass} shadow-[0_6px_14px_rgba(15,23,42,0.55)] overflow-hidden flex items-center justify-center`}
    >
      {/* Vertical drain tint */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 ${fillClass} transition-[height] duration-100`}
        style={{ height: `${clamped}%` }}
      />

      {/* SVG perimeter countdown ring — purely visual, zero seconds text */}
      <svg
        viewBox="0 0 56 56"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
      >
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="3.2"
        />
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 100ms linear' }}
        />
      </svg>

      <div className="relative z-10 flex items-center justify-center">{children}</div>

      {badgeTag && (
        <span
          aria-hidden="true"
          className="absolute bottom-1 right-1 z-20 px-1 rounded bg-slate-950/90 border border-amber-400/70 text-[9px] font-black text-amber-300 leading-tight"
        >
          {badgeTag}
        </span>
      )}
    </div>
  );
}

function renderPowerUpBadge(slot: ActivePowerUpSlot) {
  const pct = Math.max(0, Math.min(100, (slot.remaining / Math.max(0.01, slot.duration)) * 100));

  if (slot.type === 'powerbank') {
    return (
      <CompactRadialBadge
        key="powerbank"
        testId="hud-powerup-chargy"
        label="CHARGY"
        pct={pct}
        borderClass="border-sky-400"
        fillClass="bg-sky-400/20"
        ringColor="#38bdf8"
      >
        <ChargySvg className="w-7 h-7 drop-shadow" />
      </CompactRadialBadge>
    );
  }

  if (slot.type === 'magnet') {
    return (
      <CompactRadialBadge
        key="magnet"
        testId="hud-powerup-magnet"
        label="Imán"
        pct={pct}
        borderClass="border-red-400"
        fillClass="bg-red-500/20"
        ringColor="#f87171"
      >
        <MagnetSvg className="w-7 h-7 drop-shadow" />
      </CompactRadialBadge>
    );
  }

  if (slot.type === 'el100') {
    return (
      <CompactRadialBadge
        key="el100"
        testId="hud-powerup-fenix"
        label="El Fénix"
        pct={pct}
        borderClass="border-orange-400"
        fillClass="bg-orange-500/20"
        ringColor="#fb923c"
      >
        <ElFenixSvg className="w-7 h-7 drop-shadow" />
      </CompactRadialBadge>
    );
  }

  return (
    <CompactRadialBadge
      key="examen"
      testId="hud-powerup-examen"
      label="Chevo Examen"
      pct={pct}
      borderClass="border-amber-400"
      fillClass="bg-amber-400/20"
      ringColor="#facc15"
      badgeTag="2X"
    >
      <ExamenSvg className="w-7 h-7 drop-shadow" />
    </CompactRadialBadge>
  );
}

export function GameHUD({
  distance,
  runCoins,
  walletCoins,
  powerUps,
  initialBoostWindow,
  initialBoostUsed,
  initialBoostActive,
  audioEnabled,
  onActivateInitialBoost,
  onPause,
  onToggleAudio,
}: GameHUDProps) {
  const extraActive = powerUps.extraRemaining > 0;
  const [keepExtraOverlayMounted, setKeepExtraOverlayMounted] = useState(extraActive);
  const wasExtraActiveRef = useRef(extraActive);

  useEffect(() => {
    if (extraActive) {
      wasExtraActiveRef.current = true;
      setKeepExtraOverlayMounted(true);
      return;
    }
    if (wasExtraActiveRef.current) {
      wasExtraActiveRef.current = false;
      const timer = window.setTimeout(() => {
        setKeepExtraOverlayMounted(false);
      }, 700);
      return () => window.clearTimeout(timer);
    }
  }, [extraActive]);

  const wallRecoveryRemaining = powerUps.wallRecoveryRemaining ?? 0;
  const wallRecoveryActive = wallRecoveryRemaining > 0;
  const wallRecoveryPct = Math.max(
    0,
    Math.min(
      100,
      (wallRecoveryRemaining /
        Math.max(0.5, powerUps.wallRecoveryDuration ?? WALL_RECOVERY_WINDOW_SECONDS)) *
        100,
    ),
  );

  const extraPct = Math.max(
    0,
    Math.min(100, (powerUps.extraRemaining / Math.max(1, powerUps.extraDuration)) * 100),
  );
  const boostWindowPct = Math.max(
    0,
    Math.min(100, (initialBoostWindow / Math.max(0.1, INITIAL_BOOST_WINDOW_SECONDS)) * 100),
  );
  const [boostVisualPct, setBoostVisualPct] = useState(100);

  useEffect(() => {
    if (!initialBoostActive) {
      setBoostVisualPct(100);
      return;
    }
    const startedAt = performance.now();
    const durationMs = INITIAL_BOOST_VISUAL_SECONDS * 1000;
    const id = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      setBoostVisualPct(Math.max(0, Math.min(100, ((durationMs - elapsed) / durationMs) * 100)));
    }, 80);
    return () => window.clearInterval(id);
  }, [initialBoostActive]);

  const showInitialBoostBtn = !initialBoostUsed && initialBoostWindow > 0;
  const canAffordInitialBoost = walletCoins >= INITIAL_BOOST_COST;

  return (
    <>
      {(extraActive || keepExtraOverlayMounted) && (
        <div
          aria-hidden="true"
          data-testid="extra-blur-overlay"
          className="fixed inset-0 z-[5] pointer-events-none extra-progressive-overlay animate-extra-dizzy"
        />
      )}

      <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
        {/* Top Perimeter Clusters */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 bg-slate-950/88 border border-slate-700 rounded-2xl px-3.5 py-2 shadow-lg">
            <div
              data-testid="hud-distance"
              className="font-mono-num text-xl sm:text-2xl font-bold text-white leading-tight"
            >
              {Math.floor(distance)} m
            </div>
            <span className="h-6 w-px bg-slate-700" aria-hidden="true" />
            <div className="flex items-center gap-1.5">
              <ChuchacoinSvg className="w-5 h-5 shrink-0" />
              <div className="flex items-baseline gap-1">
                <span
                  data-testid="hud-coins"
                  className="font-mono-num text-lg sm:text-xl font-bold text-amber-400 leading-tight"
                >
                  {formatCoinsDisplay(runCoins)}
                </span>
                {extraActive && (
                  <span className="text-[10px] font-black text-rose-400 font-mono-num">×0.5</span>
                )}
              </div>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleAudio();
              }}
              aria-label={audioEnabled ? 'Silenciar audio' : 'Activar audio'}
              className="w-11 h-11 flex items-center justify-center rounded-xl bg-slate-950/88 border border-slate-700 text-white hover:bg-slate-900 cursor-pointer"
            >
              {audioEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 text-slate-400" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pausar partida"
              className="w-11 h-11 flex items-center justify-center rounded-xl bg-slate-950/88 border border-slate-700 text-white hover:bg-slate-900 cursor-pointer"
            >
              <Pause className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Compact Icon-Only Stacked Power-Up & Debuff Badges (Left Edge, Zero Text/Seconds) */}
        <div className="flex flex-col items-start gap-2 mt-2.5 mb-auto">
          {initialBoostActive && (
            <CompactRadialBadge
              testId="hud-initial-boost-active"
              label="Impulso inicial"
              pct={boostVisualPct}
              borderClass="border-amber-400"
              fillClass="bg-amber-400/20"
              ringColor="#facc15"
            >
              <Rocket className="w-6 h-6 text-amber-300" />
            </CompactRadialBadge>
          )}

          {powerUps.slots.map((slot) => renderPowerUpBadge(slot))}

          {extraActive && (
            <CompactRadialBadge
              testId="hud-extra-debuff"
              label="Chevo sin enfoque"
              pct={extraPct}
              borderClass="border-rose-400"
              fillClass="bg-rose-500/25"
              ringColor="#fb7185"
              bgClass="bg-rose-950/92"
              badgeTag="×0.5"
            >
              <EyeOff className="w-6 h-6 text-rose-200" />
            </CompactRadialBadge>
          )}

          {wallRecoveryActive && (
            <CompactRadialBadge
              testId="hud-wall-recovery"
              label="Mareo por muro"
              pct={wallRecoveryPct}
              borderClass="border-amber-400"
              fillClass="bg-amber-500/25"
              ringColor="#fb923c"
              bgClass="bg-amber-950/92"
              badgeTag="2/2"
            >
              <AlertTriangle className="w-6 h-6 text-amber-300" />
            </CompactRadialBadge>
          )}
        </div>

        {/* Optional Initial Speed Boost Button (compact icon + cost + progress bar, zero filler) */}
        <div className="flex flex-col items-center pb-1">
          {showInitialBoostBtn && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="initial-boost-btn"
              disabled={!canAffordInitialBoost}
              aria-label="Activar impulso inicial por 200 Chuchacoins"
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                onActivateInitialBoost();
              }}
              className={`pointer-events-auto relative overflow-hidden min-h-12 px-4 py-2 rounded-2xl border-2 shadow-xl flex items-center gap-2 transition-transform ${
                canAffordInitialBoost
                  ? 'bg-amber-400 hover:bg-amber-300 active:scale-[0.97] border-slate-950 text-slate-950 cursor-pointer'
                  : 'bg-slate-950/90 border-slate-700 text-slate-400 opacity-80 cursor-not-allowed'
              }`}
            >
              <Rocket
                className={`w-5 h-5 shrink-0 ${canAffordInitialBoost ? 'text-slate-950' : 'text-slate-500'}`}
              />
              <span className="font-mono-num text-sm font-black">{INITIAL_BOOST_COST}</span>
              <ChuchacoinSvg className="w-4 h-4 shrink-0" />
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 bottom-0 h-1 ${
                  canAffordInitialBoost ? 'bg-slate-950/30' : 'bg-slate-600/40'
                }`}
                style={{ width: `${boostWindowPct}%` }}
              />
            </button>
          )}
        </div>
      </div>
    </>
  );
}
