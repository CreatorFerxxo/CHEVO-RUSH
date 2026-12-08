package com.uane.chevorush.audio

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import kotlin.concurrent.thread
import kotlin.math.PI
import kotlin.math.sin

enum class MusicTrack { NONE, LOBBY, GAMEPLAY }

class AudioManager {
    @Volatile var musicEnabled: Boolean = true
    @Volatile var sfxEnabled: Boolean = true
    @Volatile var masterVolume: Float = 0.75f

    @Volatile private var activeTrack: MusicTrack = MusicTrack.NONE
    @Volatile private var musicThreadRunning: Boolean = false

    fun configure(music: Boolean, sfx: Boolean, volume: Float) {
        musicEnabled = music
        sfxEnabled = sfx
        masterVolume = volume.coerceIn(0f, 1f)
        if (!musicEnabled) {
            stopMusic()
        }
    }

    fun setTrack(track: MusicTrack) {
        if (!musicEnabled || track == MusicTrack.NONE) {
            stopMusic()
            return
        }
        if (activeTrack == track && musicThreadRunning) return
        activeTrack = track
        startMusicLoop(track)
    }

    fun stopMusic() {
        musicThreadRunning = false
        activeTrack = MusicTrack.NONE
    }

    private fun startMusicLoop(track: MusicTrack) {
        musicThreadRunning = false
        musicThreadRunning = true
        thread(isDaemon = true) {
            val lobbyNotes = doubleArrayOf(523.25, 659.25, 587.33, 698.46, 659.25, 523.25, 587.33, 493.88)
            val gameNotes = doubleArrayOf(329.63, 392.0, 493.88, 659.25, 523.25, 392.0, 587.33, 440.0)
            val stepMs = if (track == MusicTrack.LOBBY) 260L else 170L
            var idx = 0
            while (musicThreadRunning && musicEnabled && activeTrack == track) {
                val freq = if (track == MusicTrack.LOBBY) lobbyNotes[idx % lobbyNotes.size] else gameNotes[idx % gameNotes.size]
                playPcm(freq, freq * 0.99, (stepMs * 0.75).toInt(), (2600f * masterVolume).toInt())
                idx++
                Thread.sleep(stepMs)
            }
        }
    }

    fun playJump() = playSfx(240.0, 520.0, 120)
    fun playSlide() = playSfx(320.0, 120.0, 140)
    fun playLaneSwitch() = playSfx(360.0, 440.0, 55)
    fun playCoin() = playSfx(880.0, 1320.0, 110)
    fun playPowerBank() = playSfx(330.0, 880.0, 220)
    fun playExamen() = playSfx(523.0, 1046.0, 240)
    fun playUnlockOrBuy() = playSfx(587.0, 1174.0, 220)
    fun playCrash() = playSfx(180.0, 55.0, 280)
    fun playClick() = playSfx(580.0, 620.0, 45)

    private fun playSfx(startFreq: Double, endFreq: Double, durationMs: Int) {
        if (!sfxEnabled) return
        thread(isDaemon = true) {
            playPcm(startFreq, endFreq, durationMs, (9000f * masterVolume).toInt())
        }
    }

    private fun playPcm(startFreq: Double, endFreq: Double, durationMs: Int, amplitude: Int) {
        if (amplitude <= 10) return
        val sampleRate = 22050
        val count = (sampleRate * (durationMs / 1000.0)).toInt().coerceAtLeast(1)
        val buffer = ShortArray(count)
        var phase = 0.0
        for (i in 0 until count) {
            val t = i.toDouble() / count
            val freq = startFreq + (endFreq - startFreq) * t
            phase += 2.0 * PI * freq / sampleRate
            val env = 1.0 - t
            buffer[i] = (sin(phase) * env * amplitude).toInt().toShort()
        }
        val track = AudioTrack.Builder()
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_GAME)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
            )
            .setAudioFormat(
                AudioFormat.Builder()
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setSampleRate(sampleRate)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                    .build()
            )
            .setBufferSizeInBytes(buffer.size * 2)
            .setTransferMode(AudioTrack.MODE_STATIC)
            .build()
        track.write(buffer, 0, buffer.size)
        track.play()
        Thread.sleep(durationMs.toLong() + 25L)
        runCatching {
            track.stop()
            track.release()
        }
    }
}
