import { useCallback, useEffect, useRef, useState } from 'react';
import { AccountModal, type PendingLocalMigration } from './components/AccountModal';
import { BuildOverlay } from './components/BuildOverlay';
import { CollectionModal } from './components/CollectionModal';
import { GameHUD } from './components/GameHUD';
import { GuestExitPromptModal } from './components/GuestExitPromptModal';
import { LoadingScreen } from './components/LoadingScreen';
import { GameOverModal, PauseModal } from './components/OverlayModals';
import { ScenariosModal } from './components/ScenariosModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { TitleMenu } from './components/TitleMenu';
import { UpdateIntroModal } from './components/UpdateIntroModal';
import { VestidorOverlay } from './components/VestidorOverlay';
import { AudioManager } from './game/AudioManager';
import { AuthClient } from './game/AuthClient';
import { GameEngine, type InitialBoostHudState } from './game/GameEngine';
import {
  CHARGY_DURATION,
  EL_100_DURATION,
  EXAMEN_DURATION,
  EXTRA_DURATION_SECONDS,
  INITIAL_BOOST_WINDOW_SECONDS,
  MAGNET_DURATION,
  SCENARIOS_CATALOG,
  type LocalMigrationChoice,
  buildBestRunRecordFromStats,
  dismissVestidorBadge,
  evaluateUnlockedPhrases,
  evaluateUnlockedPrintedStickers,
  getActiveSkinForSave,
  getMapAvailabilityStatus,
  getNextBuildableZoneId,
  getPendingUpdateAnnouncement,
  getUnlockedStickerPhraseIds,
  hasMeaningfulSaveProgress,
  mergeSaveProgress,
  pickWinningBestRunRecord,
  purchaseBuildingStage,
  purchaseInitialSpeedBoost,
  reconcileLocalMigrationChoice,
} from './game/rules';
import { SaveManager, createDefaultSave, type PendingSyncItem } from './game/SaveManager';
import { SkinManager } from './game/SkinManager';
import { resolveStartupSessionDecision } from './game/sessionRestoration';
import type {
  AccountProfile,
  ActivePowerUpState,
  GameState,
  MenuModal,
  QualityMode,
  RunStats,
  SaveData,
  ScenarioId,
  SkinId,
  SyncStatus,
} from './game/types';

