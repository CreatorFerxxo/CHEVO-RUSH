package com.uane.chevorush.world

import com.uane.chevorush.data.ScenarioId
import com.uane.chevorush.engine.GlPrimitives

class ScenarioManager {
    private val segmentLength = 14f
    private val segmentCount = 8
    private val segmentZs = FloatArray(segmentCount) { i -> 7f - i * segmentLength }

    private val creamFloor = floatArrayOf(0.89f, 0.83f, 0.73f, 1f)
    private val patioPaver = floatArrayOf(0.73f, 0.45f, 0.41f, 1f)
    private val darkBorder = floatArrayOf(0.17f, 0.15f, 0.14f, 1f)
    private val brownTile = floatArrayOf(0.49f, 0.34f, 0.26f, 1f)
    private val coralRed = floatArrayOf(0.84f, 0.27f, 0.31f, 1f)
    private val creamWall = floatArrayOf(0.94f, 0.92f, 0.86f, 1f)
    private val glassGreen = floatArrayOf(0.14f, 0.52f, 0.48f, 1f)
    private val grassGreen = floatArrayOf(0.28f, 0.56f, 0.20f, 1f)
    private val whiteBark = floatArrayOf(0.93f, 0.93f, 0.90f, 1f)
    private val mahoganyDoor = floatArrayOf(0.27f, 0.14f, 0.09f, 1f)
    private val lockerGrey = floatArrayOf(0.39f, 0.45f, 0.55f, 1f)
    private val skylight = floatArrayOf(1f, 0.98f, 0.92f, 1f)

    fun update(speed: Float, dt: Float) {
        val travel = speed * dt
        var minZ = Float.MAX_VALUE
        for (i in segmentZs.indices) {
            segmentZs[i] += travel
            if (segmentZs[i] < minZ) minZ = segmentZs[i]
        }
        for (i in segmentZs.indices) {
            if (segmentZs[i] > 18f) {
                segmentZs[i] = minZ - segmentLength
                minZ = segmentZs[i]
            }
        }
    }

    fun draw(gl: GlPrimitives, vpMatrix: FloatArray, scenarioId: ScenarioId) {
        for (i in segmentZs.indices) {
            val z = segmentZs[i]
            val floorCol = when (scenarioId) {
                ScenarioId.RUTA_UANE -> patioPaver
                ScenarioId.OASIS_UNIVERSITARIO -> if (i % 2 == 0) patioPaver else grassGreen
                ScenarioId.ZONA_ACADEMICA -> creamFloor
            }
            gl.drawBox(vpMatrix, 0f, -0.05f, z, 8.8f, 0.1f, segmentLength, 0f, 0f, 0f, floorCol)

            when (scenarioId) {
                ScenarioId.RUTA_UANE -> {
                    gl.drawBox(vpMatrix, -8f, -0.06f, z, 7f, 0.08f, segmentLength, 0f, 0f, 0f, grassGreen)
                    gl.drawBox(vpMatrix, 8f, -0.06f, z, 7f, 0.08f, segmentLength, 0f, 0f, 0f, grassGreen)
                    if (i == 0) {
                        // Start right beside the UANE green-glass rotunda
                        gl.drawBox(vpMatrix, 0f, 4.4f, z + 3f, 6.4f, 1.3f, 3.2f, 0f, 0f, 0f, coralRed)
                        gl.drawBox(vpMatrix, -4.6f, 2.5f, z + 3f, 2.2f, 4.8f, 3.2f, 0f, 0f, 0f, glassGreen)
                        gl.drawBox(vpMatrix, 4.6f, 2.5f, z + 3f, 2.2f, 4.8f, 3.2f, 0f, 0f, 0f, glassGreen)
                    } else {
                        gl.drawBox(vpMatrix, -7.8f, 3.0f, z, 2.4f, 6.0f, segmentLength - 2f, 0f, 0f, 0f, creamWall)
                        gl.drawBox(vpMatrix, 7.8f, 3.0f, z, 2.4f, 6.0f, segmentLength - 2f, 0f, 0f, 0f, creamWall)
                        gl.drawBox(vpMatrix, -5.0f, 3.0f, z - 3f, 0.55f, 6.0f, 0.55f, 0f, 0f, 0f, coralRed)
                        gl.drawBox(vpMatrix, 5.0f, 3.0f, z - 3f, 0.55f, 6.0f, 0.55f, 0f, 0f, 0f, coralRed)
                    }
                }
                ScenarioId.OASIS_UNIVERSITARIO -> {
                    gl.drawBox(vpMatrix, -8f, -0.06f, z, 7f, 0.08f, segmentLength, 0f, 0f, 0f, grassGreen)
                    gl.drawBox(vpMatrix, 8f, -0.06f, z, 7f, 0.08f, segmentLength, 0f, 0f, 0f, grassGreen)
                    // Whitewashed tree trunks + circular dark picnic tables
                    gl.drawBox(vpMatrix, -5.8f, 1.4f, z - 2f, 0.45f, 2.8f, 0.45f, 0f, 0f, 0f, whiteBark)
                    gl.drawBox(vpMatrix, 5.8f, 1.4f, z + 1f, 0.45f, 2.8f, 0.45f, 0f, 0f, 0f, whiteBark)
                    gl.drawBox(vpMatrix, -5.8f, 3.4f, z - 2f, 2.6f, 1.8f, 2.6f, 0f, 0f, 0f, grassGreen)
                    gl.drawBox(vpMatrix, 5.8f, 3.4f, z + 1f, 2.6f, 1.8f, 2.6f, 0f, 0f, 0f, grassGreen)
                    gl.drawBox(vpMatrix, -5.2f, 0.72f, z + 3f, 1.4f, 0.12f, 1.4f, 0f, 0f, 0f, darkBorder)
                    gl.drawBox(vpMatrix, 5.2f, 0.72f, z - 3f, 1.4f, 0.12f, 1.4f, 0f, 0f, 0f, darkBorder)
                }
                ScenarioId.ZONA_ACADEMICA -> {
                    gl.drawBox(vpMatrix, -4.05f, 0.02f, z, 0.45f, 0.04f, segmentLength, 0f, 0f, 0f, darkBorder)
                    gl.drawBox(vpMatrix, 4.05f, 0.02f, z, 0.45f, 0.04f, segmentLength, 0f, 0f, 0f, darkBorder)
                    gl.drawBox(vpMatrix, -4.5f, 2.8f, z, 0.4f, 5.6f, segmentLength, 0f, 0f, 0f, brownTile)
                    gl.drawBox(vpMatrix, 4.5f, 2.8f, z, 0.4f, 5.6f, segmentLength, 0f, 0f, 0f, if (i % 2 == 0) coralRed else brownTile)
                    gl.drawBox(vpMatrix, -4.2f, 1.3f, z + 1.5f, 0.14f, 2.6f, 1.3f, 0f, 0f, 0f, mahoganyDoor)
                    gl.drawBox(vpMatrix, 4.0f, 1.1f, z - 2f, 0.65f, 2.2f, 2.1f, 0f, 0f, 0f, lockerGrey)
                    gl.drawBox(vpMatrix, 0f, 6.1f, z, 7.6f, 0.12f, segmentLength, 0f, 0f, 0f, skylight)
                }
            }
        }
    }

    fun reset() {
        for (i in segmentZs.indices) {
            segmentZs[i] = 7f - i * segmentLength
        }
    }
}
