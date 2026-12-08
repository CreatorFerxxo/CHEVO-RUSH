package com.uane.chevorush.player

import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin

enum class CharacterAnimState {
    IDLE,
    RUN,
    JUMP,
    SLIDE,
    FLY,
    CRASH,
    CELEBRATE
}

data class ChevoPose(
    val bodyY: Float = 0f,
    val bodyTiltX: Float = 0f,
    val armSwing: Float = 0f,
    val legSwing: Float = 0f,
    val armsRaised: Float = 0f
)

object CharacterAnimations {
    fun computePose(state: CharacterAnimState, elapsed: Float, runDistance: Float): ChevoPose {
        return when (state) {
            CharacterAnimState.IDLE -> ChevoPose(
                bodyY = sin(elapsed * 2.4f) * 0.02f,
                armSwing = sin(elapsed * 2.4f) * 4f
            )
            CharacterAnimState.RUN -> {
                val phase = runDistance * 1.15f
                val swing = sin(phase) * 48f
                ChevoPose(
                    bodyY = abs(cos(phase)) * 0.08f,
                    bodyTiltX = 10f,
                    armSwing = swing,
                    legSwing = swing
                )
            }
            CharacterAnimState.JUMP -> ChevoPose(
                bodyTiltX = 5f,
                legSwing = 32f,
                armsRaised = -75f
            )
            CharacterAnimState.SLIDE -> ChevoPose(
                bodyY = -0.32f,
                bodyTiltX = -26f,
                armSwing = 32f,
                legSwing = 52f
            )
            CharacterAnimState.FLY -> ChevoPose(
                bodyY = sin(elapsed * 5.2f) * 0.08f,
                bodyTiltX = 24f,
                legSwing = sin(elapsed * 6f) * 14f,
                armsRaised = -135f
            )
            CharacterAnimState.CELEBRATE -> ChevoPose(
                bodyY = abs(sin(elapsed * 8f)) * 0.16f,
                armsRaised = -140f + sin(elapsed * 12f) * 15f
            )
            CharacterAnimState.CRASH -> ChevoPose(
                bodyY = -0.25f,
                bodyTiltX = -82f,
                armsRaised = -50f
            )
        }
    }
}