function makeSyncId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sync_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const audioRef = useRef<AudioManager | null>(null);
  const buildAnimTimerRef = useRef<number | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const retryTimerRef = useRef<number | null>(null);
  const retryAttemptRef = useRef<number>(0);
  const dirtySyncRef = useRef<boolean>(false);
  const upgradeLockRef = useRef<boolean>(false);
  const guestPromptShownRef = useRef<boolean>(false);

  const [save, setSave] = useState<SaveData>(() => SaveManager.load());
  const saveRef = useRef<SaveData>(save);

  const [isLoadingSplash, setIsLoadingSplash] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') !== '1' && params.get('skipLoading') !== '1';
  });

  const [accountProfile, setAccountProfile] = useState<AccountProfile | null>(() => {
    const owner = SaveManager.getActiveOwner();
    const cached = SaveManager.loadAccountCache();
    if (owner && cached && cached.id === owner) {
      return {
        id: cached.id,
        email: cached.email,
        username: cached.username,
        updatedAt: cached.updatedAt,
        revision: cached.revision,
        provider: cached.provider,
        saveData: save,
      };
    }
    return null;
  });
  const accountProfileRef = useRef<AccountProfile | null>(accountProfile);
  const [isRestoringSession, setIsRestoringSession] = useState<boolean>(true);
  const [googleEnabled, setGoogleEnabled] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    accountProfile ? 'syncing' : 'idle',
  );
  const [pendingMigration, setPendingMigration] = useState<PendingLocalMigration | null>(null);
  const [accountInitialTab, setAccountInitialTab] = useState<'login' | 'register' | 'reset'>('login');
  const [showGuestExitModal, setShowGuestExitModal] = useState(false);

  const [gameState, setGameState] = useState<GameState>('title');
  const [menuModal, setMenuModal] = useState<MenuModal>('none');
  const [accountInitialMode, setAccountInitialMode] = useState<'leaderboard' | 'account'>('leaderboard');
  const [viewedScenarioId, setViewedScenarioId] = useState<ScenarioId>(() => save.selectedScenario);
  const viewedScenarioRef = useRef<ScenarioId>(save.selectedScenario);
  const [previewSkinId, setPreviewSkinId] = useState<SkinId>(() => getActiveSkinForSave(save));
  const [hudDistance, setHudDistance] = useState(0);
  const [hudCoins, setHudCoins] = useState(0);
  const [powerUps, setPowerUps] = useState<ActivePowerUpState>({
    slots: [],
    powerBankRemaining: 0,
    powerBankDuration: CHARGY_DURATION,
    magnetRemaining: 0,
    magnetDuration: MAGNET_DURATION,
    examenRemaining: 0,
    examenDuration: EXAMEN_DURATION,
    el100Remaining: 0,
    el100Duration: EL_100_DURATION,
    extraRemaining: 0,
    extraDuration: EXTRA_DURATION_SECONDS,
  });
  const [boostInfo, setBoostInfo] = useState<InitialBoostHudState>({
    windowRemaining: INITIAL_BOOST_WINDOW_SECONDS,
    used: false,
    boostActive: false,
  });
  const [lastRunStats, setLastRunStats] = useState<RunStats | null>(null);

  const [buildZoneId, setBuildZoneId] = useState<ScenarioId>(() => save.selectedScenario);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [isAnimatingBuild, setIsAnimatingBuild] = useState(false);
  const [zoneCompleteUnlockedZoneId, setZoneCompleteUnlockedZoneId] = useState<ScenarioId | null>(
    null,
  );

  const applySaveToEngine = useCallback((nextSave: SaveData, resetViewedToSelected = false) => {
    const activeSkin = getActiveSkinForSave(nextSave);
    setPreviewSkinId(activeSkin);
    engineRef.current?.setSkin(activeSkin, false);
    engineRef.current?.setScenario(nextSave.selectedScenario);
    engineRef.current?.setBuildingStages(nextSave.buildingStages);
    engineRef.current?.setSkipBuildAnimations(nextSave.skipBuildAnimations);
    engineRef.current?.setLateralGallopEnabled(nextSave.lateralGallopEnabled !== false);
    engineRef.current?.setProgressData(nextSave.bestDistance, nextSave.unlockedScenarios);
    engineRef.current?.setQualityMode(nextSave.qualityMode);
    audioRef.current?.configure(nextSave.musicEnabled, nextSave.sfxEnabled, nextSave.masterVolume);
    if (resetViewedToSelected) {
      viewedScenarioRef.current = nextSave.selectedScenario;
      setViewedScenarioId(nextSave.selectedScenario);
      engineRef.current?.setTitlePreviewMap(nextSave.selectedScenario);
    }
  }, []);

  const performCloudSync = useCallback(
    async (
      targetSave: SaveData,
      mode: 'merge' | 'replace' = 'merge',
      legacyMigratedFrom?: string,
    ): Promise<boolean> => {
      const profile = accountProfileRef.current;
      if (!profile) return false;

      const existingQueue = SaveManager.loadPendingSync();
      const syncId =
        existingQueue && existingQueue.ownerId === profile.id && existingQueue.mode === mode
          ? existingQueue.syncId
          : makeSyncId();

      const item: PendingSyncItem = {
        ownerId: profile.id,
        syncId,
        mode,
        saveData: targetSave,
        queuedAt: new Date().toISOString(),
      };
      SaveManager.savePendingSync(item);
      setSyncStatus('syncing');

      const res = await AuthClient.saveProfile(targetSave, {
        syncId,
        mode,
        profile,
        legacyMigratedFrom,
      });
      if (res.ok) {
        retryAttemptRef.current = 0;
        dirtySyncRef.current = false;
        const latestQueue = SaveManager.loadPendingSync();
        if (!latestQueue || latestQueue.syncId === syncId) {
          SaveManager.savePendingSync(null);
        }
        accountProfileRef.current = res.profile;
        setAccountProfile(res.profile);
        SaveManager.saveAccountCache({
          id: res.profile.id,
          email: res.profile.email,
          username: res.profile.username,
          updatedAt: res.profile.updatedAt,
          revision: res.profile.revision,
          provider: res.profile.provider ?? 'server',
        });
        SaveManager.saveOwnerBackup(res.profile.id, res.profile.saveData);
        setSyncStatus('synced');
        return true;
      }

      if (res.offline || res.status >= 500) {
        setSyncStatus('offline_queued');
        if (retryTimerRef.current !== null) {
          window.clearTimeout(retryTimerRef.current);
        }
        const delayMs = Math.min(30000, 2000 * Math.pow(2, retryAttemptRef.current));
        retryAttemptRef.current = Math.min(4, retryAttemptRef.current + 1);
        retryTimerRef.current = window.setTimeout(() => {
          retryTimerRef.current = null;
          const queued = SaveManager.loadPendingSync();
          if (queued && accountProfileRef.current?.id === queued.ownerId) {
            void performCloudSync(queued.saveData, queued.mode);
          }
        }, delayMs);
        return false;
      }

      setSyncStatus('error');
      return false;
    },
    [],
  );

  const scheduleCloudSync = useCallback(
    (nextSave: SaveData) => {
      if (!accountProfileRef.current) return;
      dirtySyncRef.current = true;
      const queued: PendingSyncItem = {
        ownerId: accountProfileRef.current.id,
        syncId: makeSyncId(),
        mode: 'merge',
        saveData: nextSave,
        queuedAt: new Date().toISOString(),
      };
      SaveManager.savePendingSync(queued);

      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
      syncTimerRef.current = window.setTimeout(() => {
        syncTimerRef.current = null;
        void performCloudSync(saveRef.current, 'merge');
      }, 350);
    },
    [performCloudSync],
  );

  const updateSave = useCallback(
    (updater: (prev: SaveData) => SaveData) => {
      setSave((prev) => {
        const draft = updater(prev);
        const next: SaveData = {
          ...draft,
          unlockedPhrases: evaluateUnlockedPhrases(draft),
          unlockedPrintedStickers: evaluateUnlockedPrintedStickers(draft),
          updatedAt: new Date().toISOString(),
        };
        saveRef.current = next;
        SaveManager.save(next);
        if (!accountProfileRef.current) {
          SaveManager.saveGuestBackup(next);
        } else {
          scheduleCloudSync(next);
        }
        return next;
      });
    },
    [scheduleCloudSync],
  );

  const handleConfirmUpdateAnnouncement = useCallback(
    (version: string) => {
      audioRef.current?.playClick();
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      const confirmed = SaveManager.confirmUpdate(saveRef.current, version);
      const next: SaveData = {
        ...confirmed,
        unlockedPhrases: evaluateUnlockedPhrases(confirmed),
        unlockedPrintedStickers: evaluateUnlockedPrintedStickers(confirmed),
      };
      saveRef.current = next;
      setSave(next);
      SaveManager.save(next);
      if (!accountProfileRef.current) {
        SaveManager.saveGuestBackup(next);
      } else {
        void performCloudSync(next, 'merge');
      }
    },
    [performCloudSync],
  );

  const finalizeAccountActivation = useCallback(
    (
      profile: AccountProfile,
      resolvedSave: SaveData,
      syncMode: 'merge' | 'replace' | null,
    ) => {
      const normalized: SaveData = {
        ...resolvedSave,
        unlockedPhrases: evaluateUnlockedPhrases(resolvedSave),
        unlockedPrintedStickers: evaluateUnlockedPrintedStickers(resolvedSave),
      };
      accountProfileRef.current = profile;
      setAccountProfile(profile);
      SaveManager.setActiveOwner(profile.id);
      SaveManager.saveAccountCache({
        id: profile.id,
        email: profile.email,
        username: profile.username,
        updatedAt: profile.updatedAt,
        revision: profile.revision,
        provider: profile.provider ?? 'server',
      });
      const saved = SaveManager.replaceActiveSave(normalized);
      SaveManager.saveOwnerBackup(profile.id, saved);
      saveRef.current = saved;
      setSave(saved);
      applySaveToEngine(saved, true);

      const pendingQueue = SaveManager.loadPendingSync();
      if (pendingQueue && pendingQueue.ownerId !== profile.id) {
        SaveManager.savePendingSync(null);
      }

      if (syncMode) {
        void performCloudSync(saved, syncMode);
      } else if (pendingQueue && pendingQueue.ownerId === profile.id) {
        const mergedPending = mergeSaveProgress(pendingQueue.saveData, saved);
        const stamped = SaveManager.replaceActiveSave(mergedPending);
        saveRef.current = stamped;
        setSave(stamped);
        applySaveToEngine(stamped, true);
        void performCloudSync(stamped, pendingQueue.mode);
      } else {
        setSyncStatus('synced');
      }
    },
    [applySaveToEngine, performCloudSync],
  );

  const applyAuthenticatedProfile = useCallback(
    (profile: AccountProfile, options?: { fromInteractiveAuth?: boolean; isNewAccount?: boolean }) => {
      const prevOwner = SaveManager.getActiveOwner();
      const fromInteractive = Boolean(options?.fromInteractiveAuth);
      const isNewAccount = Boolean(options?.isNewAccount);

      // Same authenticated user restoring session across reload or server restart
      if (prevOwner === profile.id) {
        const pending = SaveManager.loadPendingSync();
        const ownerBackup = SaveManager.loadOwnerBackup(profile.id);
        let localSource = saveRef.current;
        if (ownerBackup) {
          localSource = mergeSaveProgress(localSource, ownerBackup);
        }
        if (pending && pending.ownerId === profile.id) {
          localSource = mergeSaveProgress(localSource, pending.saveData);
        }
        const merged = mergeSaveProgress(localSource, profile.saveData);
        const shouldSync = Boolean(
          (pending && pending.ownerId === profile.id) ||
            merged.bestDistance > profile.saveData.bestDistance ||
            merged.chuchacoins > profile.saveData.chuchacoins ||
            merged.totalRuns > profile.saveData.totalRuns,
        );
        finalizeAccountActivation(profile, merged, shouldSync ? 'merge' : null);
        return;
      }

      // Guest -> Authenticated account: stash guest save separately and prevent unprompted leakage
      if (prevOwner === null) {
        const guestSave = saveRef.current;
        const guestHasProgress = hasMeaningfulSaveProgress(guestSave);
        if (guestHasProgress) {
          SaveManager.saveGuestBackup(guestSave);
        }

        const ownerBackup = SaveManager.loadOwnerBackup(profile.id);
        const remotePlusBackup = ownerBackup
          ? mergeSaveProgress(ownerBackup, profile.saveData)
          : profile.saveData;

        if (fromInteractive && guestHasProgress) {
          setPendingMigration({
            profile: { ...profile, saveData: remotePlusBackup },
            guestSave,
            isNewAccount,
          });
          // Apply remote account cleanly until player picks migration resolution
          finalizeAccountActivation(profile, remotePlusBackup, null);
          return;
        }

        finalizeAccountActivation(
          profile,
          remotePlusBackup,
          ownerBackup && ownerBackup.bestDistance > profile.saveData.bestDistance ? 'merge' : null,
        );
        return;
      }

      // Switching from Account A -> Account B: strict isolation, never inherit Account A's save
      const ownerBBackup = SaveManager.loadOwnerBackup(profile.id);
      const targetSave = ownerBBackup
        ? mergeSaveProgress(ownerBBackup, profile.saveData)
        : profile.saveData;
      finalizeAccountActivation(profile, targetSave, null);
    },
    [finalizeAccountActivation],
  );

  const handleImportLegacySave = useCallback(
    async (legacySave: SaveData, legacyEmail: string) => {
      const profile = accountProfileRef.current;
      if (!profile) return;
      const merged = mergeSaveProgress(saveRef.current, legacySave);
      const normalized: SaveData = {
        ...merged,
        unlockedPhrases: evaluateUnlockedPhrases(merged),
        unlockedPrintedStickers: evaluateUnlockedPrintedStickers(merged),
        updatedAt: new Date().toISOString(),
      };
      const saved = SaveManager.replaceActiveSave(normalized);
      SaveManager.saveOwnerBackup(profile.id, saved);
      saveRef.current = saved;
      setSave(saved);
      applySaveToEngine(saved, true);
      await performCloudSync(saved, 'merge', legacyEmail);
    },
    [applySaveToEngine, performCloudSync],
  );

  const handleResolveMigration = useCallback(
    async (choice: LocalMigrationChoice) => {
      if (!pendingMigration) return;
      const { profile, guestSave } = pendingMigration;
      const resolved = reconcileLocalMigrationChoice(guestSave, profile.saveData, choice);
      if (choice === 'merge' || choice === 'use_local') {
        SaveManager.clearGuestBackup();
      }
      setPendingMigration(null);
      finalizeAccountActivation(
        profile,
        resolved,
        choice === 'keep_remote' ? null : choice === 'use_local' ? 'replace' : 'merge',
      );
    },
    [finalizeAccountActivation, pendingMigration],
  );

  const handleLogout = useCallback(async () => {
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    SaveManager.savePendingSync(null);
    dirtySyncRef.current = false;
    setSyncStatus('idle');
    setPendingMigration(null);

    await AuthClient.logout();
    accountProfileRef.current = null;
    setAccountProfile(null);
    SaveManager.setActiveOwner(null);
    SaveManager.saveAccountCache(null);

    const restoredGuest = SaveManager.loadGuestBackup() ?? createDefaultSave();
    const savedGuest = SaveManager.replaceActiveSave(restoredGuest);
    saveRef.current = savedGuest;
    setSave(savedGuest);
    applySaveToEngine(savedGuest, true);
  }, [applySaveToEngine]);

  const handlePrevMap = useCallback(() => {
    const idx = Math.max(
      0,
      SCENARIOS_CATALOG.findIndex((s) => s.id === viewedScenarioRef.current),
    );
    if (idx <= 0) return;
    audioRef.current?.playClick();
    const nextIdx = idx - 1;
    const nextId = SCENARIOS_CATALOG[nextIdx].id;
    viewedScenarioRef.current = nextId;
    setViewedScenarioId(nextId);
    engineRef.current?.setTitlePreviewMap(nextId);
    if (saveRef.current.unlockedScenarios.includes(nextId)) {
      updateSave((prev) => ({ ...prev, selectedScenario: nextId }));
      engineRef.current?.setScenario(nextId);
    }
  }, [updateSave]);

  const handleNextMap = useCallback(() => {
    const idx = Math.max(
      0,
      SCENARIOS_CATALOG.findIndex((s) => s.id === viewedScenarioRef.current),
    );
    if (idx >= SCENARIOS_CATALOG.length - 1) return;
    audioRef.current?.playClick();
    const nextIdx = idx + 1;
    const nextId = SCENARIOS_CATALOG[nextIdx].id;
    viewedScenarioRef.current = nextId;
    setViewedScenarioId(nextId);
    engineRef.current?.setTitlePreviewMap(nextId);
    if (saveRef.current.unlockedScenarios.includes(nextId)) {
      updateSave((prev) => ({ ...prev, selectedScenario: nextId }));
      engineRef.current?.setScenario(nextId);
    }
  }, [updateSave]);

  const handleOpenVestidor = useCallback(() => {
    audioRef.current?.playClick();
    setMenuModal('none');
    setShowGuestExitModal(false);
    setLastRunStats(null);
    updateSave((prev) => dismissVestidorBadge(prev));
    const activeSkin = getActiveSkinForSave(saveRef.current);
    setPreviewSkinId(activeSkin);
    engineRef.current?.setSkin(activeSkin, false);
    engineRef.current?.enterVestidor();
  }, [updateSave]);

  const handleOpenCollection = useCallback(() => {
    audioRef.current?.playClick();
    setMenuModal('none');
    setShowGuestExitModal(false);
    setLastRunStats(null);
    const activeSkin = getActiveSkinForSave(saveRef.current);
    engineRef.current?.setSkin(activeSkin, false);
    engineRef.current?.enterCollection();
  }, []);

  const handleOpenShop = useCallback(() => {
    audioRef.current?.playClick();
    setMenuModal('none');
    setShowGuestExitModal(false);
    setLastRunStats(null);
    const activeSkin = getActiveSkinForSave(saveRef.current);
    engineRef.current?.setSkin(activeSkin, false);
    engineRef.current?.enterShop();
  }, []);

  const handleOpenSettings = useCallback(() => {
    audioRef.current?.playClick();
    setMenuModal('none');
    setShowGuestExitModal(false);
    setLastRunStats(null);
    engineRef.current?.enterSettings();
  }, []);

  const handleStartGame = useCallback(() => {
    const activeMap =
      gameState === 'title' ? viewedScenarioRef.current : saveRef.current.selectedScenario;
    const mapStatus = getMapAvailabilityStatus(activeMap, saveRef.current);
    if (!mapStatus.canPlay) {
      return;
    }
    audioRef.current?.playClick();
    setMenuModal('none');
    setShowGuestExitModal(false);
    setLastRunStats(null);
    setHudDistance(0);
    setHudCoins(0);
    setBoostInfo({
      windowRemaining: INITIAL_BOOST_WINDOW_SECONDS,
      used: false,
      boostActive: false,
    });
    engineRef.current?.setScenario(activeMap);
    const activeSkin = getActiveSkinForSave(saveRef.current);
    engineRef.current?.setSkin(activeSkin, false);
    engineRef.current?.startNewRun(false);
  }, [gameState]);

  const handleActivateInitialBoost = useCallback(() => {
    if (gameState !== 'playing') return false;
    const result = purchaseInitialSpeedBoost(
      saveRef.current,
      boostInfo.used,
      boostInfo.windowRemaining,
    );
    if (!result.success) return false;
    const activated = engineRef.current?.activateInitialBoost() ?? false;
    if (!activated) return false;
    updateSave((prev) => {
      const checked = purchaseInitialSpeedBoost(prev, false, 1);
      return checked.success ? checked.save : prev;
    });
    return true;
  }, [boostInfo.used, boostInfo.windowRemaining, gameState, updateSave]);

  const handleReturnToTitle = useCallback(
    (allowGuestWarning = true) => {
      if (buildAnimTimerRef.current !== null) {
        window.clearTimeout(buildAnimTimerRef.current);
        buildAnimTimerRef.current = null;
      }
      setIsAnimatingBuild(false);
      setZoneCompleteUnlockedZoneId(null);
      audioRef.current?.playClick();
      setLastRunStats(null);
      const activeSkin = getActiveSkinForSave(saveRef.current);
      setPreviewSkinId(activeSkin);
      engineRef.current?.setSkin(activeSkin, false);
      engineRef.current?.returnToTitle();
      const targetView = saveRef.current.selectedScenario;
      viewedScenarioRef.current = targetView;
      setViewedScenarioId(targetView);
      engineRef.current?.setTitlePreviewMap(targetView);

      if (
        allowGuestWarning &&
        !accountProfileRef.current &&
        hasMeaningfulSaveProgress(saveRef.current) &&
        !guestPromptShownRef.current
      ) {
        guestPromptShownRef.current = true;
        setShowGuestExitModal(true);
      }
    },
    [],
  );

  const handleOpenConstruir = useCallback(
    (zoneOverride?: ScenarioId) => {
      const candidate =
        zoneOverride ??
        (gameState === 'title' ? viewedScenarioRef.current : saveRef.current.selectedScenario);
      const status = getMapAvailabilityStatus(candidate, saveRef.current);
      if (!status.canBuild) {
        return;
      }
      audioRef.current?.playClick();
      setMenuModal('none');
      setShowGuestExitModal(false);
      setLastRunStats(null);
      setZoneCompleteUnlockedZoneId(null);
      setBuildZoneId(candidate);
      setSelectedBuildingId(null);
      engineRef.current?.enterConstruir(candidate, saveRef.current.buildingStages, null, false);
    },
    [gameState],
  );

  const handleSelectBuilding = useCallback((buildingId: string | null) => {
    audioRef.current?.playClick();
    setSelectedBuildingId(buildingId);
    engineRef.current?.selectBuildingInConstruir(buildingId);
  }, []);

  const handleSkipBuildAnimation = useCallback(() => {
    if (buildAnimTimerRef.current !== null) {
      window.clearTimeout(buildAnimTimerRef.current);
      buildAnimTimerRef.current = null;
    }
    setIsAnimatingBuild(false);
    engineRef.current?.skipBuildingAnim();
  }, []);

  const handleToggleSkipPreference = useCallback(() => {
    audioRef.current?.playClick();
    updateSave((prev) => {
      const nextSkip = !prev.skipBuildAnimations;
      engineRef.current?.setSkipBuildAnimations(nextSkip);
      return {
        ...prev,
        skipBuildAnimations: nextSkip,
      };
    });
  }, [updateSave]);

  const handleUpgradeBuilding = useCallback(
    (zoneId: ScenarioId, buildingId: string) => {
      if (upgradeLockRef.current) return;
      upgradeLockRef.current = true;
      try {
        const current = saveRef.current;
        const result = purchaseBuildingStage(current, zoneId, buildingId);
        if (!result.success) return;

        setSelectedBuildingId(buildingId);

        const updatedSave: SaveData = {
          ...result.save,
          unlockedPhrases: evaluateUnlockedPhrases(result.save),
          unlockedPrintedStickers: evaluateUnlockedPrintedStickers(result.save),
          updatedAt: new Date().toISOString(),
        };
        saveRef.current = updatedSave;
        setSave(updatedSave);
        SaveManager.save(updatedSave);
        if (!accountProfileRef.current) {
          SaveManager.saveGuestBackup(updatedSave);
        } else {
          scheduleCloudSync(updatedSave);
        }
        engineRef.current?.setBuildingStages(updatedSave.buildingStages);
        engineRef.current?.setProgressData(updatedSave.bestDistance, updatedSave.unlockedScenarios);

        audioRef.current?.playUnlockOrBuy();

        if (result.completedZone) {
          setZoneCompleteUnlockedZoneId(result.unlockedNextScenario);
        }

        const durationSec = current.skipBuildAnimations
          ? 0.2
          : result.completedZone
            ? 3.4
            : result.completedBuilding
              ? 2.8
              : 1.9;

        engineRef.current?.triggerBuildingUpgradeAnim(
          zoneId,
          buildingId,
          result.newStage,
          updatedSave.buildingStages,
          durationSec,
          result.completedZone,
        );

        if (!current.skipBuildAnimations) {
          setIsAnimatingBuild(true);
          if (buildAnimTimerRef.current !== null) {
            window.clearTimeout(buildAnimTimerRef.current);
          }
          buildAnimTimerRef.current = window.setTimeout(() => {
            setIsAnimatingBuild(false);
            buildAnimTimerRef.current = null;
          }, durationSec * 1000);
        } else {
          engineRef.current?.skipBuildingAnim();
          setIsAnimatingBuild(false);
        }
      } finally {
        upgradeLockRef.current = false;
      }
    },
    [scheduleCloudSync],
  );

  const handleToggleAudioBoth = useCallback(() => {
    updateSave((prev) => {
      const anyOn = prev.musicEnabled || prev.sfxEnabled;
      const next = !anyOn;
      audioRef.current?.configure(next, next, prev.masterVolume);
      if (next) audioRef.current?.playClick();
      return { ...prev, musicEnabled: next, sfxEnabled: next };
    });
  }, [updateSave]);

  const handleToggleMusic = useCallback(() => {
    updateSave((prev) => {
      const nextMusic = !prev.musicEnabled;
      audioRef.current?.configure(nextMusic, prev.sfxEnabled, prev.masterVolume);
      audioRef.current?.playClick();
      return { ...prev, musicEnabled: nextMusic };
    });
  }, [updateSave]);

  const handleToggleSfx = useCallback(() => {
    updateSave((prev) => {
      const nextSfx = !prev.sfxEnabled;
      audioRef.current?.configure(prev.musicEnabled, nextSfx, prev.masterVolume);
      if (nextSfx) audioRef.current?.playClick();
      return { ...prev, sfxEnabled: nextSfx };
    });
  }, [updateSave]);

  const handleVolumeChange = useCallback(
    (vol: number) => {
      updateSave((prev) => {
        audioRef.current?.configure(prev.musicEnabled, prev.sfxEnabled, vol);
        return { ...prev, masterVolume: vol };
      });
    },
    [updateSave],
  );

  const handleQualityModeChange = useCallback(
    (mode: QualityMode) => {
      audioRef.current?.playClick();
      engineRef.current?.setQualityMode(mode);
      updateSave((prev) => ({ ...prev, qualityMode: mode }));
    },
    [updateSave],
  );

  const handleToggleLateralGallop = useCallback(() => {
    audioRef.current?.playClick();
    updateSave((prev) => {
      const nextEnabled = prev.lateralGallopEnabled === false;
      engineRef.current?.setLateralGallopEnabled(nextEnabled);
      return { ...prev, lateralGallopEnabled: nextEnabled };
    });
  }, [updateSave]);

  const handleSelectOrBuyItem = useCallback(
    (skinId: SkinId) => {
      const prev = saveRef.current;
      const wasUnlocked = prev.unlockedSkins.includes(skinId);
      const nextBody = SkinManager.tryBuyOrEquip(prev, skinId);
      const next: SaveData = {
        ...nextBody,
        unlockedPhrases: evaluateUnlockedPhrases(nextBody),
        unlockedPrintedStickers: evaluateUnlockedPrintedStickers(nextBody),
        updatedAt: new Date().toISOString(),
      };
      saveRef.current = next;
      setSave(next);
      SaveManager.save(next);
      if (!accountProfileRef.current) {
        SaveManager.saveGuestBackup(next);
      } else {
        scheduleCloudSync(next);
      }

      const equipped = getActiveSkinForSave(next);
      setPreviewSkinId(equipped);
      engineRef.current?.setSkin(equipped, true);
      if (!wasUnlocked && next.unlockedSkins.includes(skinId)) {
        audioRef.current?.playUnlockOrBuy();
      } else {
        audioRef.current?.playClick();
      }
    },
    [scheduleCloudSync],
  );

  const handleSelectScenario = useCallback(
    (scenarioId: ScenarioId) => {
      audioRef.current?.playClick();
      updateSave((prev) => {
        if (!prev.unlockedScenarios.includes(scenarioId)) return prev;
        viewedScenarioRef.current = scenarioId;
        setViewedScenarioId(scenarioId);
        engineRef.current?.setScenario(scenarioId);
        engineRef.current?.setTitlePreviewMap(scenarioId);
        return { ...prev, selectedScenario: scenarioId };
      });
    },
    [updateSave],
  );

  const handleClaimChallenge = useCallback(
    (challengeId: string, reward: number) => {
      if (saveRef.current.claimedMilestones.includes(challengeId)) return;
      audioRef.current?.playUnlockOrBuy();
      engineRef.current?.triggerShopCelebrate();
      updateSave((prev) => {
        if (prev.claimedMilestones.includes(challengeId)) return prev;
        return {
          ...prev,
          chuchacoins: prev.chuchacoins + reward,
          claimedMilestones: [...prev.claimedMilestones, challengeId],
        };
      });
    },
    [updateSave],
  );

  // Restore Firebase/SQLite session & providers cleanly: NEVER downgrade to Guest or overwrite chevo_rush_save_v5 on transient/5xx/in-flight errors
  useEffect(() => {
    let active = true;
    void (async () => {
      setIsRestoringSession(true);
      const [providers, restored] = await Promise.all([
        AuthClient.fetchProviders(),
        AuthClient.restoreSession(),
      ]);
      if (!active) return;
      setGoogleEnabled(Boolean(providers.googleEnabled));

      const decision = resolveStartupSessionDecision({
        restoreResult: restored,
        activeOwner: SaveManager.getActiveOwner(),
        cachedProfile: SaveManager.loadAccountCache(),
        currentLocalSave: saveRef.current,
        guestBackup: SaveManager.loadGuestBackup(),
      });

      if (decision.action === 'apply_authenticated') {
        applyAuthenticatedProfile(decision.profile, { fromInteractiveAuth: false });
      } else if (decision.action === 'preserve_cached_on_transient') {
        // Keep activeOwner and chevo_rush_save_v5 100% untouched; keep cached profile & queue retry
        if (decision.profile) {
          accountProfileRef.current = decision.profile;
          setAccountProfile(decision.profile);
          dirtySyncRef.current = true;
          setSyncStatus('offline_queued');
        }
      } else if (decision.action === 'clear_unauthenticated_to_guest') {
        if (decision.stashedOwnerId && decision.stashedOwnerSave) {
          SaveManager.saveOwnerBackup(decision.stashedOwnerId, decision.stashedOwnerSave);
        }
        accountProfileRef.current = null;
        setAccountProfile(null);
        SaveManager.setActiveOwner(null);
        SaveManager.saveAccountCache(null);
        setSyncStatus('idle');
        const savedGuest = SaveManager.replaceActiveSave(decision.nextGuestSave);
        saveRef.current = savedGuest;
        setSave(savedGuest);
        applySaveToEngine(savedGuest, true);
      }

      setIsRestoringSession(false);
    })();
    return () => {
      active = false;
    };
  }, [applyAuthenticatedProfile, applySaveToEngine]);

  // Periodic background auto-save & automatic reconnect queue flush
  useEffect(() => {
    const onOnline = () => {
      const queued = SaveManager.loadPendingSync();
      if (queued && accountProfileRef.current?.id === queued.ownerId) {
        void performCloudSync(queued.saveData, queued.mode);
      } else if (accountProfileRef.current && dirtySyncRef.current) {
        void performCloudSync(saveRef.current, 'merge');
      }
    };
    window.addEventListener('online', onOnline);
    const interval = window.setInterval(() => {
      if (!accountProfileRef.current || !dirtySyncRef.current) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      void performCloudSync(saveRef.current, 'merge');
    }, 15000);
    return () => {
      window.removeEventListener('online', onOnline);
      window.clearInterval(interval);
    };
  }, [performCloudSync]);

  // Mount Three.js engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    document.body.dataset.state = 'title';
    const initialSave = saveRef.current;
    const audio = new AudioManager();
    audio.configure(initialSave.musicEnabled, initialSave.sfxEnabled, initialSave.masterVolume);
    audio.setTrack('lobby');
    audioRef.current = audio;

    const unlockAudio = () => audio.unlockFromGesture();
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio);

    const engine = new GameEngine(
      container,
      getActiveSkinForSave(initialSave),
      initialSave.selectedScenario,
      initialSave.unlockedScenarios,
      initialSave.bestDistance,
      initialSave.qualityMode,
      audio,
      {
        onHudTick: (distance, runCoins, activePowerUps, nextBoostInfo) => {
          setHudDistance(distance);
          setHudCoins(runCoins);
          setPowerUps(activePowerUps);
          if (nextBoostInfo) {
            setBoostInfo(nextBoostInfo);
          }
        },
        onStateChange: (nextState) => {
          setGameState(nextState);
        },
        onBuildingSelected: (buildingId) => {
          setSelectedBuildingId(buildingId);
        },
        onTouchChevo: () => {
          audioRef.current?.playClick();
          setMenuModal('none');
          setLastRunStats(null);
          updateSave((prev) => dismissVestidorBadge(prev));
          const activeSkin = getActiveSkinForSave(saveRef.current);
          setPreviewSkinId(activeSkin);
          engine.setSkin(activeSkin, false);
          engine.enterVestidor();
        },
        onGameOver: (stats) => {
          const prevSave = saveRef.current;
          const wasUnlocked = (prevSave.unlockedStickers ?? []).includes(stats.stickerId);
          const enrichedStats: RunStats = {
            ...stats,
            isNewSticker: !wasUnlocked,
          };
          updateSave((prev) => {
            const nextBest = Math.max(prev.bestDistance, stats.distance);
            const nextBestScore = Math.max(prev.bestScore0To100, stats.score0To100);
            const candidateRecord =
              stats.distance > prev.bestDistance ||
              (stats.distance > 0 &&
                stats.distance === prev.bestDistance &&
                (!prev.bestRunRecord || stats.score0To100 >= prev.bestRunRecord.score0To100))
                ? buildBestRunRecordFromStats(stats)
                : undefined;
            const nextBestRunRecord = pickWinningBestRunRecord(
              prev.bestRunRecord,
              candidateRecord,
              nextBest,
            );
            const nextStickers = Array.from(
              new Set([...(prev.unlockedStickers ?? []), stats.stickerId]),
            );
            const nextStickerPhrases = Array.from(
              new Set([
                ...(prev.unlockedStickerPhrases ?? []),
                ...getUnlockedStickerPhraseIds(nextStickers),
              ]),
            );
            engine.setProgressData(nextBest, prev.unlockedScenarios);
            return {
              ...prev,
              chuchacoins: prev.chuchacoins + stats.totalCoinsEarned,
              bestDistance: nextBest,
              bestScore0To100: nextBestScore,
              lastScore0To100: stats.score0To100,
              bestRunRecord: nextBestRunRecord,
              totalRuns: prev.totalRuns + 1,
              powerBanksCollected: prev.powerBanksCollected + stats.powerBanksUsed,
              el100Collected: prev.el100Collected + stats.el100Collected,
              unlockedStickers: nextStickers,
              unlockedStickerPhrases: nextStickerPhrases,
              unlockedSecret67: Boolean(prev.unlockedSecret67 || stats.unlockedSecret67ThisRun),
            };
          });
          setLastRunStats(enrichedStats);
        },
      },
    );
    engine.setBuildingStages(initialSave.buildingStages);
    engine.setSkipBuildAnimations(initialSave.skipBuildAnimations);
    engine.setLateralGallopEnabled(initialSave.lateralGallopEnabled !== false);
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startNewRun(true);
    }

    if (params.get('test') === '1') {
      (window as unknown as Record<string, unknown>).__CHEVO_TEST__ = {
        grantChargy: () => engine.grantPowerUpForTest('powerbank'),
        fastForwardChargy: (remainingSec: number) =>
          engine.fastForwardPowerUpForTest('powerbank', remainingSec),
        grantMagnet: () => engine.grantPowerUpForTest('magnet'),
        grantEl100: () => engine.grantPowerUpForTest('el100'),
        fastForwardEl100: (remainingSec: number) =>
          engine.fastForwardPowerUpForTest('el100', remainingSec),
        spawnExtra: (immediate = false) => engine.spawnExtraForTest(immediate),
        fastForwardExtra: (remainingSec: number) => engine.fastForwardExtraForTest(remainingSec),
        finishRun: (overrides?: {
          distance?: number;
          durationSeconds?: number;
          itemsCollected?: number;
          powerUpsUsed?: number;
          obstaclesDodged?: number;
          stumbles?: number;
          runCoins?: number;
        }) => engine.finishRunForTest(overrides),
        rotateVestidor: (deltaRad: number) => engine.rotateVestidor(deltaRad),
        hitWall: (side: -1 | 1) => engine.hitWallForTest(side),
        setCoins: (coins: number) => {
          updateSave((prev) => ({
            ...prev,
            chuchacoins: Math.max(0, Math.floor(coins)),
          }));
        },
        getDataset: () => ({ ...document.body.dataset }),
      };
    }

    return () => {
      if ((window as unknown as Record<string, unknown>).__CHEVO_TEST__) {
        delete (window as unknown as Record<string, unknown>).__CHEVO_TEST__;
      }
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      if (buildAnimTimerRef.current !== null) window.clearTimeout(buildAnimTimerRef.current);
      if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
      if (retryTimerRef.current !== null) window.clearTimeout(retryTimerRef.current);
      audio.dispose();
      engine.dispose();
      engineRef.current = null;
    };
  }, [updateSave]);

  // Global keyboard shortcuts (Enter/Space on Title respects locked map guard, ArrowLeft/Right cycles maps, M for Mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isLoadingSplash) return;
      if (e.code === 'KeyM' && menuModal !== 'account' && !showGuestExitModal) {
        handleToggleAudioBoth();
        return;
      }
      if (gameState === 'title' && menuModal === 'none' && !showGuestExitModal) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleStartGame();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gameState,
    menuModal,
    showGuestExitModal,
    isLoadingSplash,
    handleStartGame,
    handleToggleAudioBoth,
  ]);

  // Flush local & remote save safely on tab hide or unload
  useEffect(() => {
    const flushSave = () => {
      SaveManager.save(saveRef.current);
      if (!accountProfileRef.current) {
        SaveManager.saveGuestBackup(saveRef.current);
        return;
      }
      const queued = SaveManager.loadPendingSync();
      const syncId =
        queued && queued.ownerId === accountProfileRef.current.id ? queued.syncId : makeSyncId();
      const mode =
        queued && queued.ownerId === accountProfileRef.current.id ? queued.mode : 'merge';
      SaveManager.savePendingSync({
        ownerId: accountProfileRef.current.id,
        syncId,
        mode,
        saveData: saveRef.current,
        queuedAt: new Date().toISOString(),
      });
      SaveManager.saveOwnerBackup(accountProfileRef.current.id, saveRef.current);
      AuthClient.saveProfileKeepalive(saveRef.current, {
        syncId,
        mode,
        profile: accountProfileRef.current,
      });
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushSave();
      }
    };
    window.addEventListener('pagehide', flushSave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushSave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const audioEnabled = save.musicEnabled || save.sfxEnabled;
  const pendingAnnouncement = getPendingUpdateAnnouncement(save, SaveManager.loadUpdateMeta());
  const viewedIndex = Math.max(
    0,
    SCENARIOS_CATALOG.findIndex((s) => s.id === viewedScenarioId),
  );
  const viewedMapStatus = getMapAvailabilityStatus(viewedScenarioId, save);
  const canBuildAnyUnlocked = getNextBuildableZoneId(save) !== null;
  const isTitleMapLockedGrayscale =
    !isLoadingSplash && gameState === 'title' && !viewedMapStatus.canPlay;
  const showGuestExitButton =
    !accountProfile && hasMeaningfulSaveProgress(save);

  return (
    <main className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* Isolated WebGL Viewport — grayscale on locked maps in TitleMenu */}
      <div
        ref={mountRef}
        data-testid="game-canvas-container"
        data-map-grayscale={isTitleMapLockedGrayscale ? 'true' : 'false'}
        style={{
          filter: isTitleMapLockedGrayscale ? 'grayscale(1) contrast(1.06) brightness(0.9)' : 'none',
          transition: 'filter 240ms ease',
        }}
        className="absolute inset-0 w-full h-full"
      />

      {isLoadingSplash && <LoadingScreen onComplete={() => setIsLoadingSplash(false)} />}

      {!isLoadingSplash && gameState === 'title' && (
        <TitleMenu
          save={save}
          viewedMapStatus={viewedMapStatus}
          mapIndex={viewedIndex}
          totalMaps={SCENARIOS_CATALOG.length}
          accountProfile={accountProfile}
          syncStatus={syncStatus}
          showGuestExitButton={showGuestExitButton}
          onPrevMap={handlePrevMap}
          onNextMap={handleNextMap}
          onPlay={handleStartGame}
          onOpenVestidor={handleOpenVestidor}
          onOpenConstruir={() => handleOpenConstruir()}
          onOpenCollection={handleOpenCollection}
          onOpenShop={handleOpenShop}
          onOpenSettings={handleOpenSettings}
          onOpenRecords={() => {
            audioRef.current?.playClick();
            setAccountInitialMode('leaderboard');
            setMenuModal('account');
          }}
          onOpenAccount={() => {
            audioRef.current?.playClick();
            setAccountInitialMode('account');
            setAccountInitialTab('login');
            setMenuModal('account');
          }}
          onOpenGuestExit={() => {
            audioRef.current?.playClick();
            setShowGuestExitModal(true);
          }}
        />
      )}

      {!isLoadingSplash &&
        gameState === 'title' &&
        pendingAnnouncement !== null &&
        menuModal === 'none' && (
          <UpdateIntroModal
            version={pendingAnnouncement.version}
            onDismiss={() => handleConfirmUpdateAnnouncement(pendingAnnouncement.version)}
          />
        )}

      {gameState === 'vestidor' && (
        <VestidorOverlay
          save={save}
          previewSkinId={previewSkinId}
          onPreviewSkin={(skinId) => {
            audioRef.current?.playClick();
            setPreviewSkinId(skinId);
            engineRef.current?.setSkin(skinId, true);
          }}
          onRotate={(delta) => engineRef.current?.rotateVestidor(delta)}
          onBuyAndEquip={handleSelectOrBuyItem}
          onEquipUnlocked={handleSelectOrBuyItem}
          onBack={() => handleReturnToTitle(false)}
        />
      )}

      {gameState === 'construir' && (
        <BuildOverlay
          save={save}
          activeZoneId={buildZoneId}
          mapIndex={Math.max(
            0,
            SCENARIOS_CATALOG.findIndex((s) => s.id === buildZoneId),
          )}
          totalMaps={SCENARIOS_CATALOG.length}
          selectedBuildingId={selectedBuildingId}
          isAnimatingBuild={isAnimatingBuild}
          zoneCompleteUnlockedZoneId={zoneCompleteUnlockedZoneId}
          onSelectBuilding={handleSelectBuilding}
          onUpgradeBuilding={handleUpgradeBuilding}
          onSkipAnimation={handleSkipBuildAnimation}
          onToggleSkipPreference={handleToggleSkipPreference}
          onDismissZoneCompleteBanner={() => setZoneCompleteUnlockedZoneId(null)}
          onBack={() => handleReturnToTitle(false)}
        />
      )}

      {gameState === 'starting' && (
        <div className="fixed inset-x-0 bottom-8 z-10 pointer-events-none flex justify-center px-4">
          <div className="px-5 py-2 rounded-2xl bg-slate-950/90 border border-amber-400/70 text-amber-300 font-display text-base font-extrabold tracking-wider shadow-xl">
            ¡EN SUS MARCAS... LISTO EN UANE!
          </div>
        </div>
      )}

      {gameState === 'playing' && (
        <GameHUD
          distance={hudDistance}
          runCoins={hudCoins}
          walletCoins={save.chuchacoins}
          powerUps={powerUps}
          initialBoostWindow={boostInfo.windowRemaining}
          initialBoostUsed={boostInfo.used}
          initialBoostActive={boostInfo.boostActive}
          audioEnabled={audioEnabled}
          onActivateInitialBoost={handleActivateInitialBoost}
          onPause={() => {
            audioRef.current?.playClick();
            engineRef.current?.pauseGame();
          }}
          onToggleAudio={handleToggleAudioBoth}
        />
      )}

      {gameState === 'paused' && (
        <PauseModal
          onResume={() => {
            audioRef.current?.playClick();
            engineRef.current?.resumeGame();
          }}
          onRestart={handleStartGame}
          onMainMenu={() => handleReturnToTitle(true)}
        />
      )}

      {gameState === 'gameover' && lastRunStats && (
        <GameOverModal
          stats={lastRunStats}
          canBuild={canBuildAnyUnlocked}
          onRetry={handleStartGame}
          onConstruir={() => handleOpenConstruir()}
          onMainMenu={() => handleReturnToTitle(true)}
        />
      )}

      {gameState === 'collection' && (
        <CollectionModal save={save} onClose={() => handleReturnToTitle(false)} />
      )}

      {menuModal === 'scenarios' && (
        <ScenariosModal
          save={save}
          onSelectScenario={handleSelectScenario}
          onOpenConstruir={(zoneId) => handleOpenConstruir(zoneId)}
          onClose={() => {
            audioRef.current?.playClick();
            setMenuModal('none');
          }}
        />
      )}

      {gameState === 'shop' && (
        <ShopModal
          save={save}
          onClose={() => handleReturnToTitle(false)}
          onClaimChallenge={handleClaimChallenge}
          onOpenVestidor={handleOpenVestidor}
        />
      )}

      {(gameState === 'settings' || menuModal === 'uane') && menuModal !== 'account' && (
        <SettingsModal
          initialTab={menuModal === 'uane' ? 'uane' : 'settings'}
          save={save}
          accountUsername={accountProfile?.username ?? null}
          onToggleMusic={handleToggleMusic}
          onToggleSfx={handleToggleSfx}
          onToggleLateralGallop={handleToggleLateralGallop}
          onVolumeChange={handleVolumeChange}
          onQualityModeChange={handleQualityModeChange}
          onOpenAccount={() => {
            audioRef.current?.playClick();
            setAccountInitialMode('account');
            setAccountInitialTab('login');
            setMenuModal('account');
          }}
          onClose={() => {
            if (menuModal === 'uane') {
              audioRef.current?.playClick();
              setMenuModal('none');
            } else {
              handleReturnToTitle(false);
            }
          }}
        />
      )}

      {menuModal === 'account' && (
        <AccountModal
          profile={accountProfile}
          currentSave={save}
          syncStatus={syncStatus}
          googleEnabled={googleEnabled}
          isRestoringSession={isRestoringSession}
          initialMode={accountInitialMode}
          initialAuthTab={accountInitialTab}
          pendingMigration={pendingMigration}
          onResolveMigration={handleResolveMigration}
          onAuthSuccess={(profile, isNewAccount) =>
            applyAuthenticatedProfile(profile, { fromInteractiveAuth: true, isNewAccount })
          }
          onImportLegacySave={handleImportLegacySave}
          onSyncNow={() => performCloudSync(saveRef.current, 'merge')}
          onLogout={handleLogout}
          onClose={() => {
            audioRef.current?.playClick();
            setMenuModal('none');
          }}
        />
      )}

      {showGuestExitModal && (
        <GuestExitPromptModal
          save={save}
          onCreateAccount={() => {
            setShowGuestExitModal(false);
            setAccountInitialMode('account');
            setAccountInitialTab('register');
            setMenuModal('account');
          }}
          onLogin={() => {
            setShowGuestExitModal(false);
            setAccountInitialMode('account');
            setAccountInitialTab('login');
            setMenuModal('account');
          }}
          onContinueAsGuest={() => {
            setShowGuestExitModal(false);
          }}
        />
      )}
    </main>
  );
}
