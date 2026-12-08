package com.uane.chevorush.engine

import android.opengl.GLES20
import android.opengl.GLSurfaceView
import android.opengl.Matrix
import com.uane.chevorush.audio.AudioManager
import com.uane.chevorush.audio.MusicTrack
import com.uane.chevorush.data.ScenarioId
import com.uane.chevorush.data.SkinConfig
import com.uane.chevorush.data.SkinId
import com.uane.chevorush.data.SkinManager
import com.uane.chevorush.player.CharacterAnimState
import com.uane.chevorush.player.CharacterAnimations
import com.uane.chevorush.player.ChevoCharacter
import com.uane.chevorush.player.PlayerController
import com.uane.chevorush.world.CoinManager
import com.uane.chevorush.world.ObstacleManager
import com.uane.chevorush.world.ObstacleType
import com.uane.chevorush.world.PowerUpManager
import com.uane.chevorush.world.PowerUpType
import com.uane.chevorush.world.ScenarioManager
import javax.microedition.khronos.egl.EGLConfig
import javax.microedition.khronos.opengles.GL10
import kotlin.math.abs

data class ActivePowerUpSlotSnapshot(
    val type: PowerUpType,
    val remaining: Float,
    val duration: Float
)

data class HudSnapshot(
    val distance: Int = 0,
    val runCoins: Int = 0,
    val slots: List<ActivePowerUpSlotSnapshot> = emptyList(),
    val itemsCollected: Int = 0,
    val powerUpsUsed: Int = 0,
    val obstaclesDodged: Int = 0,
    val stumbles: Int = 0,
    val score0To100: Int = 0,
    val stickerBucket: Int = 0,
    val stickerRankLabel: String = "Intenta de nuevo"
)

