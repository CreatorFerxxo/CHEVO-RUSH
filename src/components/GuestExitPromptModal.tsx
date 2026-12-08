import { AlertTriangle, LogIn, UserPlus, X } from 'lucide-react';
import type { SaveData } from '../game/types';

interface GuestExitPromptModalProps {
  save: SaveData;
  onCreateAccount: () => void;
  onLogin: () => void;
  onContinueAsGuest: () => void;
}

export function GuestExitPromptModal({
  save,
  onCreateAccount,
  onLogin,
  onContinueAsGuest,
}: GuestExitPromptModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Progreso local sin cuenta"
      data-testid="guest-exit-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/88"
    >
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-amber-400/60 p-5 shadow-2xl space-y-4 animate-fade-up">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-white leading-tight">
                Tu progreso solo está en este dispositivo
              </h2>
              <p className="text-xs text-slate-400">Sesión de invitado sin respaldo en la nube</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onContinueAsGuest}
            aria-label="Cerrar aviso"
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="text-[10px] text-slate-400">Récord</div>
            <div className="font-mono-num text-sm font-bold text-white">
              {save.bestDistance.toLocaleString('es-MX')} m
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">Chuchacoins</div>
            <div className="font-mono-num text-sm font-bold text-amber-400">
              {save.chuchacoins.toLocaleString('es-MX')}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">Partidas</div>
            <div className="font-mono-num text-sm font-bold text-sky-300">{save.totalRuns}</div>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Si sales sin iniciar sesión o borras los datos del navegador, este progreso local no podrá
          recuperarse desde otro dispositivo. No borraremos tu avance actual.
        </p>

        <div className="space-y-2">
          <button
            type="button"
            data-testid="guest-exit-register-btn"
            onClick={onCreateAccount}
            className="w-full min-h-11 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Crear cuenta y respaldar progreso</span>
          </button>

          <button
            type="button"
            data-testid="guest-exit-login-btn"
            onClick={onLogin}
            className="w-full min-h-10 py-2 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Ya tengo cuenta · Iniciar sesión</span>
          </button>

          <button
            type="button"
            data-testid="guest-exit-continue-btn"
            onClick={onContinueAsGuest}
            className="w-full min-h-10 py-2 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 font-semibold text-xs flex items-center justify-center cursor-pointer"
          >
            Seguir como invitado (conservar progreso local)
          </button>
        </div>
      </div>
    </div>
  );
}
