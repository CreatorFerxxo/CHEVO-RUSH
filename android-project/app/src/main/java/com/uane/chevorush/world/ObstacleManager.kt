package com.uane.chevorush.world

import com.uane.chevorush.engine.GlPrimitives
import com.uane.chevorush.player.PlayerController
import kotlin.math.abs
import kotlin.random.Random

enum class ObstacleType { BOX, BENCH, CONE, LOG, BARRIER, DESK, TREE_RAMP, TREE_DECK }

data class ObstacleSlot(
    var active: Boolean = false,
    var lane: Int = 1,
    var z: Float = -100f,
    var type: ObstacleType = ObstacleType.BOX,
    var elevatedLength: Float = 18f,
    var counted: Boolean = false,
    var glanced: Boolean = false
)

class ObstacleManager {
    private val pool = List(28) { ObstacleSlot() }
    private var distanceToNext = 24f

    private val boxColor = floatArrayOf(0.76f, 0.56f, 0.36f, 1f)
    private val woodColor = floatArrayOf(0.60f, 0.36f, 0.15f, 1f)
    private val coneColor = floatArrayOf(0.98f, 0.45f, 0.09f, 1f)
    private val warnColor = floatArrayOf(0.98f, 0.80f, 0.08f, 1f)
    private val metalColor = floatArrayOf(0.20f, 0.25f, 0.33f, 1f)
    private val canopyGreen = floatArrayOf(0.18f, 0.52f, 0.24f, 1f)

    companion object {
        const val ELEVATED_DECK_Y = 2.55f
    }

    fun update(
        speed: Float,
        dt: Float,
        elapsedRunSeconds: Float,
        onSpawned: (openLane: Int, z: Float, treeDeckLane: Int?) -> Unit,
        onDodged: () -> Unit
    ) {
        val travel = speed * dt
        for (obs in pool) {
            if (!obs.active) continue
            obs.z += travel
            if (!obs.counted && obs.type != ObstacleType.TREE_RAMP && obs.type != ObstacleType.TREE_DECK && obs.z > 1.2f) {
                obs.counted = true
                onDodged()
            }
            val despawnZ = if (obs.type == ObstacleType.TREE_DECK) obs.elevatedLength + 12f else 10f
            if (obs.z > despawnZ) obs.active = false
        }

        distanceToNext -= travel
        if (distanceToNext <= 0f) {
            val openLane = Random.nextInt(3)
            val lanesToBlock = (0..2).filter { it != openLane }

            val allowTreeRoute = elapsedRunSeconds > 12f && Random.nextFloat() < 0.16f
            var treeDeckLane: Int? = null

            if (allowTreeRoute) {
                val deckLane = lanesToBlock.random()
                treeDeckLane = deckLane
                val ramp = pool.firstOrNull { !it.active }
                if (ramp != null) {
                    ramp.active = true
                    ramp.lane = deckLane
                    ramp.z = -80.6f
                    ramp.type = ObstacleType.TREE_RAMP
                    ramp.counted = false
                    ramp.glanced = false
                }
                val deck = pool.firstOrNull { !it.active }
                if (deck != null) {
                    deck.active = true
                    deck.lane = deckLane
                    deck.z = -84.2f
                    deck.type = ObstacleType.TREE_DECK
                    deck.elevatedLength = 18f
                    deck.counted = false
                    deck.glanced = false
                }
            } else {
                val blockTwo = elapsedRunSeconds > 14f && Random.nextFloat() < 0.45f
                val chosen = if (blockTwo) lanesToBlock else listOf(lanesToBlock.random())
                val groundTypes = listOf(
                    ObstacleType.BOX,
                    ObstacleType.BENCH,
                    ObstacleType.CONE,
                    ObstacleType.LOG,
                    ObstacleType.LOG,
                    ObstacleType.BARRIER,
                    ObstacleType.DESK
                )
                for (lane in chosen) {
                    val hasOverlap = pool.any { it.active && it.lane == lane && abs(it.z - (-84f)) < 5.5f }
                    if (hasOverlap) continue
                    val slot = pool.firstOrNull { !it.active } ?: break
                    slot.active = true
                    slot.lane = lane
                    slot.z = -84f
                    slot.type = groundTypes.random()
                    slot.counted = false
                    slot.glanced = false
                }
            }

            onSpawned(openLane, -84f, treeDeckLane)
            val rampT = (elapsedRunSeconds / 360f).coerceIn(0f, 1f)
            val reactionTime = (2.35f - rampT * 0.8f).coerceAtLeast(1.5f)
            distanceToNext = (speed * reactionTime).coerceAtLeast(speed * 1.5f)
        }
    }

    fun getElevatedSurfaceY(px: Float, py: Float): Float {
        var supportY = 0f
        for (obs in pool) {
            if (!obs.active) continue
            val ox = PlayerController.LANE_X[obs.lane]
            if (abs(px - ox) > 0.92f) continue
            if (obs.type == ObstacleType.TREE_RAMP) {
                val minZ = obs.z - 3.6f
                val maxZ = obs.z + 3.6f
                if (0f in minZ..maxZ) {
                    val alpha = ((maxZ - 0f) / (maxZ - minZ)).coerceIn(0f, 1f)
                    val rampY = alpha * ELEVATED_DECK_Y
                    if (py + 0.5f >= rampY) {
                        supportY = maxOf(supportY, rampY)
                    }
                }
            } else if (obs.type == ObstacleType.TREE_DECK) {
                val minZ = obs.z - obs.elevatedLength
                val maxZ = obs.z
                if (0f in minZ..maxZ && py >= ELEVATED_DECK_Y - 0.55f) {
                    supportY = maxOf(supportY, ELEVATED_DECK_Y)
                }
            }
        }
        return supportY
    }

