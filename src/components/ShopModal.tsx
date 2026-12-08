import { ArrowLeft, Award, Check, Gift, Shirt, Zap } from 'lucide-react';
import { CHUCHACOIN_CHALLENGES } from '../game/rules';
import type { SaveData } from '../game/types';
import { ChuchacoinSvg } from './GameIcons';

interface ShopModalProps {
  save: SaveData;
  onClose: () => void;
  onClaimChallenge: (challengeId: string, reward: number) => void;
  onOpenVestidor: () => void;
}

export function ShopModal({
  save,
  onClose,
  onClaimChallenge,
  onOpenVestidor,
}: ShopModalProps) {
  return (
    <div
      role="region"
      aria-label="Chevoboleta y Retos de Chuchacoins"
      data-testid="shop-modal"
      className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5"
    >
      {/* Top Bar — keeps 3D Chevo over golden treasury visible left/top */}
      <div className="pointer-events-auto flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="close-shop-btn"
          onClick={onClose}
          aria-label="Volver al menú principal"
          className="min-h-10 px-3.5 py-2 rounded-xl bg-slate-950/92 hover:bg-slate-900 border border-amber-400/50 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-xl cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-amber-300" />
          <span>Volver</span>
        </button>

        <div className="flex items-center gap-1.5 bg-slate-950/92 border border-amber-400/50 rounded-xl px-3 py-2 shadow-xl">
          <ChuchacoinSvg className="w-4 h-4 shrink-0" />
          <span
            data-testid="shop-coins-balance"
            className="font-mono-num text-sm font-extrabold text-amber-400"
          >
            {save.chuchacoins.toLocaleString('es-MX')}
          </span>
        </div>
      </div>

      {/* Golden Treasury Panel — Desktop right, Mobile bottom */}
      <div className="pointer-events-auto mt-auto lg:my-auto lg:ml-auto w-full lg:w-[56%] lg:max-w-xl max-h-[58dvh] lg:max-h-[calc(100vh-5.5rem)] flex flex-col rounded-2xl bg-slate-950/92 border border-amber-400/45 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-800/90 bg-slate-900/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/50 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 text-amber-400" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-white truncate">
                CHEVOBOLETA
              </h2>
              <p className="text-[11px] text-amber-200/80 truncate">
                Retos de Chuchacoins, recompensas y acceso al Vestidor
              </p>
            </div>
          </div>
        </div>

        <div className="p-3.5 sm:p-4 space-y-4 overflow-y-auto">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
              <Award className="w-4 h-4" />
              <span>Retos de Chuchacoins</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CHUCHACOIN_CHALLENGES.map((ch) => {
                const claimed = save.claimedMilestones.includes(ch.id);
                const ready = !claimed && ch.check(save);
                return (
                  <div
                    key={ch.id}
                    data-testid={`challenge-card-${ch.id}`}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                      ready
                        ? 'bg-amber-950/40 border-amber-400/70'
                        : 'bg-slate-900/85 border-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white leading-tight">{ch.title}</div>
                      <div className="text-[11px] text-slate-400 font-mono-num mt-0.5">
                        {ch.progressLabel(save)}
                      </div>
                    </div>
                    {claimed ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        Cobrado
                      </span>
                    ) : ready ? (
                      <button
                        type="button"
                        data-testid={`claim-challenge-${ch.id}`}
                        onClick={() => onClaimChallenge(ch.id, ch.reward)}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold shrink-0 cursor-pointer"
                      >
                        +{ch.reward}
                      </button>
                    ) : (
                      <span className="text-[11px] font-mono-num font-bold text-amber-400/75 shrink-0">
                        +{ch.reward}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/85 border border-slate-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-white">Vestidor de Chevo</div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Desbloquea trajes y personajes con tus Chuchacoins.
              </p>
            </div>
            <button
              type="button"
              data-testid="shop-open-vestidor-btn"
              onClick={onOpenVestidor}
              className="min-h-9 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Shirt className="w-3.5 h-3.5" />
              <span>Vestidor</span>
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/85 border border-sky-500/45 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/50 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 text-sky-400" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-sky-400">
                CHARGY · PONTE LAS PILAS — PATROCINADOR OFICIAL
              </div>
              <p className="mt-0.5 text-[11px] text-slate-300 leading-relaxed">
                Recoge estaciones CHARGY en el campus para activar un escudo eléctrico azul por 10
                segundos que absorbe 1 choque.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