class GameRenderer(
    private val audio: AudioManager,
    private val onHudUpdate: (HudSnapshot) -> Unit,
    private val onPhrase: (String) -> Unit,
    private val onStateChange: (GameState) -> Unit,
    private val onGameOver: (
        distance: Int,
        coins: Int,
        chargyCount: Int,
        el100Count: Int,
        score0To100: Int,
        snapshot: HudSnapshot
    ) -> Unit
) : GLSurfaceView.Renderer {

    private val gl = GlPrimitives()
    private val loop = GameLoop()
    private val player = PlayerController()
    private val chevo = ChevoCharacter()
    private val scenario = ScenarioManager()
    private val obstacles = ObstacleManager()
    private val coins = CoinManager()
    private val powerUps = PowerUpManager()

    private val viewMatrix = FloatArray(16)
    private val projMatrix = FloatArray(16)
    private val vpMatrix = FloatArray(16)

    @Volatile var gameState: GameState = GameState.TITLE
    @Volatile var currentSkin: SkinConfig = SkinManager.getSkin(SkinId.CHEVO_CLASICO)
    @Volatile var currentScenario: ScenarioId = ScenarioId.RUTA_UANE
    @Volatile var vestidorAngleDeg: Float = 15f

    private var elapsed = 0f
    private var elapsedRunSeconds = 0f
    private var transitionTimer = 0f
    private var distance = 0f
    private var runCoins = 0
    private var itemsCollected = 0
    private var powerUpsUsed = 0
    private var chargyUsed = 0
    private var el100Used = 0
    private var obstaclesDodged = 0
    private var stumbles = 0
    private var stumbleTimer = 0f
    private var landingGraceTimer = 0f
    private var aerialCoinSpawnDist = 0f
    private var wasEl100Active = false

    private val activeSlots = mutableListOf<ActivePowerUpSlotSnapshot>()
    private var hudAccum = 0f
    private var coinPatternCounter = 0

    override fun onSurfaceCreated(unused: GL10?, config: EGLConfig?) {
        GLES20.glClearColor(0.92f, 0.90f, 0.86f, 1.0f)
        GLES20.glEnable(GLES20.GL_DEPTH_TEST)
        gl.init()
    }

    override fun onSurfaceChanged(unused: GL10?, width: Int, height: Int) {
        GLES20.glViewport(0, 0, width, height)
        val ratio = width.toFloat() / height.coerceAtLeast(1).toFloat()
        Matrix.perspectiveM(projMatrix, 0, if (ratio < 0.82f) 66f else 58f, ratio, 0.1f, 120f)
    }

    override fun onDrawFrame(unused: GL10?) {
        val dt = loop.stepDeltaSeconds()
        elapsed += dt

        step(dt)

        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT or GLES20.GL_DEPTH_BUFFER_BIT)
        val hasEl100 = activeSlots.any { it.type == PowerUpType.EL_100 }
        val hasChargy = activeSlots.any { it.type == PowerUpType.CHARGY }
        val isLobbyCam = gameState == GameState.TITLE || gameState == GameState.VESTIDOR || gameState == GameState.CONSTRUIR
        val camX = when {
            isLobbyCam -> 0f
            gameState == GameState.STARTING -> {
                val p = (transitionTimer / 2.6f).coerceIn(0f, 1f)
                (1f - p) * 1.4f
            }
            else -> player.x * 0.65f
        }
        val camY = when (gameState) {
            GameState.TITLE, GameState.VESTIDOR -> 1.54f
            GameState.CONSTRUIR -> 4.2f
            GameState.STARTING -> 1.55f + (transitionTimer / 2.6f).coerceIn(0f, 1f) * 1.1f
            else -> (if (hasEl100) 2.1f else 2.65f) + player.y * (if (hasEl100) 0.78f else 0.52f)
        }
        val camZ = when (gameState) {
            GameState.TITLE, GameState.VESTIDOR -> 4.4f
            GameState.CONSTRUIR -> 7.4f
            GameState.STARTING -> 3.4f + (transitionTimer / 2.6f).coerceIn(0f, 1f) * 1.5f
            GameState.CRASHING, GameState.GAME_OVER -> 5.6f
            else -> if (hasChargy || hasEl100) 5.5f else 4.9f
        }
        val lookZ = if (isLobbyCam) 0f else -7f
        val lookY = if (isLobbyCam) 0.9f else 1.25f + player.y * 0.35f
        Matrix.setLookAtM(viewMatrix, 0, camX, camY, camZ, camX * 0.6f, lookY, lookZ, 0f, 1f, 0f)
        Matrix.multiplyMM(vpMatrix, 0, projMatrix, 0, viewMatrix, 0)

        scenario.draw(gl, vpMatrix, currentScenario)
        if (gameState != GameState.CONSTRUIR) {
            obstacles.draw(gl, vpMatrix)
            coins.draw(gl, vpMatrix, elapsed)
            powerUps.draw(gl, vpMatrix, elapsed)

            val animState = when {
                gameState == GameState.TITLE || gameState == GameState.VESTIDOR -> CharacterAnimState.IDLE
                gameState == GameState.STARTING -> CharacterAnimState.IDLE
                gameState == GameState.CRASHING || gameState == GameState.GAME_OVER -> CharacterAnimState.CRASH
                hasEl100 -> CharacterAnimState.FLY
                !player.isGrounded -> CharacterAnimState.JUMP
                player.isSliding() -> CharacterAnimState.SLIDE
                else -> CharacterAnimState.RUN
            }
            val rotY = when (gameState) {
                GameState.TITLE, GameState.VESTIDOR -> vestidorAngleDeg
                GameState.STARTING -> ((transitionTimer - 0.85f).coerceIn(0f, 1.75f) / 1.75f) * 180f
                else -> 180f
            }
            val pose = CharacterAnimations.computePose(animState, elapsed, player.runCycleDistance)
            chevo.draw(gl, vpMatrix, player.x, player.y, rotY, currentSkin, pose, hasChargy || hasEl100, elapsed)
        }
    }

    private fun pickupPowerUp(type: PowerUpType) {
        val duration = when (type) {
            PowerUpType.CHARGY -> 3.0f
            PowerUpType.CHEVO_EXAMEN -> 15.0f
            PowerUpType.EL_100 -> 15.0f
        }
        val existingIdx = activeSlots.indexOfFirst { it.type == type }
        if (existingIdx >= 0) {
            activeSlots[existingIdx] = ActivePowerUpSlotSnapshot(type, duration, duration)
        } else if (activeSlots.size < 2) {
            activeSlots.add(ActivePowerUpSlotSnapshot(type, duration, duration))
        } else {
            val minIdx = if (activeSlots[0].remaining <= activeSlots[1].remaining) 0 else 1
            activeSlots[minIdx] = ActivePowerUpSlotSnapshot(type, duration, duration)
        }

        powerUpsUsed++
        itemsCollected++
        when (type) {
            PowerUpType.CHARGY -> {
                chargyUsed++
                audio.playPowerBank()
                onPhrase("¡CHARGY al 100! ¡Ponte las pilas!")
            }
            PowerUpType.CHEVO_EXAMEN -> {
                runCoins += 10
                audio.playExamen()
                onPhrase("¡Chevo Examen x2 Chuchacoins!")
            }
            PowerUpType.EL_100 -> {
                el100Used++
                runCoins += 15
                audio.playPowerBank()
                onPhrase("¡EL 100! ¡A volar sobre UANE!")
            }
        }
    }

    private fun step(dt: Float) {
        if (gameState == GameState.TITLE || gameState == GameState.VESTIDOR) {
            vestidorAngleDeg = (vestidorAngleDeg + dt * 15f) % 360f
            return
        }
        if (gameState == GameState.STARTING) {
            transitionTimer += dt
            if (transitionTimer >= 2.6f) {
                gameState = GameState.PLAYING
                onStateChange(GameState.PLAYING)
                onPhrase(ChevoPhrases.phrases.random())
            }
            return
        }
        if (gameState == GameState.CRASHING) {
            transitionTimer += dt
            if (transitionTimer >= 2.8f) {
                val distInt = distance.toInt()
                val totalCoins = runCoins + (distInt / 16)
                val score100 = RunScoring.computeScore0To100(
                    distance = distInt,
                    itemsCollected = itemsCollected,
                    powerUpsUsed = powerUpsUsed,
                    obstaclesDodged = obstaclesDodged,
                    stumbles = stumbles
                )
                val (bucket, rankLabel) = RunScoring.rankLabelForScore(score100)
                val finalSnap = HudSnapshot(
                    distance = distInt,
                    runCoins = totalCoins,
                    slots = emptyList(),
                    itemsCollected = itemsCollected,
                    powerUpsUsed = powerUpsUsed,
                    obstaclesDodged = obstaclesDodged,
                    stumbles = stumbles,
                    score0To100 = score100,
                    stickerBucket = bucket,
                    stickerRankLabel = rankLabel
                )
                gameState = GameState.GAME_OVER
                onStateChange(GameState.GAME_OVER)
                onGameOver(distInt, totalCoins, chargyUsed, el100Used, score100, finalSnap)
            }
            return
        }
        if (gameState != GameState.PLAYING) return

        elapsedRunSeconds += dt
        if (stumbleTimer > 0f) stumbleTimer = (stumbleTimer - dt).coerceAtLeast(0f)
        if (landingGraceTimer > 0f) landingGraceTimer = (landingGraceTimer - dt).coerceAtLeast(0f)

        val it = activeSlots.listIterator()
        while (it.hasNext()) {
            val slot = it.next()
            val rem = slot.remaining - dt
            if (rem <= 0f) it.remove() else it.set(slot.copy(remaining = rem))
        }

        val hasChargy = activeSlots.any { it.type == PowerUpType.CHARGY }
        val hasExamen = activeSlots.any { it.type == PowerUpType.CHEVO_EXAMEN }
        val el100Slot = activeSlots.firstOrNull { it.type == PowerUpType.EL_100 }
        val hasEl100 = el100Slot != null

        if (wasEl100Active && !hasEl100) {
            landingGraceTimer = 1.35f
            coins.retireAerialCoins()
            player.beginDescendFromFlight()
        }
        wasEl100Active = hasEl100

        val speed = SpeedCurve.calculateForwardSpeed(elapsedRunSeconds, hasChargy, currentScenario)
        val travel = speed * dt
        distance += travel

        val supportY = if (hasEl100) PlayerController.EL_100_FLIGHT_Y else obstacles.getElevatedSurfaceY(player.x, player.y)
        player.update(dt, speed, supportY, hasEl100)

        if (el100Slot != null && el100Slot.remaining > 3.0f) {
            aerialCoinSpawnDist -= travel
            if (aerialCoinSpawnDist <= 0f) {
                aerialCoinSpawnDist = 18f
                coins.spawnTrail((0..2).random(), -65f, 5, PlayerController.EL_100_FLIGHT_Y + 0.1f, 2.2f, true)
            }
        }

        scenario.update(speed, dt)
        obstacles.update(
            speed = speed,
            dt = dt,
            elapsedRunSeconds = elapsedRunSeconds,
            onSpawned = { openLane, spawnZ, treeDeckLane ->
                coinPatternCounter++
                if (treeDeckLane != null) {
                    coins.spawnTrail(treeDeckLane, spawnZ - 3.5f, 6, ObstacleManager.ELEVATED_DECK_Y + 0.9f, 2.4f, false)
                    powerUps.trySpawn(treeDeckLane, spawnZ - 8f, ObstacleManager.ELEVATED_DECK_Y)
                } else {
                    if (coinPatternCounter % 3 != 0) {
                        coins.spawnTrail(openLane, spawnZ - 4.5f, 4, 0.78f, 2.1f, false)
                    }
                    powerUps.trySpawn(openLane, spawnZ, 0f)
                }
            },
            onDodged = { obstaclesDodged++ }
        )

        coins.update(speed, dt, player.x, player.y, hasChargy || hasEl100, hasEl100) {
            runCoins += if (hasExamen) 2 else 1
            itemsCollected++
            audio.playCoin()
        }

        powerUps.update(speed, dt, player.x, player.y) { type ->
            pickupPowerUp(type)
        }

        if (!hasEl100 && landingGraceTimer <= 0f) {
            val hit = obstacles.checkCollision(player.x, player.y, player.isSliding())
            if (hit != null) {
                if (hasChargy || hasExamen) {
                    hit.active = false
                } else {
                    val lat = abs(player.x - PlayerController.LANE_X[hit.lane])
                    if (hit.type == ObstacleType.CONE && lat > 0.36f && !hit.glanced && stumbleTimer <= 0f) {
                        hit.glanced = true
                        stumbles++
                        stumbleTimer = 0.9f
                        onPhrase("¡Uy, por poquito!")
                    } else if (stumbleTimer <= 0f) {
                        gameState = GameState.CRASHING
                        transitionTimer = 0f
                        audio.playCrash()
                        audio.setTrack(MusicTrack.LOBBY)
                        onStateChange(GameState.CRASHING)
                        return
                    }
                }
            }
        }

        hudAccum += dt
        if (hudAccum >= 0.1f) {
            hudAccum = 0f
            onHudUpdate(
                HudSnapshot(
                    distance = distance.toInt(),
                    runCoins = runCoins,
                    slots = activeSlots.toList(),
                    itemsCollected = itemsCollected,
                    powerUpsUsed = powerUpsUsed,
                    obstaclesDodged = obstaclesDodged,
                    stumbles = stumbles
                )
            )
        }
    }

    fun rotateVestidor(deltaDeg: Float) {
        vestidorAngleDeg = (vestidorAngleDeg + deltaDeg) % 360f
    }

    fun startNewRun() {
        distance = 0f
        elapsedRunSeconds = 0f
        transitionTimer = 0f
        coinPatternCounter = 0
        runCoins = 0
        itemsCollected = 0
        powerUpsUsed = 0
        chargyUsed = 0
        el100Used = 0
        obstaclesDodged = 0
        stumbles = 0
        stumbleTimer = 0f
        landingGraceTimer = 0f
        aerialCoinSpawnDist = 0f
        wasEl100Active = false
        activeSlots.clear()
        player.reset()
        scenario.reset()
        obstacles.reset()
        coins.reset()
        powerUps.reset()
        loop.resetClock()
        gameState = GameState.STARTING
        audio.setTrack(MusicTrack.GAMEPLAY)
        onStateChange(GameState.STARTING)
    }

    fun returnToTitle() {
        gameState = GameState.TITLE
        audio.setTrack(MusicTrack.LOBBY)
        activeSlots.clear()
        player.reset()
        obstacles.reset()
        coins.reset()
        powerUps.reset()
        onStateChange(GameState.TITLE)
    }

    fun swipeLeft() { if (gameState == GameState.PLAYING && player.moveLane(-1)) audio.playLaneSwitch() }
    fun swipeRight() { if (gameState == GameState.PLAYING && player.moveLane(1)) audio.playLaneSwitch() }
    fun swipeUp() { if (gameState == GameState.PLAYING && player.jump()) audio.playJump() }
    fun swipeDown() { if (gameState == GameState.PLAYING && player.slide()) audio.playSlide() }
}
