package com.uane.chevorush.player

import kotlin.math.exp
import kotlin.math.max
import kotlin.math.min

class PlayerController {
    companion object {
        val LANE_X = floatArrayOf(-2.2f, 0f, 2.2f)
        const val JUMP_VELOCITY = 13.6f
        const val GRAVITY = 34.0f
        const val SLIDE_DURATION = 0.65f
        const val SLIDE_COOLDOWN = 0.35f
        const val EL_100_FLIGHT_Y = 4.35f
    }

    var currentLane: Int = 1
        private set
    var x: Float = 0f
        private set
    var y: Float = 0f
        private set
    var velocityY: Float = 0f
        private set
    var isGrounded: Boolean = true
        private set
    var slideTimer: Float = 0f
        private set
    var slideCooldownTimer: Float = 0f
        private set
    var runCycleDistance: Float = 0f
        private set

    fun moveLane(delta: Int): Boolean {
        val next = (currentLane + delta).coerceIn(0, 2)
        if (next != currentLane) {
            currentLane = next
            return true
        }
        return false
    }

    fun jump(): Boolean {
        if (isGrounded) {
            isGrounded = false
            if (slideTimer > 0f) {
                slideTimer = 0f
                slideCooldownTimer = SLIDE_COOLDOWN
            }
            velocityY = JUMP_VELOCITY
            return true
        }
        return false
    }

    fun slide(): Boolean {
        if (slideTimer > 0f || slideCooldownTimer > 0f) return false
        if (!isGrounded) {
            velocityY = min(velocityY, -22f)
        }
        slideTimer = SLIDE_DURATION
        return true
    }

    fun update(dt: Float, speed: Float, supportY: Float = 0f, flying: Boolean = false) {
        runCycleDistance += speed * dt
        val targetX = LANE_X[currentLane]
        val alpha = 1f - exp(-16f * dt)
        x += (targetX - x) * alpha

        if (flying) {
            val flyAlpha = 1f - exp(-7f * dt)
            y += (EL_100_FLIGHT_Y - y) * flyAlpha
            velocityY = 0f
            isGrounded = false
            slideTimer = 0f
            slideCooldownTimer = 0f
            return
        }

        if (slideTimer > 0f) {
            slideTimer = max(0f, slideTimer - dt)
            if (slideTimer == 0f) {
                slideCooldownTimer = SLIDE_COOLDOWN
            }
        } else if (slideCooldownTimer > 0f) {
            slideCooldownTimer = max(0f, slideCooldownTimer - dt)
        }

        if (isGrounded && y <= supportY + 0.35f && supportY > 0f) {
            y = supportY
        } else if (isGrounded && y > supportY + 0.25f) {
            isGrounded = false
        }

        if (!isGrounded) {
            velocityY -= GRAVITY * dt
            y += velocityY * dt
            if (y <= supportY) {
                y = supportY
                velocityY = 0f
                isGrounded = true
            }
        }
    }

    fun beginDescendFromFlight() {
        isGrounded = false
        velocityY = -4.0f
    }

    fun isSliding(): Boolean = slideTimer > 0f

    fun reset() {
        currentLane = 1
        x = 0f
        y = 0f
        velocityY = 0f
        isGrounded = true
        slideTimer = 0f
        slideCooldownTimer = 0f
        runCycleDistance = 0f
    }
}
