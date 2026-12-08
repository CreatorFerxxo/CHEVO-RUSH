import {
  ArrowLeft,
  Cog,
  Download,
  Footprints,
  Gauge,
  Music,
  UserCircle2,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import type { QualityMode, SaveData } from '../game/types';
import { ChargySvg, ChuchacoinSvg } from './GameIcons';

interface SettingsModalProps {
  initialTab: 'settings' | 'uane';
  save: SaveData;
  accountUsername: string | null;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onToggleLateralGallop: () => void;
  onVolumeChange: (volume: number) => void;
  onQualityModeChange: (mode: QualityMode) => void;
  onOpenAccount: () => void;
  onClose: () => void;
}

export function SettingsModal({
  initialTab,
  save,
  accountUsername,
  onToggleMusic,
  onToggleSfx,
  onToggleLateralGallop,
  onVolumeChange,
  onQualityModeChange,
  onOpenAccount,
  onClose,
}: SettingsModalProps) {
  if (initialTab === 'uane') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="CHARGY"
        className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/90"
      >
        <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
            <h2 className="font-display text-xl font-extrabold text-white">CHARGY · PONTE LAS PILAS</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-5">
            <div
              data-testid="chargy-brand-card"
              className="p-4 rounded-xl bg-slate-950 border border-sky-500/50 space-y-1.5"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-400/50 flex items-center justify-center shrink-0">
                  <ChargySvg className="w-7 h-7" />
                </div>
                <div>
                  <div className="font-display text-sm font-black tracking-wide text-sky-400">
                    CHARGY · PONTE LAS PILAS
                  </div>
                  <div className="text-xs text-slate-300">“¡Ponte las pilas con CHARGY!”</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Configuración del juego"
      data-testid="settings-screen"
      className="fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5 bg-slate-950/95 overflow-hidden"
    >
      {/* Subtle Mechanical Gears Backdrop — No Chevo rendered */}
      <div
        aria-hidden="true"
        data-testid="settings-gears-backdrop"
        className="pointer-events-none absolute inset-0 overflow-hidden opacity-25"
      >
        <Cog
          strokeWidth={1.3}
          className="absolute -top-16 -right-14 w-72 h-72 sm:w-96 sm:h-96 text-slate-500 animate-[spin_28s_linear_infinite]"
        />
        <Cog
          strokeWidth={1.3}
          className="absolute top-36 right-28 sm:right-44 w-44 h-44 text-amber-500/55 animate-[spin_20s_linear_infinite_reverse]"
        />
        <Cog
          strokeWidth={1.3}
          className="absolute -bottom-20 -left-16 w-80 h-80 text-slate-600 animate-[spin_34s_linear_infinite]"
        />
        <Cog
          strokeWidth={1.3}
          className="absolute bottom-28 left-24 sm:left-36 w-36 h-36 text-sky-500/45 animate-[spin_16s_linear_infinite_reverse]"
        />
      </div>

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="close-settings-btn"
          onClick={onClose}
          aria-label="Volver al menú principal"
          className="min-h-10 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-xl cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-sky-300" />
          <span>Volver</span>
        </button>

        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-900/95 border border-slate-700 shadow-lg">
          <Cog className="w-4 h-4 text-amber-400 animate-[spin_14s_linear_infinite]" />
          <span className="font-display text-xs sm:text-sm font-extrabold tracking-wide text-white">
            CONFIGURACIÓN
          </span>
        </div>
      </div>

      {/* Centered Workshop Card */}
      <div className="relative z-10 my-auto w-full max-w-lg mx-auto max-h-[calc(100vh-5.5rem)] flex flex-col rounded-2xl bg-slate-900/95 border border-slate-700 shadow-2xl overflow-hidden">
        <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto">
          <div className="space-y-2.5">
            {/* Account Shortcut */}
            <button
              type="button"
              data-testid="settings-open-account-btn"
              onClick={onOpenAccount}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <UserCircle2 className="w-5 h-5 text-sky-400" />
                <div className="text-left">
                  <div className="text-sm font-semibold text-white">Cuenta y respaldo</div>
                  <div className="text-xs text-slate-400">
                    {accountUsername ?? 'Sin sesión iniciada'}
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-300 text-xs font-extrabold">
                Abrir
              </span>
            </button>

            {/* Quality Mode Toggle */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center gap-3">
                <Gauge className="w-5 h-5 text-emerald-400" />
                <div className="text-sm font-semibold text-white">Calidad gráfica</div>
              </div>
              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
                <button
                  type="button"
                  data-testid="quality-high-btn"
                  onClick={() => onQualityModeChange('high')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                    save.qualityMode === 'high'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Alta
                </button>
                <button
                  type="button"
                  data-testid="quality-balanced-btn"
                  onClick={() => onQualityModeChange('balanced')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                    save.qualityMode === 'balanced'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Fluida
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center gap-3">
                <Music className={`w-5 h-5 ${save.musicEnabled ? 'text-sky-400' : 'text-slate-500'}`} />
                <div className="text-sm font-semibold text-white">Música</div>
              </div>
              <button
                type="button"
                onClick={onToggleMusic}
                className={`min-h-10 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                  save.musicEnabled
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {save.musicEnabled ? 'Activada' : 'Apagada'}
              </button>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center gap-3">
                {save.sfxEnabled ? (
                  <Volume2 className="w-5 h-5 text-amber-400" />
                ) : (
                  <VolumeX className="w-5 h-5 text-slate-500" />
                )}
                <div className="text-sm font-semibold text-white">Sonidos</div>
              </div>
              <button
                type="button"
                onClick={onToggleSfx}
                className={`min-h-10 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                  save.sfxEnabled
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {save.sfxEnabled ? 'Activados' : 'Apagados'}
              </button>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center gap-3">
                <Footprints
                  className={`w-5 h-5 ${
                    save.lateralGallopEnabled !== false ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                />
                <div className="text-left">
                  <div className="text-sm font-semibold text-white">Galope lateral</div>
                  <div className="text-[11px] text-slate-400">
                    Animación lateral de Chevo en carriles laterales
                  </div>
                </div>
              </div>
              <button
                type="button"
                data-testid="toggle-lateral-gallop-btn"
                onClick={onToggleLateralGallop}
                className={`min-h-10 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                  save.lateralGallopEnabled !== false
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {save.lateralGallopEnabled !== false ? 'Activado' : 'Desactivado'}
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="master-volume-slider" className="font-semibold text-white">
                  Volumen
                </label>
                <span className="font-mono-num font-bold text-sky-300">
                  {Math.round(save.masterVolume * 100)}%
                </span>
              </div>
              <input
                id="master-volume-slider"
                type="range"
                min={0}
                max={100}
                value={Math.round(save.masterVolume * 100)}
                onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
          </div>

          {/* Player Progress Summary */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400">Récord personal</div>
              <div className="font-mono-num text-lg font-bold text-white">{save.bestDistance} m</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400">Chuchacoins</div>
              <div className="flex items-center gap-1.5 font-mono-num text-lg font-bold text-amber-400">
                <ChuchacoinSvg className="w-4 h-4" />
                <span>{save.chuchacoins.toLocaleString('es-MX')}</span>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400">Mejor calificación</div>
              <div className="font-mono-num text-lg font-bold text-emerald-400">
                {save.bestScore0To100}/100
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400">CHARGY recogidos</div>
              <div className="flex items-center gap-1 font-mono-num text-lg font-bold text-sky-400">
                <Zap className="w-4 h-4" />
                <span>{save.powerBanksCollected}</span>
              </div>
            </div>
          </div>

          <div
            data-testid="chargy-brand-card"
            className="p-3 rounded-xl bg-slate-950 border border-sky-500/40 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-400/50 flex items-center justify-center shrink-0">
                <ChargySvg className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display text-xs font-black tracking-wide text-sky-400">
                  CHARGY · PONTE LAS PILAS
                </div>
                <div className="text-[11px] text-slate-400">Patrocinador oficial UANE</div>
              </div>
            </div>
            <a
              href="/android-project-manifest.json"
              download="chevo-rush-android-manifest.json"
              className="min-h-9 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-sky-300 flex items-center gap-1.5 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Android</span>
            </a>
          </div>
        </div>
      </div>

      <div className="h-1 shrink-0" aria-hidden="true" />
    </div>
  );
}
