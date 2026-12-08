import { Check, Hammer, Lock, MapPin, Sparkles, X } from 'lucide-react';
import { SCENARIOS_CATALOG, getZoneProgress } from '../game/rules';
import type { SaveData, ScenarioId } from '../game/types';

interface ScenariosModalProps {
  save: SaveData;
  onSelectScenario: (id: ScenarioId) => void;
  onOpenConstruir: (zoneId: ScenarioId) => void;
  onClose: () => void;
}

export function ScenariosModal({
  save,
  onSelectScenario,
  onOpenConstruir,
  onClose,
}: ScenariosModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mapa de escenarios UANE"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/85"
    >
      <div className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-xl font-extrabold text-white">
              ESCENARIOS DEL CAMPUS UANE
            </h2>
            <p className="text-xs text-slate-400">
              Completa las <strong className="text-emerald-400">15 etapas de construcción</strong> de
              cada zona para desbloquear la siguiente
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar escenarios"
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3 overflow-y-auto">
          {SCENARIOS_CATALOG.map((sc, idx) => {
            const isUnlocked = save.unlockedScenarios.includes(sc.id);
            const isSelected = save.selectedScenario === sc.id;
            const zp = getZoneProgress(sc.id, save.buildingStages);
            const prevScenario = idx > 0 ? SCENARIOS_CATALOG[idx - 1] : null;
            const prevProgress = prevScenario
              ? getZoneProgress(prevScenario.id, save.buildingStages)
              : null;

            return (
              <div
                key={sc.id}
                className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${
                  isSelected
                    ? 'bg-slate-800/95 border-amber-400'
                    : isUnlocked
                      ? 'bg-slate-950/80 border-slate-700'
                      : 'bg-slate-950/50 border-slate-800/80 opacity-85'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white font-display font-extrabold text-sm border border-white/20"
                    style={{ backgroundColor: sc.badgeColor }}
                  >
                    {idx + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-sm sm:text-base font-bold text-white leading-tight">
                        {sc.name}
                      </h3>
                      <span className="text-[10px] font-mono-num font-bold px-2 py-0.5 rounded bg-slate-800 text-emerald-300">
                        {zp.completedStages}/15 obras
                      </span>
                    </div>
                    <p className="text-xs text-amber-300/90 font-medium flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span>{sc.subtitle}</span>
                    </p>
                    <p className="mt-1 text-[11px] sm:text-xs text-slate-400 leading-snug">
                      {sc.description}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 flex flex-col items-end gap-1.5">
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold">
                      <Check className="w-4 h-4" />
                      Activo
                    </span>
                  ) : isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => onSelectScenario(sc.id)}
                      className="min-h-9 px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      Elegir
                    </button>
                  ) : (
                    <div className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-400 text-[11px] font-bold flex items-center gap-1.5 text-right">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {prevProgress
                          ? `${prevProgress.completedStages}/15 en Zona ${idx}`
                          : 'Bloqueado'}
                      </span>
                    </div>
                  )}

                  {isUnlocked && !zp.isComplete ? (
                    <button
                      type="button"
                      onClick={() => onOpenConstruir(sc.id)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Hammer className="w-3 h-3" />
                      <span>Construir</span>
                    </button>
                  ) : isUnlocked && zp.isComplete ? (
                    <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-emerald-300 text-[11px] font-bold flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      <span>15/15 Completo</span>
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}

          {/* Locked 4th Card: PRÓXIMAMENTE — EN DESARROLLO */}
          <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/60 flex items-start justify-between gap-3 opacity-80">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-slate-800 text-slate-400 font-display font-extrabold text-sm border border-slate-700">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-200 leading-tight">
                  4. PRÓXIMAMENTE — EN DESARROLLO
                </h3>
                <p className="mt-1 text-[11px] sm:text-xs text-slate-400 leading-snug">
                  Nueva zona en desarrollo. Llegará en una próxima actualización.
                </p>
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-400 text-[11px] font-bold flex items-center gap-1.5 shrink-0">
              <Lock className="w-3.5 h-3.5" />
              <span>Próximamente</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
