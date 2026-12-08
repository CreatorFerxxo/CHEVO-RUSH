package com.uane.chevorush.player

import com.uane.chevorush.data.CharacterId
import com.uane.chevorush.data.SkinConfig
import com.uane.chevorush.data.SkinId
import com.uane.chevorush.engine.GlPrimitives
import kotlin.math.cos
import kotlin.math.sin

class ChevoCharacter {
    private val skinTone = floatArrayOf(0.84f, 0.63f, 0.48f, 1f)
    private val hairColor = floatArrayOf(0.11f, 0.10f, 0.09f, 1f)
    private val glassesColor = floatArrayOf(0.06f, 0.09f, 0.16f, 1f)
    private val goldColor = floatArrayOf(0.98f, 0.80f, 0.08f, 1f)
    private val paletaBlue = floatArrayOf(0.11f, 0.31f, 0.85f, 1f)
    private val paletaRed = floatArrayOf(0.86f, 0.15f, 0.15f, 1f)
    private val potatoSpot = floatArrayOf(0.47f, 0.31f, 0.15f, 1f)
    private val ratPink = floatArrayOf(0.96f, 0.66f, 0.72f, 1f)
    private val shieldColor = floatArrayOf(0.22f, 0.74f, 0.97f, 0.28f)

    fun draw(
        gl: GlPrimitives,
        vpMatrix: FloatArray,
        px: Float,
        py: Float,
        rotYDeg: Float,
        skin: SkinConfig,
        pose: ChevoPose,
        hasPowerBank: Boolean,
        elapsed: Float
    ) {
        val baseY = py + pose.bodyY
        val isGold = skin.id == SkinId.CHEVO_DORADO

        // Legs + sneakers
        gl.drawBox(vpMatrix, px - 0.15f, baseY + 0.36f, 0f, 0.18f, 0.62f, 0.18f, pose.legSwing, rotYDeg, 0f, skin.pantsColor)
        gl.drawBox(vpMatrix, px + 0.15f, baseY + 0.36f, 0f, 0.18f, 0.62f, 0.18f, -pose.legSwing, rotYDeg, 0f, skin.pantsColor)
        gl.drawBox(vpMatrix, px - 0.15f, baseY + 0.06f, 0.04f, 0.18f, 0.12f, 0.28f, 0f, rotYDeg, 0f, skin.shoeColor)
        gl.drawBox(vpMatrix, px + 0.15f, baseY + 0.06f, 0.04f, 0.18f, 0.12f, 0.28f, 0f, rotYDeg, 0f, skin.shoeColor)

        when (skin.characterId) {
            CharacterId.CEMENTITO -> {
                // Cementito Cruz Azul independent rig (sack torso + red cap + friendly eyes)
                gl.drawBox(vpMatrix, px, baseY + 1.12f, 0f, 0.68f, 0.84f, 0.38f, pose.bodyTiltX, rotYDeg, 0f, skin.jacketColor)
                gl.drawBox(vpMatrix, px, baseY + 1.35f, 0.195f, 0.66f, 0.18f, 0.02f, pose.bodyTiltX, rotYDeg, 0f, skin.shirtColor)
                gl.drawBox(vpMatrix, px, baseY + 0.86f, 0.195f, 0.66f, 0.14f, 0.02f, pose.bodyTiltX, rotYDeg, 0f, skin.tieColor)
                gl.drawBox(vpMatrix, px, baseY + 1.60f, 0.02f, 0.44f, 0.16f, 0.44f, 0f, rotYDeg, 0f, skin.tieColor)
            }
            CharacterId.RATITA -> {
                // Ratita Papa independent rig (brown tuber potato body + mouse ears + tail)
                gl.drawBox(vpMatrix, px, baseY + 1.04f, 0f, 0.66f, 0.68f, 0.56f, pose.bodyTiltX, rotYDeg, 0f, skin.jacketColor)
                gl.drawBox(vpMatrix, px - 0.16f, baseY + 1.12f, 0.28f, 0.09f, 0.09f, 0.04f, 0f, rotYDeg, 0f, potatoSpot)
                gl.drawBox(vpMatrix, px, baseY + 1.56f, 0.04f, 0.42f, 0.40f, 0.44f, pose.bodyTiltX * 0.3f, rotYDeg, 0f, skin.shirtColor)
                gl.drawBox(vpMatrix, px - 0.20f, baseY + 1.80f, 0f, 0.18f, 0.18f, 0.06f, 0f, rotYDeg, 0f, skin.shirtColor)
                gl.drawBox(vpMatrix, px + 0.20f, baseY + 1.80f, 0f, 0.18f, 0.18f, 0.06f, 0f, rotYDeg, 0f, skin.shirtColor)
                gl.drawBox(vpMatrix, px, baseY + 0.90f, -0.38f, 0.06f, 0.06f, 0.42f, 0.35f, rotYDeg, 0f, ratPink)
            }
            CharacterId.CHEVO -> {
                val torsoWidth = if (skin.id == SkinId.CHEVO_PAPA || skin.id == SkinId.CHEVO_MAZAPAN) 0.68f else 0.58f
                gl.drawBox(vpMatrix, px, baseY + 1.02f, 0f, torsoWidth, 0.64f, 0.38f, pose.bodyTiltX, rotYDeg, 0f, skin.jacketColor)

                when (skin.id) {
                    SkinId.CHEVO_PALETA -> {
                        gl.drawBox(vpMatrix, px - 0.13f, baseY + 1.15f, 0.20f, 0.15f, 0.15f, 0.04f, pose.bodyTiltX, rotYDeg, 0f, paletaBlue)
                        gl.drawBox(vpMatrix, px + 0.13f, baseY + 1.15f, 0.20f, 0.15f, 0.15f, 0.04f, pose.bodyTiltX, rotYDeg, 0f, paletaBlue)
                        gl.drawBox(vpMatrix, px, baseY + 0.91f, 0.20f, 0.28f, 0.20f, 0.05f, pose.bodyTiltX, rotYDeg, 0f, paletaRed)
                    }
                    SkinId.CHEVO_PAPA -> {
                        gl.drawBox(vpMatrix, px - 0.18f, baseY + 1.08f, 0.20f, 0.09f, 0.09f, 0.04f, pose.bodyTiltX, rotYDeg, 0f, potatoSpot)
                        gl.drawBox(vpMatrix, px + 0.16f, baseY + 0.92f, -0.20f, 0.09f, 0.09f, 0.04f, pose.bodyTiltX, rotYDeg, 0f, potatoSpot)
                    }
                    else -> {
                        // V-neck sweater + striped collared shirt
                        gl.drawBox(vpMatrix, px, baseY + 1.04f, 0.19f, 0.22f, 0.48f, 0.03f, pose.bodyTiltX, rotYDeg, 0f, skin.tieColor)
                        gl.drawBox(vpMatrix, px, baseY + 1.24f, 0.195f, 0.18f, 0.14f, 0.03f, pose.bodyTiltX, rotYDeg, 0f, skin.shirtColor)
                    }
                }

                val headColor = if (isGold) goldColor else skinTone
                val hair = if (isGold) skin.pantsColor else hairColor
                val glasses = if (isGold) goldColor else glassesColor
                gl.drawBox(vpMatrix, px, baseY + 1.58f, 0f, 0.44f, 0.46f, 0.42f, pose.bodyTiltX * 0.4f, rotYDeg, 0f, headColor)
                gl.drawBox(vpMatrix, px, baseY + 1.79f, -0.02f, 0.46f, 0.14f, 0.44f, pose.bodyTiltX * 0.4f, rotYDeg, 0f, hair)
                gl.drawBox(vpMatrix, px - 0.10f, baseY + 1.60f, 0.22f, 0.15f, 0.10f, 0.04f, 0f, rotYDeg, 0f, glasses)
                gl.drawBox(vpMatrix, px + 0.10f, baseY + 1.60f, 0.22f, 0.15f, 0.10f, 0.04f, 0f, rotYDeg, 0f, glasses)
                gl.drawBox(vpMatrix, px, baseY + 1.60f, 0.22f, 0.06f, 0.03f, 0.03f, 0f, rotYDeg, 0f, glasses)
            }
        }

        // Arms
        val armAngleL = if (pose.armsRaised != 0f) pose.armsRaised else -pose.armSwing
        val armAngleR = if (pose.armsRaised != 0f) pose.armsRaised else pose.armSwing
        gl.drawBox(vpMatrix, px - 0.40f, baseY + 1.02f, 0f, 0.15f, 0.54f, 0.15f, armAngleL, rotYDeg, 0f, skin.sleeveColor)
        gl.drawBox(vpMatrix, px + 0.40f, baseY + 1.02f, 0f, 0.15f, 0.54f, 0.15f, armAngleR, rotYDeg, 0f, skin.sleeveColor)

        if (isGold) {
            for (i in 0 until 4) {
                val a = elapsed * 3f + i * 1.57f
                gl.drawBox(vpMatrix, px + cos(a) * 0.68f, baseY + 1.1f + (i % 2) * 0.4f, sin(a) * 0.68f, 0.1f, 0.1f, 0.1f, a, a, 0f, goldColor)
            }
        }

        if (hasPowerBank) {
            gl.drawBox(vpMatrix, px, baseY + 0.95f, 0f, 1.08f, 1.85f, 1.08f, 0f, 0f, 0f, shieldColor)
        }
    }
}
