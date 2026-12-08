import { useState } from 'react';
import { ArrowLeft, Check, Info, Lock, RotateCcw, RotateCw } from 'lucide-react';
import { SkinManager } from '../game/SkinManager';
import type { CatalogItem, SaveData, SkinId } from '../game/types';
import { ChuchacoinSvg, SkinPortraitSvg } from './GameIcons';

interface VestidorOverlayProps {
  save: SaveData;
  previewSkinId: SkinId;
  onPreviewSkin: (skinId: SkinId) => void;
  onRotate: (deltaRad: number) => void;
  onBuyAndEquip: (skinId: SkinId) => void;
  onEquipUnlocked: (skinId: SkinId) => void;
  onBack: () => void;
}

export function VestidorOverlay({
  save,
  previewSkinId,
  onPreviewSkin,
  onRotate,
  onBuyAndEquip,
  onEquipUnlocked,
  onBack,
}: VestidorOverlayProps) {
  const [tab, setTab] = useState<'chevo' | 'characters'>('chevo');
  const [confirmItem, setConfirmItem] = useState<CatalogItem | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  const chevoSkins = SkinManager.getChevoSkins();
  const independentChars = SkinManager.getIndependentCharacters();
  const visibleItems = tab === 'chevo' ? chevoSkins : independentChars;
  const activePreview = SkinManager.getItem(previewSkinId);

  const isUnlocked = save.unlockedSkins.includes(activePreview.skinId);
  const currentEquippedId =
    save.selectedCharacter === 'chevo'
      ? save.selectedChevoSkin
      : save.selectedCharacter === 'cementito'
        ? 'cementito_default'
        : 'ratita_default';
  const isEquipped = currentEquippedId === activePreview.skinId;
  const canAfford = save.chuchacoins >= activePreview.price;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3 pointer-events-auto">
        <button
          type="button"
          onClick={onBack}
          className="min-h-11 px-3.5 py-2 rounded-xl bg-slate-950/92 hover:bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver</span>
        </button>

        <div className="text-center hidden sm:block bg-slate-950/88 border border-slate-700 rounded-xl px-4 py-1.5">
          <div className="font-display text-sm font-extrabold text-white tracking-wide">VESTIDOR 3D</div>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-950/92 border border-slate-700 rounded-xl px-3 py-2">
          <ChuchacoinSvg className="w-5 h-5 shrink-0" />
          <span className="font-mono-num text-sm sm:text-base font-extrabold text-amber-400">
            {save.chuchacoins.toLocaleString('es-MX')}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between my-auto px-1">
        <button
          type="button"
          onClick={() => onRotate(-0.7)}
          aria-label="Girar modelo a la izquierda"
          className="pointer-events-auto w-11 h-11 rounded-xl bg-slate-950/88 hover:bg-slate-900 border border-slate-700 text-white flex items-center justify-center cursor-pointer"
        >
          <RotateCcw className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => onRotate(0.7)}
          aria-label="Girar modelo a la derecha"
          className="pointer-events-auto w-11 h-11 rounded-xl bg-slate-950/88 hover:bg-slate-900 border border-slate-700 text-white flex items-center justify-center cursor-pointer"
        >
          <RotateCw className="w-5 h-5" />
        </button>
      </div>

      <div className="pointer-events-auto w-full max-w-xl mx-auto rounded-2xl bg-slate-950/94 border border-slate-700 p-3.5 sm:p-4 shadow-2xl space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setTab('chevo')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                tab === 'chevo' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Vestimentas de Chevo
            </button>
            <button
              type="button"
              onClick={() => setTab('characters')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                tab === 'characters' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Otros Personajes
            </button>
          </div>

          <div className="flex items-center gap-2">
            {isEquipped ? (
              <span className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold">
                <Check className="w-4 h-4" />
                Equipado
              </span>
            ) : isUnlocked ? (
              <button
                type="button"
                onClick={() => onEquipUnlocked(activePreview.skinId)}
                className="min-h-10 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Equipar
              </button>
            ) : (
              <button
                type="button"
                disabled={!canAfford}
                onClick={() => setConfirmItem(activePreview)}
                className={`min-h-10 px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${
                  canAfford
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                    : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <ChuchacoinSvg className="w-3.5 h-3.5" />
                <span className="font-mono-num">
                  {activePreview.price.toLocaleString('es-MX')} Chuchacoins
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="space-y-1 px-1">
          <div className="flex items-center justify-between gap-2">
            <div className="font-display text-sm sm:text-base font-extrabold text-white min-w-0 truncate">
              {activePreview.name}{' '}
              <span className="text-xs font-medium text-sky-300">· {activePreview.subtitle}</span>
            </div>
            <button
              type="button"
              data-testid="vestidor-toggle-info-btn"
              onClick={() => setShowDetails((prev) => !prev)}
              aria-expanded={showDetails}
              className="shrink-0 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-sky-300" />
              <span>{showDetails ? 'Ocultar info' : 'Detalles'}</span>
            </button>
          </div>
          {showDetails && (
            <p
              data-testid="vestidor-item-description"
              className="text-[11px] sm:text-xs text-slate-300 leading-snug"
            >
              {activePreview.description}
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {visibleItems.map((item) => {
            const unlocked = save.unlockedSkins.includes(item.skinId);
            const selected = previewSkinId === item.skinId;
            return (
              <button
                key={item.skinId}
                type="button"
                onClick={() => onPreviewSkin(item.skinId)}
                className={`p-2 rounded-xl border text-center flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                  selected
                    ? 'bg-slate-800 border-amber-400'
                    : 'bg-slate-900/90 border-slate-800 hover:border-slate-600'
                }`}
              >
                <SkinPortraitSvg skinId={item.skinId} className="w-11 h-11" />
                <span className="text-[11px] font-bold text-white leading-tight">{item.name}</span>
                {unlocked ? (
                  <span className="text-[10px] font-semibold text-emerald-400">Desbloqueado</span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono-num font-bold text-amber-400">
                    <Lock className="w-2.5 h-2.5" />
                    {item.price.toLocaleString('es-MX')}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {confirmItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar compra"
          className="fixed inset-0 z-40 pointer-events-auto flex items-center justify-center p-4 bg-slate-950/85"
        >
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-5 shadow-2xl space-y-4 text-center">
            <div className="flex justify-center">
              <SkinPortraitSvg skinId={confirmItem.skinId} className="w-20 h-20" />
            </div>
            <div>
              <h3 className="font-display text-lg font-extrabold text-white">
                ¿Desbloquear {confirmItem.name}?
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Se descontarán{' '}
                <strong className="text-amber-400 font-mono-num">
                  {confirmItem.price.toLocaleString('es-MX')} Chuchacoins
                </strong>{' '}
                de tu saldo actual.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmItem(null)}
                className="min-h-11 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onBuyAndEquip(confirmItem.skinId);
                  setConfirmItem(null);
                }}
                className="min-h-11 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Confirmar Compra
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
