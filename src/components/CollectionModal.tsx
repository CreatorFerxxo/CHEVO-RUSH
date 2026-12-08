import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  Crown,
  Lock,
  MessageSquareQuote,
  Sparkles,
  Sticker,
  Volume2,
  X,
} from 'lucide-react';
import {
  COLLECTIBLE_PHRASES,
  PRINTED_STICKER_CATALOG,
  SECRET_67_STICKER,
  STICKER_CATALOG,
  type PrintedStickerEntry,
  type StickerCatalogEntry,
} from '../game/rules';
import type { PrintedStickerId, SaveData, StickerId, UaneClassification } from '../game/types';

interface CollectionModalProps {
  save: SaveData;
  onClose: () => void;
}

function tierBadgeStyle(tier: UaneClassification): string {
  switch (tier) {
    case 'Recursar':
      return 'bg-rose-500/20 text-rose-300 border-rose-500/45';
    case 'Extraordinario':
      return 'bg-amber-500/20 text-amber-300 border-amber-400/45';
    case 'Aprobado':
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/45';
  }
}

export function CollectionModal({ save, onClose }: CollectionModalProps) {
  const [activeTab, setActiveTab] = useState<'stickers' | 'frases'>('stickers');
  const [selectedEntry, setSelectedEntry] = useState<StickerCatalogEntry | null>(null);
  const [selectedPrinted, setSelectedPrinted] = useState<PrintedStickerEntry | null>(null);
  const [expandedPhraseId, setExpandedPhraseId] = useState<string | null>(null);
  const [audioNoticePhraseId, setAudioNoticePhraseId] = useState<string | null>(null);
  const [playingPhraseId, setPlayingPhraseId] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
        audioPlayerRef.current.src = '';
        audioPlayerRef.current = null;
      }
    };
  }, []);

  const handlePlayPhraseAudio = (phraseId: string, audioUrl?: string) => {
    setExpandedPhraseId(phraseId);
    if (!audioUrl) {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      setPlayingPhraseId(null);
      setAudioNoticePhraseId(phraseId);
      return;
    }

    setAudioNoticePhraseId(null);
    if (!audioPlayerRef.current) {
      audioPlayerRef.current = new Audio();
    }
    const player = audioPlayerRef.current;
    player.pause();
    player.src = audioUrl;
    player.onended = () => setPlayingPhraseId(null);
    player.onerror = () => {
      setPlayingPhraseId(null);
      setAudioNoticePhraseId(phraseId);
    };
    setPlayingPhraseId(phraseId);
    void player.play().catch(() => {
      setPlayingPhraseId(null);
      setAudioNoticePhraseId(phraseId);
    });
  };

  const unlockedSet = new Set<StickerId>(save.unlockedStickers ?? []);
  const unlockedPrintedSet = new Set<PrintedStickerId>(save.unlockedPrintedStickers ?? []);
  const unlockedPhraseSet = new Set<string>(save.unlockedPhrases ?? []);

  const mainStickers = STICKER_CATALOG.filter((s) => !s.isSpecial);
  const infinitoSticker = STICKER_CATALOG.find((s) => s.isSpecial)!;
  const unlockedMainCount = mainStickers.filter((s) => unlockedSet.has(s.id)).length;
  const hasInfinito = unlockedSet.has('infinito');
  const hasSecret67 = Boolean(save.unlockedSecret67);
  const visibleCatalogStickers = hasInfinito ? STICKER_CATALOG : mainStickers;
  const unlockedPrintedCount = PRINTED_STICKER_CATALOG.filter((p) =>
    unlockedPrintedSet.has(p.id),
  ).length;

  const totalUnlockedStickers =
    unlockedMainCount + (hasInfinito ? 1 : 0) + unlockedPrintedCount + (hasSecret67 ? 1 : 0);
  const totalVisibleStickers =
    11 + PRINTED_STICKER_CATALOG.length + (hasInfinito ? 1 : 0) + (hasSecret67 ? 1 : 0);

  const totalPhrases = visibleCatalogStickers.length + COLLECTIBLE_PHRASES.length;
  const unlockedPhrasesCount =
    visibleCatalogStickers.filter((s) => unlockedSet.has(s.id)).length +
    COLLECTIBLE_PHRASES.filter((p) => unlockedPhraseSet.has(p.id)).length;

  return (
    <div
      role="region"
      aria-label="Colección de Chevostickers y Chevofrases"
      data-testid="collection-modal"
      className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5"
    >
      {/* Top Bar — keeps 3D Chevo clearly visible left/top */}
      <div className="pointer-events-auto flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="close-collection-btn"
          onClick={onClose}
          aria-label="Volver al menú principal"
          className="min-h-10 px-3.5 py-2 rounded-xl bg-slate-950/92 hover:bg-slate-900 border border-amber-400/50 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-xl cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-amber-300" />
          <span>Volver</span>
        </button>

        <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-950/92 border border-amber-400/40 shadow-lg">
          <Sticker className="w-4 h-4 text-amber-400" />
          <span className="font-display text-xs font-extrabold tracking-wide text-amber-100">
            MUSEO CHEVO · {totalUnlockedStickers}/{totalVisibleStickers} Stickers ·{' '}
            {unlockedPhrasesCount}/{totalPhrases} Frases
          </span>
        </div>
      </div>

      {/* Main Showcase Panel — Desktop: right 60% leaving Chevo left 38% open; Mobile: bottom 58dvh leaving top open */}
      <div className="pointer-events-auto mt-auto lg:my-auto lg:ml-auto w-full lg:w-[59%] lg:max-w-2xl max-h-[58dvh] lg:max-h-[calc(100vh-5.5rem)] flex flex-col rounded-2xl bg-slate-950/92 border border-amber-400/40 shadow-2xl overflow-hidden">
        {/* Panel Header + Tabs */}
        <div className="px-4 py-3 border-b border-slate-800/90 flex flex-wrap items-center justify-between gap-2 bg-slate-900/70">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-400/45 flex items-center justify-center shrink-0">
              <Sticker className="w-4 h-4 text-amber-400" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-white leading-tight truncate">
                CHEVOCOLECCIÓN
              </h2>
              <p className="text-[11px] text-slate-400 sm:hidden truncate">
                {totalUnlockedStickers}/{totalVisibleStickers} stickers · {unlockedPhrasesCount}/
                {totalPhrases} frases
              </p>
            </div>
          </div>

          <div role="tablist" aria-label="Secciones de Colección" className="flex gap-1.5">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'stickers'}
              data-testid="collection-tab-stickers"
              onClick={() => setActiveTab('stickers')}
              className={`min-h-9 px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'stickers'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <Sticker className="w-3.5 h-3.5" />
              <span>
                Stickers ({totalUnlockedStickers}/{totalVisibleStickers})
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'frases'}
              data-testid="collection-tab-frases"
              onClick={() => setActiveTab('frases')}
              className={`min-h-9 px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'frases'
                  ? 'bg-sky-400 text-slate-950'
                  : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <MessageSquareQuote className="w-3.5 h-3.5" />
              <span>
                Chevofrases ({unlockedPhrasesCount}/{totalPhrases})
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-3.5 sm:p-4 overflow-y-auto space-y-4">
          {activeTab === 'stickers' ? (
            <>
              {/* Tap-to-reveal Graded Sticker Inspector */}
              {selectedEntry && (
                <div
                  data-testid="collection-sticker-inspector"
                  className="p-3 rounded-xl bg-slate-900 border border-amber-400/55 flex items-center gap-3"
                >
                  <img
                    src={selectedEntry.imageUrl}
                    alt={`Chevosticker ${selectedEntry.scoreLabel}`}
                    className={`w-16 h-16 object-contain shrink-0 ${
                      unlockedSet.has(selectedEntry.id) ? '' : 'brightness-0 opacity-35'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-black text-white">
                        {selectedEntry.scoreLabel} · {selectedEntry.rankLabel}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${tierBadgeStyle(
                          selectedEntry.classification,
                        )}`}
                      >
                        {selectedEntry.isSpecial ? 'Secreto ∞' : selectedEntry.classification}
                      </span>
                    </div>
                    {unlockedSet.has(selectedEntry.id) ? (
                      <>
                        <p className="text-xs text-amber-200 font-semibold mt-1">
                          “{selectedEntry.quote}”
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {selectedEntry.explanation}
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-slate-400 mt-1">
                        Bloqueado · {selectedEntry.unlockHint}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedEntry(null)}
                    aria-label="Cerrar detalle de sticker"
                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Tap-to-reveal Official Printed Sticker Inspector */}
              {selectedPrinted && (
                <div
                  data-testid="collection-printed-inspector"
                  className="p-3 rounded-xl bg-slate-900 border border-sky-400/55 flex items-center gap-3"
                >
                  <img
                    src={selectedPrinted.imageUrl}
                    alt={selectedPrinted.title}
                    className={`w-16 h-16 object-contain rounded-lg shrink-0 ${
                      unlockedPrintedSet.has(selectedPrinted.id) ? '' : 'brightness-0 opacity-35'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-sm font-black text-white">
                      {selectedPrinted.title}
                    </div>
                    <div className="text-[11px] font-semibold text-sky-300">
                      {selectedPrinted.subtitle}
                    </div>
                    {unlockedPrintedSet.has(selectedPrinted.id) ? (
                      <p className="text-[11px] text-emerald-300 mt-1 font-semibold">
                        ¡Desbloqueado! · Sticker físico oficial de Chevo
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400 mt-1">
                        Bloqueado · {selectedPrinted.unlockHint}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPrinted(null)}
                    aria-label="Cerrar detalle de sticker impreso"
                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Secret 67/100 Sticker — ONLY rendered once genuinely unlocked */}
              {hasSecret67 && (
                <section aria-label="Chevosticker secreto desbloqueado" className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-sky-300">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-sky-400" />
                      <span>Chevosticker Secreto 67/100</span>
                    </span>
                    <span className="text-[11px] font-bold">¡Desbloqueado!</span>
                  </div>
                  <div
                    data-testid="secret-67-card"
                    className="p-3 rounded-xl border bg-sky-950/55 border-sky-400/75 flex items-center gap-3"
                  >
                    <img
                      src={SECRET_67_STICKER.imageUrl}
                      alt={SECRET_67_STICKER.title}
                      className="w-16 h-16 object-contain shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-sm font-black text-sky-300">
                        {SECRET_67_STICKER.title}
                      </div>
                      <p className="text-xs text-white font-bold mt-0.5">
                        {SECRET_67_STICKER.description}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* Special ∞/100 Secret Sticker — ONLY rendered once genuinely unlocked */}
              {hasInfinito && (
                <section aria-label="Chevosticker especial infinito" className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-purple-300">
                    <span className="flex items-center gap-1.5">
                      <Crown className="w-4 h-4 text-amber-400" />
                      <span>Chevosticker Especial Infinito</span>
                    </span>
                    <span className="text-[11px] font-bold">¡Desbloqueado!</span>
                  </div>

                  <button
                    type="button"
                    data-testid="sticker-card-infinito"
                    onClick={() => {
                      setSelectedPrinted(null);
                      setSelectedEntry((prev) => (prev?.id === 'infinito' ? null : infinitoSticker));
                    }}
                    className="w-full p-3 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer bg-purple-950/50 border-purple-400/70 hover:bg-purple-950/70"
                  >
                    <div className="w-14 h-14 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                      <img
                        src={infinitoSticker.imageUrl}
                        alt="Chevosticker Infinito"
                        className="w-12 h-12 object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-black text-amber-300">
                          ∞ / 100
                        </span>
                        <span className="text-[11px] font-bold text-purple-300">
                          Edición Cósmica UANE
                        </span>
                      </div>
                      <p className="text-xs text-white font-semibold mt-0.5 truncate">
                        “{infinitoSticker.quote}”
                      </p>
                    </div>
                  </button>
                </section>
              )}

              {/* 11 Main Graded Stickers — Minimalist Museum Cards (tap for full detail) */}
              <section aria-label="11 Chevostickers principales" className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    <Sparkles className="w-4 h-4" />
                    <span>11 Chevostickers de Calificación</span>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-slate-300">
                    {unlockedMainCount}/11
                  </span>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-4 gap-2">
                  {mainStickers.map((item) => {
                    const isUnlocked = unlockedSet.has(item.id);
                    const isSelected = selectedEntry?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`sticker-card-${item.id}`}
                        onClick={() => {
                          setSelectedPrinted(null);
                          setSelectedEntry((prev) => (prev?.id === item.id ? null : item));
                        }}
                        className={`p-2 rounded-xl border flex flex-col items-center text-center transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-slate-800 border-amber-300'
                            : isUnlocked
                              ? 'bg-slate-900/90 border-amber-400/45 hover:border-amber-300'
                              : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="relative w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center">
                          <img
                            src={item.imageUrl}
                            alt={`Chevosticker ${item.scoreLabel}`}
                            className={`w-full h-full object-contain ${
                              isUnlocked ? 'drop-shadow' : 'brightness-0 opacity-20'
                            }`}
                          />
                          {!isUnlocked && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <Lock className="w-4 h-4 text-slate-400" />
                            </div>
                          )}
                        </div>
                        <div className="mt-1 font-mono-num text-[11px] font-black text-white">
                          {item.scoreLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 12 Official Physical Printed Chevostickers */}
              <section
                aria-label="Chevostickers impresos oficiales"
                data-testid="printed-stickers-section"
                className="space-y-2 pt-2 border-t border-slate-800"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-300">
                    <Award className="w-4 h-4" />
                    <span>Chevostickers Impresos Oficiales</span>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-slate-300">
                    {unlockedPrintedCount}/{PRINTED_STICKER_CATALOG.length}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Los {PRINTED_STICKER_CATALOG.length} stickers físicos reales entregados por el profesor Chevo en clase (ESG 2026).
                </p>

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {PRINTED_STICKER_CATALOG.map((printed) => {
                    const isUnlocked = unlockedPrintedSet.has(printed.id);
                    const isSelected = selectedPrinted?.id === printed.id;
                    return (
                      <button
                        key={printed.id}
                        type="button"
                        data-testid={`printed-sticker-${printed.id}`}
                        onClick={() => {
                          setSelectedEntry(null);
                          setSelectedPrinted((prev) => (prev?.id === printed.id ? null : printed));
                        }}
                        className={`p-2 rounded-xl border flex flex-col items-center text-center transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-slate-800 border-sky-300'
                            : isUnlocked
                              ? 'bg-slate-900/90 border-sky-400/50 hover:border-sky-300'
                              : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="relative w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center rounded-lg overflow-hidden bg-slate-950/70">
                          <img
                            src={printed.imageUrl}
                            alt={printed.title}
                            className={`max-w-full max-h-full object-contain ${
                              isUnlocked ? 'drop-shadow' : 'brightness-0 opacity-20'
                            }`}
                          />
                          {!isUnlocked && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <Lock className="w-4 h-4 text-slate-400" />
                            </div>
                          )}
                        </div>
                        <div className="mt-1 text-[10px] font-bold text-slate-200 leading-tight line-clamp-2">
                          {printed.title}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          ) : (
            <div className="space-y-4" data-testid="collection-phrases-tab">
              {/* Collectible Chevo Phrases (exclusive home in ChevoColección) */}
              <section className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold uppercase tracking-wider text-sky-300">
                    Chevofrases Coleccionables
                  </span>
                  <span className="font-mono-num font-bold text-slate-300">
                    {COLLECTIBLE_PHRASES.filter((p) => unlockedPhraseSet.has(p.id)).length}/
                    {COLLECTIBLE_PHRASES.length}
                  </span>
                </div>

                <div className="space-y-2">
                  {COLLECTIBLE_PHRASES.map((item) => {
                    const isUnlocked = unlockedPhraseSet.has(item.id);
                    const isExpanded = expandedPhraseId === item.id;
                    const showSoon = audioNoticePhraseId === item.id;
                    const isPlaying = playingPhraseId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`collection-phrase-${item.id}`}
                        onClick={() => {
                          if (isUnlocked) {
                            handlePlayPhraseAudio(item.id, item.audioUrl);
                          } else {
                            setExpandedPhraseId((prev) => (prev === item.id ? null : item.id));
                          }
                        }}
                        className={`w-full text-left p-2.5 sm:p-3 rounded-xl border flex items-center gap-3 transition-colors cursor-pointer ${
                          isUnlocked
                            ? 'bg-slate-900/90 border-sky-500/45 hover:border-sky-400'
                            : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                            isUnlocked
                              ? 'bg-sky-500/15 border-sky-400/50 text-sky-300'
                              : 'bg-slate-950 border-slate-800 text-slate-500'
                          }`}
                        >
                          {isUnlocked ? (
                            isPlaying ? (
                              <Volume2 className="w-4 h-4 text-emerald-300" />
                            ) : (
                              <Volume2 className="w-4 h-4" />
                            )
                          ) : (
                            <Lock className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          {isUnlocked ? (
                            <>
                              <p className="text-xs sm:text-sm font-bold text-white leading-snug">
                                “{item.phrase}”
                              </p>
                              {(isExpanded || showSoon) && (
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                                  <span className="text-emerald-300 font-semibold">
                                    {item.unlockHint}
                                  </span>
                                  {showSoon && (
                                    <span
                                      data-testid={`phrase-audio-notice-${item.id}`}
                                      className="px-2 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-300 font-extrabold"
                                    >
                                      Audio próximamente
                                    </span>
                                  )}
                                </div>
                              )}
                            </>
                          ) : (
                            <>
                              <p className="text-xs font-bold text-slate-400">Frase bloqueada</p>
                              {isExpanded && (
                                <p className="text-[11px] text-amber-300/90 mt-0.5">
                                  Requisito: {item.unlockHint}
                                </p>
                              )}
                            </>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Graded Sticker Phrases */}
              <section className="space-y-2 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold uppercase tracking-wider text-amber-300">
                    {hasInfinito
                      ? 'Frases de Chevostickers (0–100 y ∞/100)'
                      : 'Frases de Chevostickers (0–100)'}
                  </span>
                  <span className="font-mono-num font-bold text-slate-300">
                    {visibleCatalogStickers.filter((s) => unlockedSet.has(s.id)).length}/
                    {visibleCatalogStickers.length}
                  </span>
                </div>

                <div className="space-y-2">
                  {visibleCatalogStickers.map((item) => {
                    const isUnlocked = unlockedSet.has(item.id);
                    const isExpanded = expandedPhraseId === item.phraseId;
                    const showSoon = audioNoticePhraseId === item.phraseId;
                    return (
                      <button
                        key={item.phraseId}
                        type="button"
                        data-testid={`sticker-phrase-${item.id}`}
                        onClick={() => {
                          if (isUnlocked) {
                            handlePlayPhraseAudio(item.phraseId, undefined);
                          } else {
                            setExpandedPhraseId((prev) =>
                              prev === item.phraseId ? null : item.phraseId,
                            );
                          }
                        }}
                        className={`w-full text-left p-2.5 sm:p-3 rounded-xl border flex items-center gap-3 transition-colors cursor-pointer ${
                          isUnlocked
                            ? 'bg-slate-900/90 border-emerald-500/45 hover:border-emerald-400'
                            : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                          {isUnlocked ? (
                            <img
                              src={item.imageUrl}
                              alt={item.scoreLabel}
                              className="w-8 h-8 object-contain"
                            />
                          ) : (
                            <Lock className="w-4 h-4 text-slate-500" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num text-xs font-black text-amber-300">
                              {item.scoreLabel}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded border text-[9px] font-extrabold ${tierBadgeStyle(
                                item.classification,
                              )}`}
                            >
                              {item.isSpecial ? 'Secreto ∞' : item.classification}
                            </span>
                            {isUnlocked && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                          </div>
                          {isUnlocked ? (
                            <>
                              <p className="text-xs sm:text-sm font-bold text-white mt-0.5 leading-snug">
                                “{item.quote}”
                              </p>
                              {showSoon && (
                                <span
                                  data-testid={`phrase-audio-notice-${item.phraseId}`}
                                  className="inline-block mt-1 px-2 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-300 text-[11px] font-extrabold"
                                >
                                  Audio próximamente
                                </span>
                              )}
                            </>
                          ) : (
                            isExpanded && (
                              <p className="text-[11px] text-amber-300/90 mt-0.5">
                                Requisito: {item.unlockHint}
                              </p>
                            )
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
