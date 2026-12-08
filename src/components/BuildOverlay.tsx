import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  FastForward,
  Hammer,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { MAX_BUILDING_STAGE, getBuildingsForZone } from '../game/ConstructionConfig';
import {
  getScenarioConfig,
  getUpgradeStagePrice,
  getZoneProgress,
} from '../game/rules';
import type { BuildingSpec, SaveData, ScenarioId } from '../game/types';
import { ChuchacoinSvg } from './GameIcons';

interface BuildOverlayProps {
  save: SaveData;
  activeZoneId: ScenarioId;
  mapIndex: number;
  totalMaps: number;
  selectedBuildingId: string | null;
  isAnimatingBuild: boolean;
  zoneCompleteUnlockedZoneId: ScenarioId | null;
  onSelectBuilding: (buildingId: string | null) => void;
  onUpgradeBuilding: (zoneId: ScenarioId, buildingId: string) => void;
  onSkipAnimation: () => void;
  onToggleSkipPreference: () => void;
  onDismissZoneCompleteBanner: () => void;
  onBack: () => void;
}

export function BuildOverlay({
  save,
  activeZoneId,
  mapIndex,
  totalMaps,
  selectedBuildingId,
  isAnimatingBuild,
  zoneCompleteUnlockedZoneId,
  onSelectBuilding,
  onUpgradeBuilding,
  onSkipAnimation,
  onToggleSkipPreference,
  onDismissZoneCompleteBanner,
  onBack,
}: BuildOverlayProps) {
  const [confirmSpec, setConfirmSpec] = useState<{
    spec: BuildingSpec;
    nextStage: number;
    price: number;
  } | null>(null);
  const [insufficientMsg, setInsufficientMsg] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  useEffect(() => {
    setConfirmSpec(null);
    setInsufficientMsg(null);
    setIsConfirming(false);
  }, [activeZoneId]);

  useEffect(() => {
    setConfirmSpec((prev) => (prev && prev.spec.id !== selectedBuildingId ? null : prev));
    setInsufficientMsg(null);
    setIsConfirming(false);
  }, [selectedBuildingId]);

  const buildings = getBuildingsForZone(activeZoneId);
  const progress = getZoneProgress(activeZoneId, save.buildingStages);
  const zoneConfig = getScenarioConfig(activeZoneId);
  const selectedSpec = selectedBuildingId
    ? buildings.find((b) => b.id === selectedBuildingId) ?? null
    : null;

  const unlockedZoneConfig = zoneCompleteUnlockedZoneId
    ? getScenarioConfig(zoneCompleteUnlockedZoneId)
    : null;

  const handleRequestUpgrade = (spec: BuildingSpec) => {
    setInsufficientMsg(null);
    setConfirmSpec(null);

    const stage = Math.max(0, Math.min(MAX_BUILDING_STAGE, save.buildingStages[spec.id] ?? 0));
    if (stage >= MAX_BUILDING_STAGE) return;

    const nextStage = stage + 1;
    const price = getUpgradeStagePrice(spec.basePrice, nextStage);
    if (save.chuchacoins < price) {
      const missing = price - save.chuchacoins;
      setInsufficientMsg(
        `Faltan ${missing.toLocaleString('es-MX')} Chuchacoins para ${spec.name} (Etapa ${nextStage}/5).`,
      );
      return;
    }
    setIsConfirming(false);
    setConfirmSpec({ spec, nextStage, price });
  };

  const selectedStage = selectedSpec
    ? Math.max(0, Math.min(MAX_BUILDING_STAGE, save.buildingStages[selectedSpec.id] ?? 0))
    : 0;
  const selectedMax = selectedStage >= MAX_BUILDING_STAGE;
  const selectedNextStage = selectedStage + 1;
  const selectedPrice =
    selectedSpec && !selectedMax ? getUpgradeStagePrice(selectedSpec.basePrice, selectedNextStage) : 0;
  const selectedCanAfford = save.chuchacoins >= selectedPrice;
  const selectedStageDesc = selectedSpec
    ? selectedMax
      ? selectedSpec.stageDescriptions[4]
      : selectedSpec.stageDescriptions[selectedStage]
    : '';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2 sm:p-4">
      {/* 1. COMPACT TOP BAR — linked strictly to the currently active map */}
      <div className="flex items-center justify-between gap-1.5 sm:gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={onBack}
          className="min-h-9 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver</span>
        </button>

        <div
          data-testid="zone-progress-badge"
          className="flex-1 max-w-md bg-slate-950/90 border border-slate-700 rounded-xl px-2.5 sm:px-3.5 py-1.5 shadow-lg min-w-0"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-extrabold">
            <span className="text-white leading-tight truncate">
              {mapIndex + 1}/{totalMaps} · {zoneConfig.shortTitle}
            </span>
            <span className="font-mono-num text-amber-400 shrink-0">
              {progress.completedStages}/{progress.totalStages} ({progress.percentage}%)
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-[width] duration-300"
              style={{ width: `${progress.percentage}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSkipPreference}
            title="Activar o desactivar animación rápida de construcción"
            className={`min-h-9 px-2 sm:px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
              save.skipBuildAnimations
                ? 'bg-sky-500 border-sky-400 text-slate-950'
                : 'bg-slate-950/90 border-slate-700 text-slate-200 hover:bg-slate-900'
            }`}
          >
            <FastForward className="w-3.5 h-3.5" />
            <span className="hidden md:inline">
              {save.skipBuildAnimations ? 'Anim. rápida' : 'Omitir anim.'}
            </span>
          </button>

          <div className="flex items-center gap-1.5 bg-slate-950/90 border border-slate-700 rounded-xl px-2.5 sm:px-3 py-1.5">
            <ChuchacoinSvg className="w-4 h-4 shrink-0" />
            <span
              data-testid="build-coins"
              className="font-mono-num text-xs sm:text-sm font-extrabold text-amber-400"
            >
              {save.chuchacoins.toLocaleString('es-MX')}
            </span>
          </div>
        </div>
      </div>

      {/* 2. CENTER ZONE: Completely unobstructed 3D viewport */}
      <div className="my-auto flex flex-col items-center gap-2 pointer-events-none">
        {isAnimatingBuild && (
          <button
            type="button"
            onClick={onSkipAnimation}
            className="pointer-events-auto px-4 py-2 rounded-xl bg-slate-950/95 hover:bg-slate-900 border border-amber-400 text-amber-300 text-xs font-extrabold flex items-center gap-1.5 shadow-xl cursor-pointer"
          >
            <FastForward className="w-4 h-4" />
            <span>Omitir animación</span>
          </button>
        )}

        {zoneCompleteUnlockedZoneId !== null && (
          <div
            role="status"
            data-testid="zone-complete-banner"
            className="pointer-events-auto max-w-md w-full rounded-2xl bg-slate-950/96 border-2 border-emerald-400 p-4 shadow-2xl text-center space-y-2.5"
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-extrabold">
              <Trophy className="w-4 h-4" />
              <span>¡ZONA COMPLETADA! 15/15</span>
            </div>
            <h3 className="font-display text-lg font-extrabold text-white">
              ¡NUEVA ÁREA DESBLOQUEADA!
            </h3>
            {unlockedZoneConfig ? (
              <p className="text-xs text-slate-300">
                Ya puedes explorar y construir en{' '}
                <strong className="text-amber-300">{unlockedZoneConfig.name}</strong> desde el menú
                principal.
              </p>
            ) : (
              <p className="text-xs text-slate-300">
                ¡Completaste todas las zonas del Campus UANE!
              </p>
            )}
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onDismissZoneCompleteBanner();
                  onBack();
                }}
                className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Volver al menú
              </button>
              <button
                type="button"
                onClick={onDismissZoneCompleteBanner}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                Seguir aquí
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3. CONTEXTUAL SELECTION UI: Free 3D view by default; compact contextual card when a building is tapped */}
      {selectedSpec ? (
        <div
          data-testid="building-context-panel"
          className="pointer-events-auto w-full max-w-md mx-auto md:mx-0 md:ml-auto md:w-80 rounded-2xl bg-slate-950/94 border border-amber-400/70 p-3 sm:p-3.5 shadow-2xl space-y-2.5 animate-fade-up"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-sm sm:text-base font-extrabold text-white leading-tight truncate">
                  {selectedSpec.name}
                </h3>
                <span className="shrink-0 font-mono-num text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-sky-300">
                  Etapa {selectedStage}/5
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((step) => (
                  <span
                    key={step}
                    className={`h-1.5 flex-1 rounded-sm ${
                      selectedStage >= step ? 'bg-emerald-400' : 'bg-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              data-testid="close-building-panel-btn"
              onClick={() => onSelectBuilding(null)}
              aria-label="Cerrar panel de construcción"
              className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-300 leading-snug">
            {selectedMax ? `Terminado: ${selectedStageDesc}` : `Siguiente: ${selectedStageDesc}`}
          </p>

          {insufficientMsg && (
            <div
              role="alert"
              data-testid="insufficient-coins-msg"
              className="px-2.5 py-1.5 rounded-xl bg-rose-950/90 border border-rose-500/70 text-[11px] font-bold text-rose-200"
            >
              {insufficientMsg}
            </div>
          )}

          {selectedMax ? (
            <div
              data-testid={`upgrade-card-btn-${selectedSpec.id}`}
              className="w-full min-h-10 px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-xs font-extrabold flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Obra completada 5/5</span>
            </div>
          ) : (
            <button
              type="button"
              data-testid={`upgrade-card-btn-${selectedSpec.id}`}
              onClick={() => handleRequestUpgrade(selectedSpec)}
              className={`w-full min-h-10 px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-between gap-2 cursor-pointer ${
                selectedCanAfford
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-400/45'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Hammer className="w-4 h-4 shrink-0" />
                <span>Mejorar ({selectedNextStage}/5)</span>
              </span>
              <span className="inline-flex items-center gap-1 font-mono-num bg-slate-950/15 px-2 py-0.5 rounded-lg">
                <ChuchacoinSvg className="w-3.5 h-3.5 shrink-0" />
                {selectedPrice.toLocaleString('es-MX')}
              </span>
            </button>
          )}
        </div>
      ) : (
        <div
          data-testid="build-freeview-bar"
          className="pointer-events-none flex flex-col items-center gap-1.5 pb-1"
        >
          <div className="pointer-events-auto flex items-center justify-center gap-1.5 flex-wrap">
            {buildings.map((b) => {
              const st = Math.max(0, Math.min(MAX_BUILDING_STAGE, save.buildingStages[b.id] ?? 0));
              return (
                <button
                  key={b.id}
                  type="button"
                  data-testid={`building-chip-${b.id}`}
                  onClick={() => onSelectBuilding(b.id)}
                  className="px-2.5 py-1 rounded-lg bg-slate-950/90 hover:bg-slate-900 border border-slate-700 text-[11px] font-bold text-slate-200 flex items-center gap-1.5 shadow cursor-pointer"
                >
                  <span className="truncate max-w-[120px]">{b.name}</span>
                  <span className="font-mono-num text-[10px] text-amber-300">{st}/5</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmSpec && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar construcción"
          className="fixed inset-0 z-40 pointer-events-auto flex items-center justify-center p-4 bg-slate-950/85"
        >
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-5 shadow-2xl space-y-4 text-center">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h3 className="font-display text-lg font-extrabold text-white">
                Construir {confirmSpec.spec.name}
              </h3>
              <p className="text-xs text-sky-300 font-semibold mt-0.5">
                Etapa {confirmSpec.nextStage}/5:{' '}
                {confirmSpec.spec.stageDescriptions[confirmSpec.nextStage - 1]}
              </p>
              <p className="text-xs text-slate-300 mt-2">
                Costo:{' '}
                <strong className="text-amber-400 font-mono-num">
                  {confirmSpec.price.toLocaleString('es-MX')} Chuchacoins
                </strong>
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isConfirming}
                onClick={() => setConfirmSpec(null)}
                className="min-h-11 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isConfirming}
                data-testid="confirm-build-btn"
                onClick={() => {
                  if (isConfirming) return;
                  setIsConfirming(true);
                  const target = confirmSpec;
                  setConfirmSpec(null);
                  onUpgradeBuilding(activeZoneId, target.spec.id);
                }}
                className="min-h-11 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                ¡Construir!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