    fun checkCollision(px: Float, py: Float, isSliding: Boolean): ObstacleSlot? {
        val pMinX = px - 0.36f
        val pMaxX = px + 0.36f
        val pMinY = py
        val pMaxY = py + if (isSliding) 0.72f else 1.72f

        for (obs in pool) {
            if (!obs.active) continue
            if (obs.type == ObstacleType.TREE_RAMP) continue
            if (obs.type == ObstacleType.TREE_DECK) {
                if (py >= ELEVATED_DECK_Y - 0.55f) continue
                val ox = PlayerController.LANE_X[obs.lane]
                val minZ = obs.z - obs.elevatedLength
                val maxZ = obs.z
                val hitX = pMinX <= ox + 0.85f && pMaxX >= ox - 0.85f
                val hitZ = -0.32f <= maxZ && 0.32f >= minZ
                if (hitX && hitZ && py < ELEVATED_DECK_Y - 0.1f) return obs
                continue
            }
            if (obs.z < -2.2f || obs.z > 2.2f) continue
            val ox = PlayerController.LANE_X[obs.lane]
            val (halfW, minY, maxY, halfD) = when (obs.type) {
                ObstacleType.CONE -> floatArrayOf(0.34f, 0f, 0.85f, 0.34f)
                ObstacleType.BOX -> floatArrayOf(0.55f, 0f, 1.05f, 0.50f)
                ObstacleType.BENCH -> floatArrayOf(0.72f, 0f, 0.88f, 0.40f)
                ObstacleType.LOG -> floatArrayOf(0.68f, 0f, 0.72f, 0.42f)
                ObstacleType.BARRIER -> floatArrayOf(0.76f, 0.92f, 2.05f, 0.25f)
                ObstacleType.DESK -> floatArrayOf(0.72f, 0f, 2.10f, 0.55f)
                else -> floatArrayOf(0.5f, 0f, 1f, 0.5f)
            }
            val hitX = pMinX <= ox + halfW && pMaxX >= ox - halfW
            val hitY = pMinY <= maxY && pMaxY >= minY
            val hitZ = -0.32f <= obs.z + halfD && 0.32f >= obs.z - halfD
            if (hitX && hitY && hitZ) return obs
        }
        return null
    }

    fun draw(gl: GlPrimitives, vpMatrix: FloatArray) {
        for (obs in pool) {
            if (!obs.active) continue
            val x = PlayerController.LANE_X[obs.lane]
            when (obs.type) {
                ObstacleType.BOX -> gl.drawBox(vpMatrix, x, 0.5f, obs.z, 1.05f, 1.0f, 0.95f, 0f, 0f, 0f, boxColor)
                ObstacleType.BENCH -> gl.drawBox(vpMatrix, x, 0.45f, obs.z, 1.48f, 0.72f, 0.72f, 0f, 0f, 0f, woodColor)
                ObstacleType.CONE -> gl.drawBox(vpMatrix, x, 0.42f, obs.z, 0.55f, 0.84f, 0.55f, 0f, 0f, 0f, coneColor)
                ObstacleType.LOG -> {
                    gl.drawBox(vpMatrix, x, 0.34f, obs.z, 1.46f, 0.64f, 0.64f, 0f, 0f, 0f, woodColor)
                    gl.drawBox(vpMatrix, x + 0.42f, 0.68f, obs.z, 0.22f, 0.22f, 0.22f, 0f, 0f, 0f, canopyGreen)
                }
                ObstacleType.BARRIER -> {
                    gl.drawBox(vpMatrix, x - 0.72f, 1.02f, obs.z, 0.12f, 2.04f, 0.12f, 0f, 0f, 0f, metalColor)
                    gl.drawBox(vpMatrix, x + 0.72f, 1.02f, obs.z, 0.12f, 2.04f, 0.12f, 0f, 0f, 0f, metalColor)
                    gl.drawBox(vpMatrix, x, 1.48f, obs.z, 1.62f, 0.40f, 0.20f, 0f, 0f, 0f, warnColor)
                }
                ObstacleType.DESK -> gl.drawBox(vpMatrix, x, 0.95f, obs.z, 1.42f, 1.90f, 0.95f, 0f, 0f, 0f, metalColor)
                ObstacleType.TREE_RAMP -> gl.drawBox(vpMatrix, x, ELEVATED_DECK_Y * 0.5f, obs.z, 1.65f, 0.22f, 7.6f, 19.5f, 0f, 0f, woodColor)
                ObstacleType.TREE_DECK -> {
                    val cz = obs.z - obs.elevatedLength * 0.5f
                    gl.drawBox(vpMatrix, x, ELEVATED_DECK_Y - 0.12f, cz, 1.76f, 0.24f, obs.elevatedLength, 0f, 0f, 0f, woodColor)
                    gl.drawBox(vpMatrix, x - 0.92f, ELEVATED_DECK_Y + 0.18f, cz, 0.24f, 0.24f, obs.elevatedLength, 0f, 0f, 0f, canopyGreen)
                    gl.drawBox(vpMatrix, x + 0.92f, ELEVATED_DECK_Y + 0.18f, cz, 0.24f, 0.24f, obs.elevatedLength, 0f, 0f, 0f, canopyGreen)
                }
            }
        }
    }

    fun reset() {
        pool.forEach { it.active = false }
        distanceToNext = 24f
    }
}
