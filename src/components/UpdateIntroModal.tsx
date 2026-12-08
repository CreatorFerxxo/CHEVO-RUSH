import {
  AlertTriangle,
  Award,
  Flame,
  Footprints,
  Hammer,
  MessageSquareQuote,
  Settings2,
  ShieldAlert,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { CHEVOAJUSTE_UPDATE_VERSION, CHEVODESPLAZAMIENTO_UPDATE_VERSION } from '../game/rules';

interface UpdateIntroModalProps {
  version: string;
  onDismiss: () => void;
}

const CHEVOAJUSTE_HIGHLIGHTS = [
  {
    icon: Award,
    color: 'text-amber-300',
    border: 'border-amber-400/45 bg-amber-500/15',
    title: '2 Nuevos Chevostickers Impresos',
    desc: 'Llegan «CHEVOPAPAS» y «100 DE CALIFICACIÓN» (exclusivo al lograr 100/100 exacto en una partida).',
  },
  {
    icon: ShieldAlert,
    color: 'text-sky-300',
    border: 'border-sky-400/45 bg-sky-500/15',
    title: 'Rebote de 2 golpes + Rampas y monedas ajustadas',
    desc: 'Chocar con los muros laterales ahora te rebota con mareo temporal (2.º golpe termina la partida), además de rampas paralelas más fluidas y monedas guiadas.',
  },
  {
    icon: Trophy,
    color: 'text-emerald-300',
    border: 'border-emerald-400/45 bg-emerald-500/15',
    title: 'Clasificación real interactiva y menú limpio',
    desc: 'Publica tu mejor marca con «PUBLICAR NUEVO RÉCORD» sin sobrescribir récords mayores y abre cualquier jugador para ver el detalle completo de su partida.',
  },
] as const;

const CHEVOOBJETOS_HIGHLIGHTS = [
  {
    icon: Flame,
    color: 'text-orange-300',
    border: 'border-orange-400/40 bg-orange-500/15',
    title: 'EL FÉNIX · MODO VUELO',
    desc: 'Surca los cielos entre nubes 3D con alas de fuego y cambia de carril para recoger líneas aéreas de Chuchacoins.',
  },
  {
    icon: AlertTriangle,
    color: 'text-rose-300',
    border: 'border-rose-500/45 bg-rose-500/15',
    title: 'Objeto Negativo: CHEVO SIN ENFOQUE',
    desc: 'Rayo rojo que tumba los lentes de Chevo por 11 s: mareo visual progresivo y Chuchacoins ×0.5 mientras recuperas tus lentes.',
  },
  {
    icon: Zap,
    color: 'text-sky-300',
    border: 'border-sky-400/40 bg-sky-500/15',
    title: 'CHARGY Escudo + Nuevo IMÁN',
    desc: 'CHARGY te protege con un escudo eléctrico de 1 golpe y el nuevo Imán rojo atrae monedas por 10 s.',
  },
  {
    icon: Sparkles,
    color: 'text-amber-300',
    border: 'border-amber-400/40 bg-amber-400/10',
    title: '11 Chevostickers Impresos Oficiales',
    desc: 'Nuevos stickers oficiales de UANE en Colección junto con la escala 0–100.',
  },
  {
    icon: Hammer,
    color: 'text-emerald-300',
    border: 'border-emerald-400/40 bg-emerald-400/10',
    title: 'Construir Móvil + 7 Frases Nuevas',
    desc: 'Vista 3D libre con tarjetas contextuales en Construir y 7 frases nuevas de Chevo por desbloquear.',
  },
] as const;

export function UpdateIntroModal({ version, onDismiss }: UpdateIntroModalProps) {
  const isChevoAjuste = version === CHEVOAJUSTE_UPDATE_VERSION;
  const isChevoDesplazamiento = version === CHEVODESPLAZAMIENTO_UPDATE_VERSION;

  if (isChevoAjuste) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Actualización de ajuste CHEVO RUSH"
        data-testid="update-intro-modal"
        className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/90"
      >
        <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-slate-900 border-2 border-amber-400/65 shadow-2xl p-4 sm:p-6 space-y-4">
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-1.5">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-amber-400">
              ACTUALIZACIÓN DE AJUSTE · PROGRESO CONSERVADO
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-black text-white leading-tight tracking-tight">
              CHEVO RUSH · AJUSTE DE JUGABILIDAD
            </h2>
            <p className="text-xs text-slate-300 leading-snug">
              Todas tus Chuchacoins, skins, stickers, frases, construcciones y récords permanecen intactos.
            </p>
          </div>

          <div className="space-y-2">
            {CHEVOAJUSTE_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-3"
                >
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.border}`}
                  >
                    <Icon className={`w-4 h-4 ${item.color}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-xs sm:text-sm font-extrabold text-white">
                      {item.title}
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug mt-0.5">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="dismiss-update-intro-btn"
            onClick={onDismiss}
            className="w-full min-h-12 py-3 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-display text-base font-black tracking-wide border-2 border-slate-950 shadow-xl transition-transform cursor-pointer"
          >
            OK
          </button>
        </div>
      </div>
    );
  }

  if (isChevoDesplazamiento) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Actualización CHEVODESPLAZAMIENTO"
        data-testid="update-intro-modal"
        className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/90"
      >
        <div className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-amber-400/60 shadow-2xl p-5 sm:p-6 space-y-4">
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-1.5">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-amber-400">
              ACTUALIZACIÓN · PROGRESO CONSERVADO
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-black text-white leading-tight tracking-tight">
              CHEVODESPLAZAMIENTO
            </h2>
            <p className="text-xs text-slate-300 leading-snug">
              Chevo ahora cuenta con una nueva animación de desplazamiento lateral.
            </p>
          </div>

          <div className="space-y-2">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl border border-emerald-400/40 bg-emerald-500/15 flex items-center justify-center shrink-0">
                <Footprints className="w-4 h-4 text-emerald-300" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-xs sm:text-sm font-extrabold text-white">
                  Galope lateral atlético
                </div>
                <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                  En los carriles izquierdo y derecho Chevo galopa de costado con salto rítmico manteniendo su avance hacia delante.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl border border-sky-400/40 bg-sky-500/15 flex items-center justify-center shrink-0">
                <Settings2 className="w-4 h-4 text-sky-300" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-xs sm:text-sm font-extrabold text-white">
                  Activable o desactivable en Ajustes
                </div>
                <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                  Puedes activar o desactivar «Galope lateral» cuando quieras desde Ajustes sin afectar tus partidas ni tu progreso.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            data-testid="dismiss-update-intro-btn"
            onClick={onDismiss}
            className="w-full min-h-12 py-3 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-display text-base font-black tracking-wide border-2 border-slate-950 shadow-xl transition-transform cursor-pointer"
          >
            OK
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Novedades CHEVOOBJETOS"
      data-testid="update-intro-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-slate-950/90"
    >
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl bg-slate-900 border-2 border-amber-400/60 shadow-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-950 border border-slate-800 rounded-2xl p-3.5 sm:p-4">
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-amber-400">
              ACTUALIZACIÓN OFICIAL · PROGRESO CONSERVADO
            </div>
            <h2 className="font-display text-lg sm:text-2xl font-black text-white leading-tight mt-1 tracking-tight">
              CHEVOOBJETOS
            </h2>
            <p className="text-xs text-slate-300 mt-1 leading-snug">
              Todas tus monedas, zonas construidas, vestimentas, stickers y récords permanecen intactos.
            </p>
          </div>
          <div className="flex items-center -space-x-2 shrink-0 self-end sm:self-center">
            <img
              src="/assets/stickers_printed/printed_01.png"
              alt="Chevosticker Impreso Oficial"
              className="w-12 h-12 sm:w-14 sm:h-14 object-contain rounded-lg drop-shadow-lg -rotate-6"
            />
            <img
              src="/assets/stickers_printed/printed_07.png"
              alt="Chevosticker ESG Oficial"
              className="w-12 h-12 sm:w-14 sm:h-14 object-contain rounded-lg drop-shadow-xl rotate-6"
            />
          </div>
        </div>

        <div className="space-y-2">
          {CHEVOOBJETOS_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-2.5 sm:p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-3"
              >
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.border}`}
                >
                  <Icon className={`w-4 h-4 ${item.color}`} />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-xs sm:text-sm font-extrabold text-white">
                    {item.title}
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug mt-0.5">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300">
          <MessageSquareQuote className="w-4 h-4 text-sky-400 shrink-0" />
          <span>¡Visita Colección para descubrir los nuevos stickers impresos y frases!</span>
        </div>

        <button
          type="button"
          data-testid="dismiss-update-intro-btn"
          onClick={onDismiss}
          className="w-full min-h-12 py-3 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-display text-base font-black tracking-wide border-2 border-slate-950 shadow-xl transition-transform cursor-pointer"
        >
          OK
        </button>
      </div>
    </div>
  );
}

