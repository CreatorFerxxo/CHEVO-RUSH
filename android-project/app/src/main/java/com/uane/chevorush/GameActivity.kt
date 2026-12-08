package com.uane.chevorush

import android.opengl.GLSurfaceView
import android.os.Bundle
import android.view.GestureDetector
import android.view.MotionEvent
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import com.uane.chevorush.audio.AudioManager
import com.uane.chevorush.audio.MusicTrack
import com.uane.chevorush.data.*
import com.uane.chevorush.engine.GameRenderer
import com.uane.chevorush.engine.GameState
import com.uane.chevorush.engine.HudSnapshot
import com.uane.chevorush.ui.GameUI
import kotlin.math.abs

class GameActivity : ComponentActivity() {
    private lateinit var saveManager: SaveManager
    private val audioManager = AudioManager()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        saveManager = SaveManager(this)
        val initialSave = saveManager.load()
        audioManager.configure(initialSave.musicEnabled, initialSave.sfxEnabled, initialSave.masterVolume)
        audioManager.setTrack(MusicTrack.LOBBY)

        setContent {
            var save by remember { mutableStateOf(initialSave) }
            var gameState by remember { mutableStateOf(GameState.TITLE) }
            var hud by remember { mutableStateOf(HudSnapshot()) }
            var activePhrase by remember { mutableStateOf<String?>(null) }

            val renderer = remember {
                GameRenderer(
                    audio = audioManager,
                    onHudUpdate = { snapshot -> runOnUiThread { hud = snapshot } },
                    onPhrase = { text -> runOnUiThread { activePhrase = text } },
                    onStateChange = { st -> runOnUiThread { gameState = st } },
                    onGameOver = { dist, totalCoins, chargyCount, el100Count, score100, finalSnap ->
                        runOnUiThread {
                            val nextBest = maxOf(save.bestDistance, dist)
                            val nextBestScore = maxOf(save.bestScore0To100, score100)
                            val updated = save.copy(
                                chuchacoins = save.chuchacoins + totalCoins,
                                bestDistance = nextBest,
                                bestScore0To100 = nextBestScore,
                                totalRuns = save.totalRuns + 1,
                                powerBanksCollected = save.powerBanksCollected + chargyCount,
                                el100Collected = save.el100Collected + el100Count
                            )
                            save = updated
                            saveManager.save(updated)
                            hud = finalSnap
                            gameState = GameState.GAME_OVER
                        }
                    }
                ).apply {
                    currentSkin = SkinManager.getActiveSkin(save)
                    currentScenario = save.selectedScenario
                }
            }

            Box(modifier = Modifier.fillMaxSize()) {
                AndroidView(
                    modifier = Modifier.fillMaxSize(),
                    factory = { ctx ->
                        val surfaceView = GLSurfaceView(ctx).apply {
                            setEGLContextClientVersion(2)
                            setRenderer(renderer)
                            renderMode = GLSurfaceView.RENDERMODE_CONTINUOUSLY
                        }
                        var lastTouchX = 0f
                        val detector = GestureDetector(ctx, object : GestureDetector.SimpleOnGestureListener() {
                            override fun onFling(
                                e1: MotionEvent?,
                                e2: MotionEvent,
                                velocityX: Float,
                                velocityY: Float
                            ): Boolean {
                                if (renderer.gameState != GameState.PLAYING) return false
                                val dx = e2.x - (e1?.x ?: e2.x)
                                val dy = e2.y - (e1?.y ?: e2.y)
                                if (abs(dx) > abs(dy)) {
                                    if (dx > 35) renderer.swipeRight() else if (dx < -35) renderer.swipeLeft()
                                } else {
                                    if (dy < -35) renderer.swipeUp() else if (dy > 35) renderer.swipeDown()
                                }
                                return true
                            }
                        })
                        surfaceView.setOnTouchListener { _, event ->
                            if (renderer.gameState == GameState.VESTIDOR || renderer.gameState == GameState.TITLE) {
                                when (event.actionMasked) {
                                    MotionEvent.ACTION_DOWN -> lastTouchX = event.x
                                    MotionEvent.ACTION_MOVE -> {
                                        renderer.rotateVestidor((event.x - lastTouchX) * 0.45f)
                                        lastTouchX = event.x
                                    }
                                }
                            } else {
                                detector.onTouchEvent(event)
                            }
                            true
                        }
                        surfaceView
                    }
                )

                GameUI(
                    gameState = gameState,
                    save = save,
                    hud = hud,
                    phrase = activePhrase,
                    onPlay = {
                        activePhrase = null
                        renderer.startNewRun()
                    },
                    onOpenConstruir = {
                        renderer.gameState = GameState.CONSTRUIR
                        gameState = GameState.CONSTRUIR
                        audioManager.playClick()
                    },
                    onOpenVestidor = {
                        renderer.gameState = GameState.VESTIDOR
                        gameState = GameState.VESTIDOR
                    },
                    onBackFromVestidor = {
                        renderer.returnToTitle()
                    },
                    onPause = {
                        renderer.gameState = GameState.PAUSED
                        audioManager.setTrack(MusicTrack.LOBBY)
                        gameState = GameState.PAUSED
                    },
                    onResume = {
                        renderer.gameState = GameState.PLAYING
                        audioManager.setTrack(MusicTrack.GAMEPLAY)
                        gameState = GameState.PLAYING
                    },
                    onMainMenu = {
                        renderer.returnToTitle()
                    },
                    onSelectOrBuySkin = { skinId ->
                        val wasUnlocked = save.unlockedSkins.contains(skinId)
                        val updated = SkinManager.unlockOrSelect(save, skinId)
                        save = updated
                        saveManager.save(updated)
                        renderer.currentSkin = SkinManager.getActiveSkin(updated)
                        if (!wasUnlocked && updated.unlockedSkins.contains(skinId)) {
                            audioManager.playUnlockOrBuy()
                        } else {
                            audioManager.playClick()
                        }
                    },
                    onSelectScenario = { scenarioId ->
                        if (save.unlockedScenarios.contains(scenarioId)) {
                            val updated = save.copy(selectedScenario = scenarioId)
                            save = updated
                            saveManager.save(updated)
                            renderer.currentScenario = scenarioId
                            audioManager.playClick()
                        }
                    },
                    onUpgradeBuilding = { zoneId, buildingId ->
                        val currentStage = (save.buildingStages[buildingId] ?: 0).coerceIn(0, ConstructionConfig.MAX_STAGE)
                        val spec = ConstructionConfig.zoneBuildings[zoneId]?.firstOrNull { it.id == buildingId }
                        if (spec != null && currentStage < ConstructionConfig.MAX_STAGE) {
                            val nextStage = currentStage + 1
                            val price = ConstructionConfig.getUpgradePrice(spec.basePrice, nextStage)
                            if (save.chuchacoins >= price) {
                                val nextStages = save.buildingStages.toMutableMap().apply { put(buildingId, nextStage) }
                                val completedCount = ConstructionConfig.getZoneCompletedStages(zoneId, nextStages)
                                val completedZones = save.completedZones.toMutableSet()
                                val unlocked = save.unlockedScenarios.toMutableSet()
                                if (completedCount >= ConstructionConfig.TOTAL_STAGES_PER_ZONE) {
                                    completedZones.add(zoneId)
                                    ConstructionConfig.nextZone(zoneId)?.let { unlocked.add(it) }
                                }
                                val updated = save.copy(
                                    chuchacoins = save.chuchacoins - price,
                                    buildingStages = nextStages,
                                    completedZones = completedZones,
                                    unlockedScenarios = unlocked
                                )
                                save = updated
                                saveManager.save(updated)
                                audioManager.playUnlockOrBuy()
                            }
                        }
                    },
                    onToggleMusic = {
                        val updated = save.copy(musicEnabled = !save.musicEnabled)
                        save = updated
                        audioManager.configure(updated.musicEnabled, updated.sfxEnabled, updated.masterVolume)
                        audioManager.setTrack(if (gameState == GameState.PLAYING) MusicTrack.GAMEPLAY else MusicTrack.LOBBY)
                        saveManager.save(updated)
                    },
                    onToggleSfx = {
                        val updated = save.copy(sfxEnabled = !save.sfxEnabled)
                        save = updated
                        audioManager.configure(updated.musicEnabled, updated.sfxEnabled, updated.masterVolume)
                        saveManager.save(updated)
                    },
                    onVolumeChange = { vol ->
                        val updated = save.copy(masterVolume = vol)
                        save = updated
                        audioManager.configure(updated.musicEnabled, updated.sfxEnabled, vol)
                        saveManager.save(updated)
                    },
                    onToggleQuality = {
                        val updated = save.copy(highQuality = !save.highQuality)
                        save = updated
                        saveManager.save(updated)
                        audioManager.playClick()
                    }
                )
            }
        }
    }
}
