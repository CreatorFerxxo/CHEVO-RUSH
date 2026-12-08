package com.uane.chevorush.engine

import com.uane.chevorush.data.ScenarioId
import kotlin.math.roundToInt

enum class GameState {
    TITLE,
    VESTIDOR,
    CONSTRUIR,
    STARTING,
    PLAYING,
    PAUSED,
    CRASHING,
    GAME_OVER
}

object ChevoPhrases {
    val phrases = listOf(
        "¡Soy la mera chucha cuerera!",
        "¡Soy la poderosa máquina cementera!",
        "¡Una persona muy cuca!",
        "¡Ponte las pilas en el campus!",
        "¡Vamos por ese 100 en UANE!"
    )
}

object RunScoring {
    fun computeScore0To100(
        distance: Int,
        itemsCollected: Int,
        powerUpsUsed: Int,
        obstaclesDodged: Int,
        stumbles: Int
    ): Int {
        val distPts = (distance.coerceAtLeast(0) / 650f * 40f).coerceAtMost(40f)
        val itemPts = (itemsCollected.coerceAtLeast(0) / 70f * 24f).coerceAtMost(24f)
        val dodgePts = (obstaclesDodged.coerceAtLeast(0) / 30f * 22f).coerceAtMost(22f)
        val powerPts = (powerUpsUsed.coerceAtLeast(0) * 4.5f).coerceAtMost(14f)
        val stumblePenalty = (stumbles.coerceAtLeast(0) * 5f).coerceAtMost(22f)
        return (distPts + itemPts + dodgePts + powerPts - stumblePenalty).roundToInt().coerceIn(0, 100)
    }

    fun rankLabelForScore(score: Int): Pair<Int, String> {
        val bucket = ((score.coerceIn(0, 100) / 10) * 10).coerceAtMost(100)
        val label = when (bucket) {
            0 -> "Intenta de nuevo"
            10 -> "Tú puedes"
            20 -> "Sigue mejorando"
            30 -> "Agarrando ritmo"
            40 -> "Buen esfuerzo"
            50 -> "¡Vas por buen camino!"
            60 -> "¡Muy bien!"
            70 -> "¡Excelente carrera!"
            80 -> "¡Nivel maestro!"
            90 -> "¡Casi perfecto!"
            else -> "¡Leyenda!"
        }
        return bucket to label
    }
}

object SpeedCurve {
    private const val REFERENCE_SPEED = 18.0f
    private val points = listOf(
        0f to 0.65f,
        30f to 0.72f,
        60f to 0.80f,
        120f to 0.90f,
        180f to 1.00f,
        240f to 1.10f,
        300f to 1.18f,
        360f to 1.25f,
        420f to 1.30f
    )

    fun multiplierAtTime(elapsedSec: Float): Float {
        val t = elapsedSec.coerceAtLeast(0f)
        if (t <= points.first().first) return points.first().second
        if (t >= points.last().first) return points.last().second
        for (i in 0 until points.size - 1) {
            val (t1, m1) = points[i]
            val (t2, m2) = points[i + 1]
            if (t in t1..t2) {
                val alpha = (t - t1) / (t2 - t1)
                return m1 + (m2 - m1) * alpha
            }
        }
        return points.last().second
    }

    fun calculateForwardSpeed(elapsedSec: Float, hasChargy: Boolean, scenario: ScenarioId): Float {
        val base = REFERENCE_SPEED * multiplierAtTime(elapsedSec) + scenario.speedBonus
        val clamped = base.coerceAtMost(REFERENCE_SPEED * 1.30f + 2.0f)
        return if (hasChargy) clamped + 4.2f else clamped
    }
}

class GameLoop {
    private var lastFrameNs: Long = 0L

    fun stepDeltaSeconds(): Float {
        val now = System.nanoTime()
        if (lastFrameNs == 0L) {
            lastFrameNs = now
            return 0.016f
        }
        val raw = (now - lastFrameNs) / 1_000_000_000f
        lastFrameNs = now
        return raw.coerceIn(0.001f, 0.05f)
    }

    fun resetClock() {
        lastFrameNs = System.nanoTime()
    }
}
