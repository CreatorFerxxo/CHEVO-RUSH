package com.uane.chevorush.world

import com.uane.chevorush.engine.GlPrimitives
import com.uane.chevorush.player.PlayerController
import kotlin.math.abs
import kotlin.math.sin
import kotlin.random.Random

enum class PowerUpType { CHARGY, CHEVO_EXAMEN, EL_100 }

data class PowerUpSlot(
    var active: Boolean = false,
    var type: PowerUpType = PowerUpType.CHARGY,
    var x: Float = 0f,
    var baseY: Float = 0f,
    var z: Float = -100f
)

class PowerUpManager {
    private val slot = PowerUpSlot()
    private var distanceToNext = 46f

    private val darkBattery = floatArrayOf(0.06f, 0.09f, 0.16f, 1f)
    private val cyanLed = floatArrayOf(0.22f, 0.74f, 0.97f, 1f)
    private val paperWhite = floatArrayOf(1f, 0.99f, 0.97f, 1f)
    private val redHeader = floatArrayOf(0.86f, 0.15f, 0.15f, 1f)
    private val goldBadge = floatArrayOf(0.98f, 0.80f, 0.08f, 1f)

    fun trySpawn(openLane: Int, spawnZ: Float, baseY: Float = 0f) {
        if (slot.active) return
        distanceToNext -= 20f
        if (distanceToNext <= 0f) {
            slot.active = true
            val roll = Random.nextFloat()
            slot.type = when {
                roll < 0.42f -> PowerUpType.CHARGY
                roll < 0.78f -> PowerUpType.CHEVO_EXAMEN
                else -> PowerUpType.EL_100
            }
            slot.x = PlayerController.LANE_X[openLane]
            slot.baseY = baseY
            slot.z = spawnZ - 4f
            distanceToNext = 62f
        }
    }

    fun update(speed: Float, dt: Float, px: Float, py: Float, onCollected: (PowerUpType) -> Unit) {
        if (!slot.active) return
        slot.z += speed * dt
        if (slot.z > 10f) {
            slot.active = false
            return
        }
        val itemCenterY = slot.baseY + 1.05f
        if (abs(px - slot.x) < 1.05f && abs(py + 0.85f - itemCenterY) < 1.45f && abs(slot.z) < 1.05f) {
            slot.active = false
            onCollected(slot.type)
        }
    }

    fun draw(gl: GlPrimitives, vpMatrix: FloatArray, elapsed: Float) {
        if (!slot.active) return
        val y = slot.baseY + 1.06f + sin(elapsed * 4.5f) * 0.12f
        val rot = (elapsed * 120f) % 360f
        when (slot.type) {
            PowerUpType.CHARGY -> {
                gl.drawBox(vpMatrix, slot.x, y, slot.z, 0.65f, 0.96f, 0.24f, 0f, rot, 0f, darkBattery)
                gl.drawBox(vpMatrix, slot.x, y + 0.32f, slot.z, 0.42f, 0.08f, 0.26f, 0f, rot, 0f, cyanLed)
            }
            PowerUpType.CHEVO_EXAMEN -> {
                gl.drawBox(vpMatrix, slot.x, y, slot.z, 0.78f, 1.0f, 0.06f, 0f, rot, -6f, paperWhite)
                gl.drawBox(vpMatrix, slot.x, y + 0.42f, slot.z, 0.78f, 0.18f, 0.07f, 0f, rot, -6f, redHeader)
            }
            PowerUpType.EL_100 -> {
                gl.drawBox(vpMatrix, slot.x, y, slot.z, 0.92f, 0.62f, 0.18f, 0f, rot, 0f, goldBadge)
                gl.drawBox(vpMatrix, slot.x - 0.66f, y + 0.10f, slot.z, 0.44f, 0.22f, 0.08f, 0f, rot, 14f, paperWhite)
                gl.drawBox(vpMatrix, slot.x + 0.66f, y + 0.10f, slot.z, 0.44f, 0.22f, 0.08f, 0f, rot, -14f, paperWhite)
            }
        }
    }

    fun reset() {
        slot.active = false
        distanceToNext = 46f
    }
}
