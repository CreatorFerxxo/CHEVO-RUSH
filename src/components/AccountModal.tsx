import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Cloud,
  CloudOff,
  Coins,
  GitMerge,
  Hash,
  KeyRound,
  LogIn,
  LogOut,
  MapPin,
  RefreshCw,
  Ruler,
  ShieldAlert,
  Timer,
  Trophy,
  Upload,
  UserCheck,
  UserCircle2,
  UserPlus,
  X,
} from 'lucide-react';
import { AuthClient } from '../game/AuthClient';
import { createDefaultSave } from '../game/SaveManager';
import {
  SCENARIOS_CATALOG,
  type LocalMigrationChoice,
  getStickerInfoForScore,
} from '../game/rules';
import type { AccountProfile, LeaderboardEntry, SaveData, SyncStatus } from '../game/types';

export interface PendingLocalMigration {
  profile: AccountProfile;
  guestSave: SaveData;
  isNewAccount: boolean;
}

interface AccountModalProps {
  profile: AccountProfile | null;
  currentSave: SaveData;
  syncStatus: SyncStatus;
  googleEnabled: boolean;
  isRestoringSession?: boolean;
  initialMode?: 'leaderboard' | 'account';
  initialAuthTab?: 'login' | 'register' | 'reset';
  pendingMigration: PendingLocalMigration | null;
  onResolveMigration: (choice: LocalMigrationChoice) => Promise<void>;
  onAuthSuccess: (profile: AccountProfile, isNewAccount: boolean) => void;
  onImportLegacySave?: (legacySave: SaveData, legacyEmail: string) => Promise<void>;
  onSyncNow: () => Promise<boolean>;
  onLogout: () => Promise<void>;
  onClose: () => void;
}

type ModalSection = 'leaderboard' | 'account';
type AuthTab = 'login' | 'register' | 'reset';

function getSyncBadge(status: SyncStatus): {
  label: string;
  className: string;
  offline: boolean;
} {
  switch (status) {
    case 'syncing':
      return {
        label: 'Sincronizando...',
        className: 'bg-sky-500/20 text-sky-200 border border-sky-400/50',
        offline: false,
      };
    case 'synced':
      return {
        label: 'Sincronizado',
        className: 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50',
        offline: false,
      };
    case 'offline_queued':
      return {
        label: 'Pendiente sin conexión',
        className: 'bg-amber-500/20 text-amber-300 border border-amber-400/50',
        offline: true,
      };
    case 'error':
      return {
        label: 'Error de sincronización',
        className: 'bg-rose-500/20 text-rose-300 border border-rose-400/50',
        offline: true,
      };
    default:
      return {
        label: 'Conectado',
        className: 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50',
        offline: false,
      };
  }
}

