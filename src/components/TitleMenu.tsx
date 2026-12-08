import { Check, ChevronLeft, ChevronRight, Cloud, CloudOff, Lock, LogOut } from 'lucide-react';
import { getContextualMapArrows, shouldShowVestidorBadge } from '../game/rules';
import type { AccountProfile, MapAvailabilityStatus, SaveData, SyncStatus } from '../game/types';
import {
  BricksStackSvg,
  ClipboardChecksSvg,
  GearIconSvg,
  PlayTriangleSvg,
  StampStarSvg,
  TrophyGoldSvg,
} from './GameIcons';

interface TitleMenuProps {
  save: SaveData;
  viewedMapStatus: MapAvailabilityStatus;
  mapIndex: number;
  totalMaps: number;
  accountProfile: AccountProfile | null;
  syncStatus: SyncStatus;
  showGuestExitButton: boolean;
  onPrevMap: () => void;
  onNextMap: () => void;
  onPlay: () => void;
  onOpenVestidor: () => void;
  onOpenConstruir: () => void;
  onOpenCollection: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  onOpenRecords: () => void;
  onOpenAccount: () => void;
  onOpenGuestExit: () => void;
}

export function TitleMenu({
  save,
  viewedMapStatus,
  mapIndex,
  totalMaps,
  accountProfile,
  syncStatus,
  showGuestExitButton,
  onPrevMap,
  onNextMap,
  onPlay,
  onOpenVestidor,
  onOpenConstruir,
  onOpenCollection,
  onOpenShop,
  onOpenSettings,
  onOpenRecords,
  onOpenAccount,
  onOpenGuestExit,
}: TitleMenuProps) {
  const showVestidorBadge = shouldShowVestidorBadge(save);
  const isLocked = !viewedMapStatus.isUnlocked;
  const isBuildBlocked = !viewedMapStatus.canBuild;
  const { showPrev, showNext } = getContextualMapArrows(mapIndex, totalMaps);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Contextual red '!' badge near Chevo's upper-right head — shown only until user opens Vestidor */}
      {showVestidorBadge && (
        <button
          type="button"
          data-testid="chevo-vestidor-badge"
          onClick={onOpenVestidor}
          aria-label="Abrir vestidor"
          style={{
            left: 'var(--chevo-badge-x, 34%)',
            top: 'var(--chevo-badge-y, 30%)',
          }}
          className="pointer-events-auto fixed z-20 -translate-x-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-b from-red-500 to-rose-600 hover:from-red-400 hover:to-rose-500 border-2 border-white text-white font-display text-lg font-black shadow-[0_6px_14px_rgba(15,23,42,0.55)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
        >
          !
        </button>
      )}

      {/* Top Bar: Left Best Distance Pill + Account + Right Collection/Settings */}
      <div className="flex items-start justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            data-testid="open-records-btn"
            onClick={onOpenRecords}
            aria-label="Abrir clasificación y récord"
            className="h-12 sm:h-14 pl-2.5 pr-4 sm:pr-5 rounded-full bg-gradient-to-b from-sky-400 via-blue-600 to-blue-800 hover:brightness-110 active:scale-95 border-2 border-sky-200/80 shadow-[0_6px_0_#1e3a8a,0_10px_18px_rgba(15,23,42,0.55)] flex items-center gap-2 transition-transform cursor-pointer"
          >
            <TrophyGoldSvg className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 drop-shadow" />
            <span
              data-testid="title-record"
              className="font-display text-base sm:text-xl font-black text-white tracking-tight drop-shadow-[0_2px_2px_rgba(15,23,42,0.75)]"
            >
              {save.bestDistance.toLocaleString('es-MX')} m
            </span>
          </button>

          <button
            type="button"
            data-testid="title-account-chip"
            onClick={onOpenAccount}
            aria-label={accountProfile ? `Cuenta ${accountProfile.username}` : 'Iniciar sesión o crear cuenta'}
            className={`hidden sm:flex h-11 px-3 rounded-full border text-xs font-extrabold items-center gap-1.5 shadow-lg transition-transform active:scale-95 cursor-pointer ${
              accountProfile
                ? 'bg-slate-900/90 border-emerald-400/70 text-emerald-200 hover:bg-slate-800'
                : 'bg-slate-900/85 border-slate-600/80 text-slate-200 hover:bg-slate-800'
            }`}
          >
            {syncStatus === 'offline_queued' ? (
              <CloudOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            ) : (
              <Cloud className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            )}
            <span className="truncate max-w-[110px]">
              {accountProfile ? accountProfile.username : 'Invitado'}
            </span>
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 shrink-0">
          {showGuestExitButton && (
            <button
              type="button"
              data-testid="guest-exit-btn"
              onClick={onOpenGuestExit}
              aria-label="Salir sin guardar cuenta"
              title="Salir de sesión local"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-slate-900/90 hover:bg-slate-800 active:scale-95 border-2 border-amber-300/75 text-amber-300 shadow-[0_5px_0_#0f172a,0_8px_16px_rgba(15,23,42,0.5)] flex items-center justify-center transition-transform cursor-pointer"
            >
              <LogOut className="w-6 h-6" />
            </button>
          )}

          <button
            type="button"
            data-testid="open-collection-btn"
            onClick={onOpenCollection}
            aria-label="Abrir colección de Chevostickers"
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-b from-sky-400 via-blue-600 to-blue-800 hover:brightness-110 active:scale-95 border-2 border-sky-200/80 shadow-[0_5px_0_#1e3a8a,0_8px_16px_rgba(15,23,42,0.5)] flex items-center justify-center transition-transform cursor-pointer"
          >
            <StampStarSvg className="w-8 h-8 sm:w-9 sm:h-9 drop-shadow" />
          </button>

          <button
            type="button"
            data-testid="open-settings-btn"
            onClick={onOpenSettings}
            aria-label="Abrir configuración"
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-b from-sky-400 via-blue-600 to-blue-800 hover:brightness-110 active:scale-95 border-2 border-sky-200/80 shadow-[0_5px_0_#1e3a8a,0_8px_16px_rgba(15,23,42,0.5)] flex items-center justify-center transition-transform cursor-pointer"
          >
            <GearIconSvg className="w-7 h-7 sm:w-8 sm:h-8 drop-shadow" />
          </button>
        </div>
      </div>

      {/* Contextual Side Navigation Arrows (< / >) + Compact Locked Map Synopsis */}
      <div className="relative flex-1 flex items-center justify-between">
        {showPrev ? (
          <button
            type="button"
            data-testid="map-prev-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onPrevMap();
            }}
            aria-label="Mapa anterior"
            className="pointer-events-auto w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-slate-950/70 hover:bg-slate-900 active:scale-90 border-2 border-white/60 text-white shadow-[0_6px_16px_rgba(2,6,23,0.55)] flex items-center justify-center transition-transform cursor-pointer"
          >
            <ChevronLeft className="w-7 h-7 sm:w-8 sm:h-8" />
          </button>
        ) : (
          <div className="w-11 sm:w-13 shrink-0" aria-hidden="true" />
        )}

        {isLocked && (
          <div
            data-testid="locked-map-synopsis"
            className="pointer-events-auto max-w-xs sm:max-w-sm mx-auto md:ml-auto md:mr-14 rounded-2xl bg-slate-950/90 border border-slate-600/85 px-4 py-3 text-center shadow-2xl space-y-1.5"
          >
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-600 text-[11px] font-black uppercase tracking-wider text-slate-200">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Mapa bloqueado · {viewedMapStatus.title}</span>
            </div>
            <p className="text-xs sm:text-sm font-medium text-slate-200 leading-snug">
              {viewedMapStatus.description}
            </p>
            {viewedMapStatus.unlockRequirementText && (
              <p className="text-[11px] font-extrabold text-amber-300">
                {viewedMapStatus.unlockRequirementText}
              </p>
            )}
          </div>
        )}

        {showNext ? (
          <button
            type="button"
            data-testid="map-next-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onNextMap();
            }}
            aria-label="Mapa siguiente"
            className="pointer-events-auto w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-slate-950/70 hover:bg-slate-900 active:scale-90 border-2 border-white/60 text-white shadow-[0_6px_16px_rgba(2,6,23,0.55)] flex items-center justify-center transition-transform cursor-pointer"
          >
            <ChevronRight className="w-7 h-7 sm:w-8 sm:h-8" />
          </button>
        ) : (
          <div className="w-11 sm:w-13 shrink-0" aria-hidden="true" />
        )}
      </div>

      {/* Bottom Action Bar */}
      <div className="pb-1 sm:pb-2 flex items-end justify-between gap-3">
          <div className="pointer-events-auto flex items-center gap-2.5 sm:gap-3.5">
            <button
              type="button"
              data-testid="open-chevoboletas-btn"
              onClick={onOpenShop}
              aria-label="Abrir caja de chevoboletas"
              className="w-16 h-14 sm:w-20 sm:h-16 rounded-2xl bg-gradient-to-b from-sky-300 via-blue-500 to-blue-700 hover:brightness-110 active:scale-95 border-2 border-sky-200/90 shadow-[0_6px_0_#1e3a8a,0_10px_18px_rgba(15,23,42,0.55)] flex items-center justify-center transition-transform cursor-pointer"
            >
              <ClipboardChecksSvg className="w-9 h-9 sm:w-11 sm:h-11 drop-shadow" />
            </button>

            <button
              type="button"
              data-testid="open-construir-btn"
              disabled={isBuildBlocked}
              aria-disabled={isBuildBlocked}
              data-build-available={viewedMapStatus.canBuild ? 'true' : 'false'}
              onClick={(e) => {
                e.currentTarget.blur();
                if (viewedMapStatus.canBuild) {
                  onOpenConstruir();
                }
              }}
              aria-label={
                viewedMapStatus.isComplete
                  ? 'Construcción completada al 15/15'
                  : isLocked
                    ? 'Construcción bloqueada en este mapa'
                    : 'Abrir construcción'
              }
              title={
                viewedMapStatus.isComplete
                  ? 'Todas las obras de este mapa están al 15/15'
                  : isLocked
                    ? 'Desbloquea este mapa para construir'
                    : 'Construir en este mapa'
              }
              className={`relative w-16 h-14 sm:w-20 sm:h-16 rounded-2xl border-2 flex items-center justify-center transition-transform ${
                isBuildBlocked
                  ? 'bg-slate-800/85 border-slate-600/80 text-slate-400 opacity-70 cursor-not-allowed shadow-[0_4px_0_#1e293b]'
                  : 'bg-gradient-to-b from-sky-300 via-blue-500 to-blue-700 hover:brightness-110 active:scale-95 border-sky-200/90 shadow-[0_6px_0_#1e3a8a,0_10px_18px_rgba(15,23,42,0.55)] cursor-pointer'
              }`}
            >
              <BricksStackSvg
                className={`w-11 h-9 sm:w-12 sm:h-11 drop-shadow ${
                  isBuildBlocked ? 'grayscale opacity-50' : ''
                }`}
              />
              {isBuildBlocked && (
                <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-slate-900 border border-slate-500 flex items-center justify-center shadow">
                  {viewedMapStatus.isComplete ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                  )}
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            data-start="true"
            disabled={!viewedMapStatus.canPlay}
            aria-disabled={!viewedMapStatus.canPlay}
            data-play-locked={viewedMapStatus.canPlay ? 'false' : 'true'}
            onClick={(e) => {
              e.currentTarget.blur();
              if (viewedMapStatus.canPlay) {
                onPlay();
              }
            }}
            aria-label={viewedMapStatus.canPlay ? 'Jugar' : 'Mapa bloqueado para jugar'}
            className={`pointer-events-auto h-16 sm:h-20 px-9 sm:px-12 rounded-full border-[3px] flex items-center justify-center gap-2 transition-transform ${
              viewedMapStatus.canPlay
                ? 'bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 hover:brightness-105 active:scale-95 border-slate-950 shadow-[0_6px_0_#c2410c,0_12px_22px_rgba(15,23,42,0.6)] cursor-pointer'
                : 'bg-slate-700/90 border-slate-900 text-slate-300 shadow-[0_4px_0_#0f172a] opacity-75 cursor-not-allowed'
            }`}
          >
            {viewedMapStatus.canPlay ? (
              <PlayTriangleSvg className="w-9 h-9 sm:w-11 sm:h-11 translate-x-0.5 drop-shadow" />
            ) : (
              <Lock className="w-7 h-7 sm:w-8 sm:h-8 text-slate-300" />
            )}
          </button>
      </div>
    </div>
  );
}
