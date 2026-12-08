package com.uane.chevorush.world

import com.uane.chevorush.engine.GlPrimitives
import com.uane.chevorush.player.PlayerController
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.sin

data class CoinSlot(
    var active: Boolean = false,
    var isAerial: Boolean = false,
    var x: Float = 0f,
    var y: Float = 0.78f,
    var z: Float = -100f
)

class CoinManager {
    private val pool = List(54) { CoinSlot() }
    private val goldColor = floatArrayOf(0.96f, 0.62f, 0.04f, 1f)

    fun spawnTrail(
        lane: Int,
        startZ: Float,
        count: Int,
        heightY: Float = 0.78f,
        stepZ: Float = 2.1f,
        isAerial: Boolean = false
    ) {
        var spawned = 0
        for (slot in pool) {
            if (slot.active) continue
            slot.active = true
            slot.isAerial = isAerial
            slot.x = PlayerController.LANE_X[lane]
            slot.y = heightY
            slot.z = startZ - spawned * stepZ
            spawned++
            if (spawned >= count) break
        }
    }

    fun retireAerialCoins() {
        for (c in pool) {
            if (c.active && c.isAerial) {
                c.active = false
                c.isAerial = false
            }
        }
    }

    fun update(
        speed: Float,
        dt: Float,
        px: Float,
        py: Float,
        magnetActive: Boolean,
        el100Active: Boolean,
        onCollected: () -> Unit
    ) {
        val travel = speed * dt
        val pullAlpha = 1f - exp(-12f * dt)
        for (c in pool) {
            if (!c.active) continue
            c.z += travel
            if (c.z > 10f) {
                c.active = false
                c.isAerial = false
                continue
            }
            val allowMagnet = magnetActive && (el100Active || !c.isAerial) && abs(c.y - (py + 0.9f)) < 2.2f
            if (allowMagnet && c.z > -16f && c.z < 3f) {
                c.x += (px - c.x) * pullAlpha
                c.y += ((py + 0.9f) - c.y) * pullAlpha
            }
            if (abs(px - c.x) < 1.0f && abs(py + 0.85f - c.y) < 1.15f && abs(c.z) < 1.0f) {
                c.active = false
                c.isAerial = false
                onCollected()
            }
        }
    }

    fun draw(gl: GlPrimitives, vpMatrix: FloatArray, elapsed: Float) {
        val rot = (elapsed * 180f) % 360f
        for (c in pool) {
            if (!c.active) continue
            val bob = sin(elapsed * 5f + c.z * 0.3f) * 0.08f
            gl.drawBox(vpMatrix, c.x, c.y + bob, c.z, 0.42f, 0.42f, 0.10f, 0f, rot, 0f, goldColor)
        }
    }

    fun reset() {
        pool.forEach { it.active = false }
    }
}