export function AccountModal({
  profile,
  currentSave,
  syncStatus,
  googleEnabled,
  isRestoringSession = false,
  initialMode = 'leaderboard',
  initialAuthTab = 'login',
  pendingMigration,
  onResolveMigration,
  onAuthSuccess,
  onImportLegacySave,
  onSyncNow,
  onLogout,
  onClose,
}: AccountModalProps) {
  const [section, setSection] = useState<ModalSection>(initialMode);
  const [tab, setTab] = useState<AuthTab>(initialAuthTab);
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [showLegacyImport, setShowLegacyImport] = useState(false);
  const [legacyIdentifier, setLegacyIdentifier] = useState('');
  const [legacyPassword, setLegacyPassword] = useState('');

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loadingBoard, setLoadingBoard] = useState(false);
  const [publishingRecord, setPublishingRecord] = useState(false);
  const [boardMessage, setBoardMessage] = useState<{
    tone: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<LeaderboardEntry | null>(null);

  const [usernameCheck, setUsernameCheck] = useState<{
    status: 'idle' | 'checking' | 'available' | 'taken' | 'invalid';
    message?: string;
  }>({ status: 'idle' });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [issuedRecoveryCode, setIssuedRecoveryCode] = useState<string | null>(null);

  useEffect(() => {
    setSection(initialMode);
  }, [initialMode]);

  useEffect(() => {
    setTab(initialAuthTab);
  }, [initialAuthTab]);

  const loadLeaderboard = useCallback(async () => {
    setLoadingBoard(true);
    try {
      const entries = await AuthClient.fetchLeaderboard();
      setLeaderboard(entries);
    } finally {
      setLoadingBoard(false);
    }
  }, []);

  const handlePublishNewRecord = async () => {
    setBoardMessage(null);
    if (!profile) {
      setBoardMessage({
        tone: 'info',
        text: 'Inicia sesión en Mi Cuenta para publicar tu récord en la clasificación global.',
      });
      return;
    }
    setPublishingRecord(true);
    try {
      const res = await AuthClient.publishLeaderboardRecord(currentSave, profile);
      if (!res.ok) {
        setBoardMessage({ tone: 'error', text: res.error });
        return;
      }
      setLeaderboard(res.leaderboard);
      if (res.status === 'published') {
        setBoardMessage({
          tone: 'success',
          text: '¡Nuevo récord publicado en la clasificación global!',
        });
      } else if (res.status === 'updated') {
        setBoardMessage({
          tone: 'success',
          text: '¡Tu marca en la clasificación se actualizó con tu nuevo récord!',
        });
      } else if (res.status === 'not_higher') {
        setBoardMessage({
          tone: 'info',
          text: 'Tu marca publicada ya es igual o superior; no se sobrescribió.',
        });
      } else {
        setBoardMessage({
          tone: 'info',
          text: 'Corre una partida de al menos 1 m antes de publicar un récord.',
        });
      }
    } finally {
      setPublishingRecord(false);
    }
  };

  useEffect(() => {
    if (section === 'leaderboard') {
      void loadLeaderboard();
    } else {
      setSelectedRecord(null);
    }
  }, [section, loadLeaderboard]);

  useEffect(() => {
    if (section !== 'account' || tab !== 'register') return;
    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameCheck({ status: 'idle' });
      return;
    }
    if (trimmed.length < 3 || trimmed.length > 20 || !/^[a-zA-Z0-9_.-]+$/.test(trimmed)) {
      setUsernameCheck({
        status: 'invalid',
        message: '3–20 caracteres (letras, números, _ o -).',
      });
      return;
    }

    setUsernameCheck({ status: 'checking', message: 'Verificando...' });
    const timer = window.setTimeout(async () => {
      try {
        const res = await AuthClient.checkUsernameAvailability(trimmed);
        if (res.available) {
          setUsernameCheck({ status: 'available', message: 'Disponible' });
        } else {
          setUsernameCheck({
            status: 'taken',
            message: res.error ?? 'Nombre ocupado.',
          });
        }
      } catch {
        setUsernameCheck({ status: 'idle' });
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [section, tab, username]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!identifier.trim() || !password) {
      setErrorMsg('Ingresa tu correo o usuario y contraseña.');
      return;
    }
    setSubmitting(true);
    try {
      const nextProfile = await AuthClient.login({
        identifier: identifier.trim(),
        password,
      });
      onAuthSuccess(nextProfile, false);
      setSuccessMsg(`¡Bienvenido, ${nextProfile.username}!`);
      void loadLeaderboard();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!email.trim() || !username.trim() || password.length < 6) {
      setErrorMsg('Completa correo válido, usuario y contraseña (mín. 6 caracteres).');
      return;
    }
    if (usernameCheck.status === 'taken' || usernameCheck.status === 'invalid') {
      setErrorMsg(usernameCheck.message ?? 'Elige otro nombre de usuario.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await AuthClient.register({
        email: email.trim(),
        username: username.trim(),
        password,
        initialSave: createDefaultSave(),
      });
      setIssuedRecoveryCode(result.recoveryCode);
      onAuthSuccess(result.profile, true);
      setSuccessMsg('Cuenta creada correctamente.');
      void loadLeaderboard();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo crear la cuenta.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!email.trim() || !recoveryCode.trim() || newPassword.length < 6) {
      setErrorMsg('Completa correo, código de recuperación y nueva contraseña.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await AuthClient.resetPassword({
        email: email.trim(),
        recoveryCode: recoveryCode.trim(),
        newPassword,
      });
      setIssuedRecoveryCode(res.newRecoveryCode);
      setSuccessMsg(res.message);
      setRecoveryCode('');
      setNewPassword('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo restablecer la contraseña.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const result = await AuthClient.signInWithGoogle();
      onAuthSuccess(result.profile, result.isNewAccount);
      setSuccessMsg(`¡Conectado con Google como ${result.profile.username}!`);
      void loadLeaderboard();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar sesión con Google.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLegacyImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onImportLegacySave) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!legacyIdentifier.trim() || !legacyPassword) {
      setErrorMsg('Ingresa tu correo o usuario anterior y su contraseña.');
      return;
    }
    setSubmitting(true);
    try {
      const claimed = await AuthClient.claimLegacyAccount({
        identifier: legacyIdentifier.trim(),
        password: legacyPassword,
      });
      await onImportLegacySave(claimed.saveData, claimed.email);
      setSuccessMsg(
        `Progreso de "${claimed.username}" (${claimed.saveData.bestDistance} m) importado y guardado en la nube.`,
      );
      setLegacyPassword('');
      setShowLegacyImport(false);
      void loadLeaderboard();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo importar la cuenta anterior.');
    } finally {
      setSubmitting(false);
    }
  };

  const syncBadge = getSyncBadge(syncStatus);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Clasificación y cuenta"
      data-testid="account-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/85"
    >
      <div className="w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-white">
              {section === 'leaderboard' ? 'CLASIFICACIÓN' : 'MI CUENTA'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs: Clasificación | Mi Cuenta */}
        <div role="tablist" aria-label="Secciones de récord" className="px-5 pt-3 flex gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={section === 'leaderboard'}
            data-testid="tab-leaderboard"
            onClick={() => setSection('leaderboard')}
            className={`flex-1 min-h-10 px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
              section === 'leaderboard'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>Clasificación</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'account'}
            data-testid="tab-account"
            onClick={() => setSection('account')}
            className={`flex-1 min-h-10 px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
              section === 'account'
                ? 'bg-sky-400 text-slate-950'
                : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <UserCircle2 className="w-4 h-4" />
            <span>{profile ? profile.username : 'Mi Cuenta'}</span>
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {section === 'leaderboard' ? (
            selectedRecord ? (
              <div className="space-y-3" data-testid="leaderboard-detail-panel">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    data-testid="leaderboard-detail-back-btn"
                    onClick={() => setSelectedRecord(null)}
                    className="min-h-9 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-amber-300" />
                    <span>Volver a clasificación</span>
                  </button>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                    Detalle de Partida Récord
                  </span>
                </div>

                {(() => {
                  const isInf = Boolean(selectedRecord.recordIsInfinito);
                  const fallbackSticker = getStickerInfoForScore(
                    selectedRecord.bestScore0To100,
                    isInf,
                  );
                  const stickerImg = selectedRecord.recordStickerImage ?? fallbackSticker.imageUrl;
                  const stickerTitle =
                    selectedRecord.recordStickerRankLabel ?? fallbackSticker.rankLabel;
                  const gradeLabel = isInf ? '∞ / 100' : `${selectedRecord.bestScore0To100} / 100`;
                  const scenarioName = selectedRecord.recordScenario
                    ? SCENARIOS_CATALOG.find((s) => s.id === selectedRecord.recordScenario)?.name ??
                      selectedRecord.recordScenario
                    : 'No especificado';
                  const durationText =
                    typeof selectedRecord.recordDurationSeconds === 'number'
                      ? `${Math.floor(selectedRecord.recordDurationSeconds / 60)}m ${String(
                          selectedRecord.recordDurationSeconds % 60,
                        ).padStart(2, '0')}s`
                      : 'No disponible';
                  const dateText =
                    selectedRecord.recordAchievedAt || selectedRecord.updatedAt
                      ? new Date(
                          selectedRecord.recordAchievedAt || selectedRecord.updatedAt,
                        ).toLocaleString('es-MX', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })
                      : 'Registro guardado';

                  return (
                    <div className="p-4 rounded-2xl bg-slate-950 border border-amber-400/45 space-y-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-20 h-20 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 p-1.5">
                          <img
                            src={stickerImg}
                            alt={`Chevosticker ${gradeLabel}`}
                            className="w-full h-full object-contain drop-shadow"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Jugador
                          </div>
                          <div
                            data-testid="detail-record-username"
                            className="font-display text-lg font-black text-white truncate"
                          >
                            {selectedRecord.username}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-400/50 text-amber-300 font-mono-num text-xs font-extrabold">
                              {gradeLabel}
                            </span>
                            <span className="text-xs font-semibold text-sky-300 truncate">
                              {stickerTitle}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-semibold">
                            <Ruler className="w-3.5 h-3.5 text-amber-400" />
                            <span>Distancia récord</span>
                          </div>
                          <div
                            data-testid="detail-record-distance"
                            className="mt-1 font-mono-num text-base font-black text-amber-300"
                          >
                            {selectedRecord.bestDistance.toLocaleString('es-MX')} m
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-semibold">
                            <Coins className="w-3.5 h-3.5 text-amber-400" />
                            <span>Chuchacoins en partida</span>
                          </div>
                          <div
                            data-testid="detail-record-coins"
                            className="mt-1 font-mono-num text-base font-black text-emerald-300"
                          >
                            {typeof selectedRecord.recordCoins === 'number'
                              ? selectedRecord.recordCoins.toLocaleString('es-MX')
                              : 'No disponible'}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-slate-800 text-xs">
                        <div className="flex items-center justify-between gap-2 text-slate-300">
                          <span className="flex items-center gap-1.5 text-slate-400">
                            <MapPin className="w-3.5 h-3.5 text-sky-400" />
                            <span>Escenario</span>
                          </span>
                          <span className="font-bold text-white">{scenarioName}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-slate-300">
                          <span className="flex items-center gap-1.5 text-slate-400">
                            <Timer className="w-3.5 h-3.5 text-sky-400" />
                            <span>Duración</span>
                          </span>
                          <span className="font-mono-num font-bold text-white">{durationText}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-slate-300">
                          <span className="flex items-center gap-1.5 text-slate-400">
                            <CalendarClock className="w-3.5 h-3.5 text-sky-400" />
                            <span>Fecha del récord</span>
                          </span>
                          <span className="font-semibold text-slate-200">{dateText}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-slate-300">
                          <span className="flex items-center gap-1.5 text-slate-400">
                            <Hash className="w-3.5 h-3.5 text-sky-400" />
                            <span>ID de partida</span>
                          </span>
                          <span
                            data-testid="detail-record-runid"
                            className="font-mono-num text-[11px] font-semibold text-slate-300 truncate max-w-[11rem]"
                          >
                            {selectedRecord.recordRunId ?? 'Récord histórico'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="space-y-3" data-testid="leaderboard-panel">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold text-slate-400">Tu mejor marca</div>
                      <div
                        data-testid="leaderboard-personal-best"
                        className="font-mono-num text-lg font-black text-amber-400"
                      >
                        {currentSave.bestDistance.toLocaleString('es-MX')} m
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={loadLeaderboard}
                      aria-label="Actualizar clasificación"
                      className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
                    >
                      <RefreshCw className={`w-4 h-4 ${loadingBoard ? 'animate-spin' : ''}`} />
                    </button>
                  </div>

                  <button
                    type="button"
                    data-testid="publish-record-btn"
                    disabled={publishingRecord}
                    onClick={handlePublishNewRecord}
                    className="w-full min-h-10 py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-slate-950 font-display text-xs sm:text-sm font-black tracking-wide flex items-center justify-center gap-2 border border-slate-950 shadow cursor-pointer disabled:opacity-60"
                  >
                    <Upload className="w-4 h-4" />
                    <span>
                      {publishingRecord ? 'PUBLICANDO RÉCORD...' : 'PUBLICAR NUEVO RÉCORD'}
                    </span>
                  </button>
                </div>

                {boardMessage && (
                  <div
                    role={boardMessage.tone === 'error' ? 'alert' : 'status'}
                    data-testid="leaderboard-publish-feedback"
                    className={`rounded-xl px-3 py-2 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 border ${
                      boardMessage.tone === 'success'
                        ? 'bg-emerald-950/60 border-emerald-500/45 text-emerald-300'
                        : boardMessage.tone === 'error'
                          ? 'bg-rose-950/60 border-rose-500/50 text-rose-300'
                          : 'bg-amber-950/60 border-amber-400/50 text-amber-200'
                    }`}
                  >
                    <span>{boardMessage.text}</span>
                    {!profile && (
                      <button
                        type="button"
                        onClick={() => setSection('account')}
                        className="px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                      >
                        Ir a Mi Cuenta
                      </button>
                    )}
                  </div>
                )}

                {(() => {
                  const visibleLeaderboard = leaderboard.filter((entry) => entry.bestDistance >= 1);
                  if (loadingBoard && visibleLeaderboard.length === 0) {
                    return (
                      <div className="py-6 text-center text-xs font-semibold text-slate-400">
                        Cargando...
                      </div>
                    );
                  }
                  if (visibleLeaderboard.length === 0) {
                    return (
                      <div className="py-6 text-center text-xs text-slate-400 bg-slate-950 border border-slate-800 rounded-xl px-4">
                        Aún no hay récords publicados. ¡Inicia sesión, juega una partida y pulsa PUBLICAR NUEVO RÉCORD!
                      </div>
                    );
                  }
                  return (
                    <div className="space-y-1.5" data-testid="leaderboard-list">
                      {visibleLeaderboard.map((entry, idx) => {
                        const isMe =
                          profile &&
                          entry.username.toLowerCase() === profile.username.toLowerCase();
                        return (
                          <button
                            key={entry.username}
                            type="button"
                            data-testid={`leaderboard-row-${idx + 1}`}
                            aria-label={`Ver detalle del récord de ${entry.username}: ${entry.bestDistance} metros`}
                            onClick={() => setSelectedRecord(entry)}
                            className={`w-full text-left px-3 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                              isMe
                                ? 'bg-emerald-950/60 border-emerald-400/70 hover:bg-emerald-950/80'
                                : 'bg-slate-950 border-slate-800 hover:border-amber-400/55 hover:bg-slate-900'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-6 h-6 rounded-lg font-mono-num text-xs font-black flex items-center justify-center shrink-0 ${
                                  idx === 0
                                    ? 'bg-amber-400 text-slate-950'
                                    : idx === 1
                                      ? 'bg-slate-300 text-slate-950'
                                      : idx === 2
                                        ? 'bg-amber-700 text-white'
                                        : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs sm:text-sm font-bold text-white truncate">
                                  {entry.username}
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  Toca para ver partida récord
                                </div>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="font-mono-num text-xs sm:text-sm font-extrabold text-amber-400">
                                {entry.bestDistance.toLocaleString('es-MX')} m
                              </div>
                              <div className="font-mono-num text-[10px] text-slate-400">
                                {entry.recordIsInfinito ? '∞/100' : `${entry.bestScore0To100}/100`}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            )
          ) : (
            <>
              {issuedRecoveryCode && (
                <div
                  role="status"
                  className="p-3.5 rounded-xl bg-amber-950/70 border border-amber-400/70 space-y-1"
                >
                  <div className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4" />
                    <span>Código de recuperación (guárdalo)</span>
                  </div>
                  <p className="text-xs text-slate-200">
                    <strong
                      data-testid="recovery-code-value"
                      className="font-mono-num text-sm text-amber-300 bg-slate-950 px-2 py-0.5 rounded"
                    >
                      {issuedRecoveryCode}
                    </strong>
                  </p>
                </div>
              )}

              {pendingMigration ? (
                <div
                  data-testid="local-migration-prompt"
                  className="p-4 rounded-xl bg-slate-950 border border-sky-400/70 space-y-3"
                >
                  <div className="flex items-center gap-2 text-sky-300">
                    <GitMerge className="w-5 h-5 shrink-0" />
                    <h3 className="font-display text-sm font-extrabold text-white">
                      Progreso local detectado
                    </h3>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Encontramos progreso guardado como invitado en este navegador. ¿Cómo deseas
                    asociarlo con <strong className="text-white">{pendingMigration.profile.username}</strong>?
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-900 border border-slate-800 rounded-xl p-2.5">
                    <div>
                      <div className="text-[10px] text-slate-400">Progreso local</div>
                      <div className="font-mono-num font-bold text-amber-300">
                        {pendingMigration.guestSave.bestDistance} m · {pendingMigration.guestSave.chuchacoins} coins
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">En la cuenta</div>
                      <div className="font-mono-num font-bold text-emerald-300">
                        {pendingMigration.profile.saveData.bestDistance} m ·{' '}
                        {pendingMigration.profile.saveData.chuchacoins} coins
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      data-testid="migration-merge-btn"
                      disabled={submitting}
                      onClick={async () => {
                        setSubmitting(true);
                        await onResolveMigration('merge');
                        setSuccessMsg('Progreso local combinado sin duplicar en tu cuenta.');
                        void loadLeaderboard();
                        setSubmitting(false);
                      }}
                      className="w-full min-h-10 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                    >
                      Combinar sin duplicar (Recomendado)
                    </button>

                    <button
                      type="button"
                      data-testid="migration-use-local-btn"
                      disabled={submitting}
                      onClick={async () => {
                        setSubmitting(true);
                        await onResolveMigration('use_local');
                        setSuccessMsg('Progreso local asociado a tu cuenta.');
                        void loadLeaderboard();
                        setSubmitting(false);
                      }}
                      className="w-full min-h-10 py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs cursor-pointer"
                    >
                      Usar solo progreso local en esta cuenta
                    </button>

                    {!pendingMigration.isNewAccount && (
                      <button
                        type="button"
                        data-testid="migration-keep-remote-btn"
                        disabled={submitting}
                        onClick={async () => {
                          setSubmitting(true);
                          await onResolveMigration('keep_remote');
                          setSuccessMsg('Se cargó únicamente el progreso de tu cuenta.');
                          void loadLeaderboard();
                          setSubmitting(false);
                        }}
                        className="w-full min-h-10 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs cursor-pointer"
                      >
                        Mantener solo el progreso de la cuenta
                      </button>
                    )}
                  </div>
                </div>
              ) : profile ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <UserCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                        <div className="min-w-0">
                          <div
                            data-testid="account-active-username"
                            className="font-display text-base font-extrabold text-white truncate"
                          >
                            {profile.username}
                          </div>
                          <div className="text-xs text-slate-400 truncate">{profile.email}</div>
                        </div>
                      </div>
                      <span
                        data-testid="account-sync-status"
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 ${syncBadge.className}`}
                      >
                        {syncBadge.offline ? (
                          <CloudOff className="w-3 h-3" />
                        ) : (
                          <Cloud className="w-3 h-3" />
                        )}
                        <span>{syncBadge.label}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-center">
                      <div>
                        <div className="text-[10px] text-slate-400">Chuchacoins</div>
                        <div className="font-mono-num text-sm font-bold text-amber-400">
                          {currentSave.chuchacoins.toLocaleString('es-MX')}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Récord</div>
                        <div className="font-mono-num text-sm font-bold text-white">
                          {currentSave.bestDistance} m
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Mejor nota</div>
                        <div className="font-mono-num text-sm font-bold text-sky-400">
                          {currentSave.bestScore0To100}/100
                        </div>
                      </div>
                    </div>
                  </div>

                  {successMsg && (
                    <p className="text-xs font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 rounded-xl px-3 py-2">
                      {successMsg}
                    </p>
                  )}

                  {errorMsg && (
                    <p
                      role="alert"
                      className="text-xs font-semibold text-rose-300 bg-rose-950/60 border border-rose-500/50 rounded-xl px-3 py-2"
                    >
                      {errorMsg}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      data-testid="account-sync-now-btn"
                      disabled={submitting}
                      onClick={async () => {
                        setSubmitting(true);
                        setErrorMsg(null);
                        try {
                          const synced = await onSyncNow();
                          if (synced) {
                            setSuccessMsg('Guardado en la base de datos.');
                            void loadLeaderboard();
                          } else {
                            setErrorMsg(
                              'Sin conexión ahora. Tu partida quedó en cola para sincronizarse automáticamente.',
                            );
                          }
                        } finally {
                          setSubmitting(false);
                        }
                      }}
                      className="min-h-11 py-2.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Cloud className="w-4 h-4" />
                      <span>Guardar ahora</span>
                    </button>
                    <button
                      type="button"
                      data-testid="account-logout-btn"
                      disabled={submitting}
                      onClick={async () => {
                        setSubmitting(true);
                        await onLogout();
                        setIssuedRecoveryCode(null);
                        setSuccessMsg(null);
                        setErrorMsg(null);
                        setSubmitting(false);
                      }}
                      className="min-h-11 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Cerrar sesión</span>
                    </button>
                  </div>

                  {profile.provider === 'firebase' && onImportLegacySave && (
                    <div className="pt-2 border-t border-slate-800 space-y-2">
                      <button
                        type="button"
                        data-testid="toggle-legacy-import-btn"
                        onClick={() => setShowLegacyImport((v) => !v)}
                        className="w-full py-2 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-sky-300 cursor-pointer"
                      >
                        {showLegacyImport
                          ? 'Ocultar importación de cuenta anterior'
                          : '¿Tenías una cuenta anterior por correo? Importar progreso'}
                      </button>
                      {showLegacyImport && (
                        <form onSubmit={handleLegacyImport} className="space-y-2 p-3 rounded-xl bg-slate-950 border border-slate-800">
                          <input
                            type="text"
                            value={legacyIdentifier}
                            onChange={(e) => setLegacyIdentifier(e.target.value)}
                            placeholder="Usuario o correo anterior"
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                          />
                          <input
                            type="password"
                            value={legacyPassword}
                            onChange={(e) => setLegacyPassword(e.target.value)}
                            placeholder="Contraseña anterior"
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                          />
                          <button
                            type="submit"
                            disabled={submitting}
                            className="w-full py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-60"
                          >
                            {submitting ? 'Importando...' : 'Importar progreso a mi nube'}
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {isRestoringSession && (
                    <div
                      role="status"
                      className="p-3 rounded-xl bg-sky-950/60 border border-sky-500/40 text-xs font-semibold text-sky-200"
                    >
                      Restaurando sesión guardada...
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                    <button
                      type="button"
                      data-testid="auth-tab-login"
                      onClick={() => {
                        setTab('login');
                        setErrorMsg(null);
                        setSuccessMsg(null);
                      }}
                      className={`py-2 px-2 rounded-lg text-xs font-bold cursor-pointer ${
                        tab === 'login' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Entrar
                    </button>
                    <button
                      type="button"
                      data-testid="auth-tab-register"
                      onClick={() => {
                        setTab('register');
                        setErrorMsg(null);
                        setSuccessMsg(null);
                      }}
                      className={`py-2 px-2 rounded-lg text-xs font-bold cursor-pointer ${
                        tab === 'register'
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Crear cuenta
                    </button>
                    <button
                      type="button"
                      data-testid="auth-tab-reset"
                      onClick={() => {
                        setTab('reset');
                        setErrorMsg(null);
                        setSuccessMsg(null);
                      }}
                      className={`py-2 px-2 rounded-lg text-xs font-bold cursor-pointer ${
                        tab === 'reset' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Recuperar
                    </button>
                  </div>

                  {tab === 'login' && (
                    <form onSubmit={handleLogin} className="space-y-3">
                      <div>
                        <label htmlFor="acc-login-id" className="block text-xs font-semibold text-slate-300 mb-1">
                          Correo o usuario
                        </label>
                        <input
                          id="acc-login-id"
                          type="text"
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          placeholder="chevo@uane.edu.mx"
                          autoComplete="username"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div>
                        <label htmlFor="acc-login-pw" className="block text-xs font-semibold text-slate-300 mb-1">
                          Contraseña
                        </label>
                        <input
                          id="acc-login-pw"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••"
                          autoComplete="current-password"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full min-h-11 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        <LogIn className="w-4 h-4" />
                        <span>{submitting ? 'Ingresando...' : 'Iniciar sesión'}</span>
                      </button>
                    </form>
                  )}

                  {tab === 'register' && (
                    <form onSubmit={handleRegister} className="space-y-3">
                      <div>
                        <label htmlFor="acc-reg-email" className="block text-xs font-semibold text-slate-300 mb-1">
                          Correo electrónico
                        </label>
                        <input
                          id="acc-reg-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="nombre@uane.edu.mx"
                          autoComplete="email"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div>
                        <label htmlFor="acc-reg-user" className="block text-xs font-semibold text-slate-300 mb-1">
                          Usuario único
                        </label>
                        <input
                          id="acc-reg-user"
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="Ej. ChevoSaltillo"
                          autoComplete="username"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
                        />
                        {usernameCheck.status !== 'idle' && (
                          <p
                            data-testid="username-availability-msg"
                            className={`mt-1 text-[11px] font-semibold flex items-center gap-1 ${
                              usernameCheck.status === 'available'
                                ? 'text-emerald-400'
                                : usernameCheck.status === 'checking'
                                  ? 'text-sky-300'
                                  : 'text-rose-400'
                            }`}
                          >
                            {usernameCheck.status === 'available' && <CheckCircle2 className="w-3.5 h-3.5" />}
                            <span>{usernameCheck.message}</span>
                          </p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="acc-reg-pw" className="block text-xs font-semibold text-slate-300 mb-1">
                          Contraseña (mín. 6 caracteres)
                        </label>
                        <input
                          id="acc-reg-pw"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Mínimo 6 caracteres"
                          autoComplete="new-password"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={submitting || usernameCheck.status === 'taken'}
                        className="w-full min-h-11 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>{submitting ? 'Creando...' : 'Crear cuenta'}</span>
                      </button>
                    </form>
                  )}

                  {tab === 'reset' && (
                    <form onSubmit={handleResetPassword} className="space-y-3">
                      <div>
                        <label htmlFor="acc-reset-email" className="block text-xs font-semibold text-slate-300 mb-1">
                          Correo registrado
                        </label>
                        <input
                          id="acc-reset-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="nombre@uane.edu.mx"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div>
                        <label htmlFor="acc-reset-code" className="block text-xs font-semibold text-slate-300 mb-1">
                          Código de recuperación
                        </label>
                        <input
                          id="acc-reset-code"
                          type="text"
                          value={recoveryCode}
                          onChange={(e) => setRecoveryCode(e.target.value)}
                          placeholder="A1B2C3D4"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white uppercase font-mono-num focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div>
                        <label htmlFor="acc-reset-pw" className="block text-xs font-semibold text-slate-300 mb-1">
                          Nueva contraseña
                        </label>
                        <input
                          id="acc-reset-pw"
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Mínimo 6 caracteres"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full min-h-11 py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        <KeyRound className="w-4 h-4" />
                        <span>{submitting ? 'Actualizando...' : 'Restablecer'}</span>
                      </button>
                    </form>
                  )}

                  {errorMsg && (
                    <p
                      role="alert"
                      className="text-xs font-semibold text-rose-300 bg-rose-950/60 border border-rose-500/50 rounded-xl px-3 py-2"
                    >
                      {errorMsg}
                    </p>
                  )}

                  {successMsg && (
                    <p
                      role="status"
                      className="text-xs font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-500/50 rounded-xl px-3 py-2"
                    >
                      {successMsg}
                    </p>
                  )}

                  <div className="pt-2 border-t border-slate-800 space-y-2">
                    {googleEnabled ? (
                      <button
                        type="button"
                        data-testid="google-signin-btn"
                        disabled={submitting}
                        onClick={handleGoogleSignIn}
                        className="w-full min-h-11 py-2.5 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 shadow cursor-pointer disabled:opacity-60"
                      >
                        <Cloud className="w-4 h-4 text-sky-600" />
                        <span>Continuar con Google (Nube permanente)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="w-full min-h-10 py-2 px-3 rounded-xl bg-slate-800/70 border border-slate-700 text-slate-400 text-xs font-bold flex items-center justify-center gap-2 cursor-not-allowed"
                      >
                        <ShieldAlert className="w-4 h-4 text-slate-400" />
                        <span>Google (requiere Firebase Auth)</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
