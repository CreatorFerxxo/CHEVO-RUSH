package com.uane.chevorush.data

import android.content.Context
import android.content.SharedPreferences

data class SaveData(
    val chuchacoins: Int = 0,
    val bestDistance: Int = 0,
    val bestScore0To100: Int = 0,
    val unlockedSkins: Set<SkinId> = setOf(SkinId.CHEVO_CLASICO),
    val selectedCharacter: CharacterId = CharacterId.CHEVO,
    val selectedChevoSkin: SkinId = SkinId.CHEVO_CLASICO,
    val unlockedScenarios: Set<ScenarioId> = setOf(ScenarioId.RUTA_UANE),
    val completedZones: Set<ScenarioId> = emptySet(),
    val buildingStages: Map<String, Int> = emptyMap(),
    val selectedScenario: ScenarioId = ScenarioId.RUTA_UANE,
    val musicEnabled: Boolean = true,
    val sfxEnabled: Boolean = true,
    val masterVolume: Float = 0.75f,
    val highQuality: Boolean = true,
    val totalRuns: Int = 0,
    val powerBanksCollected: Int = 0,
    val el100Collected: Int = 0,
    val skipBuildAnimations: Boolean = false
)

class SaveManager(context: Context) {
    private val prefs: SharedPreferences =
        context.getSharedPreferences("chevo_rush_prefs_v4", Context.MODE_PRIVATE)
    private val legacyPrefs: SharedPreferences =
        context.getSharedPreferences("chevo_rush_prefs_v3", Context.MODE_PRIVATE)

    fun load(): SaveData {
        val unlockedRaw = prefs.getStringSet("unlocked_skins", null)
            ?: legacyPrefs.getStringSet("unlocked_skins", setOf(SkinId.CHEVO_CLASICO.name))
            ?: setOf(SkinId.CHEVO_CLASICO.name)
        val unlockedSkins = unlockedRaw.mapNotNull { runCatching { SkinId.valueOf(it) }.getOrNull() }
            .toMutableSet()
            .apply { add(SkinId.CHEVO_CLASICO) }

        val selectedChar = runCatching {
            CharacterId.valueOf(prefs.getString("selected_character", CharacterId.CHEVO.name) ?: "")
        }.getOrDefault(CharacterId.CHEVO)

        val selectedChevoSkin = runCatching {
            SkinId.valueOf(prefs.getString("selected_chevo_skin", SkinId.CHEVO_CLASICO.name) ?: "")
        }.getOrDefault(SkinId.CHEVO_CLASICO).let {
            if (unlockedSkins.contains(it) && it.name.startsWith("CHEVO_")) it else SkinId.CHEVO_CLASICO
        }

        val unlockedScenariosRaw = prefs.getStringSet("unlocked_scenarios", setOf(ScenarioId.RUTA_UANE.name))
            ?: setOf(ScenarioId.RUTA_UANE.name)
        val unlockedScenarios = unlockedScenariosRaw.mapNotNull { runCatching { ScenarioId.valueOf(it) }.getOrNull() }
            .toMutableSet()
            .apply { add(ScenarioId.RUTA_UANE) }

        val completedZonesRaw = prefs.getStringSet("completed_zones", emptySet()) ?: emptySet()
        val completedZones = completedZonesRaw.mapNotNull { runCatching { ScenarioId.valueOf(it) }.getOrNull() }.toSet()

        val stagesMap = mutableMapOf<String, Int>()
        ConstructionConfig.zoneBuildings.values.flatten().forEach { spec ->
            val st = prefs.getInt("bld_${spec.id}", 0).coerceIn(0, ConstructionConfig.MAX_STAGE)
            if (st > 0) stagesMap[spec.id] = st
        }

        val selectedScenario = runCatching {
            ScenarioId.valueOf(prefs.getString("selected_scenario", ScenarioId.RUTA_UANE.name) ?: "")
        }.getOrDefault(ScenarioId.RUTA_UANE).let {
            if (unlockedScenarios.contains(it)) it else ScenarioId.RUTA_UANE
        }

        val coins = if (prefs.contains("chuchacoins")) {
            prefs.getInt("chuchacoins", 0)
        } else {
            legacyPrefs.getInt("chucacoins", 0)
        }

        return SaveData(
            chuchacoins = coins,
            bestDistance = prefs.getInt("best_distance", legacyPrefs.getInt("best_distance", 0)),
            bestScore0To100 = prefs.getInt("best_score_100", 0),
            unlockedSkins = unlockedSkins,
            selectedCharacter = selectedChar,
            selectedChevoSkin = selectedChevoSkin,
            unlockedScenarios = unlockedScenarios,
            completedZones = completedZones,
            buildingStages = stagesMap,
            selectedScenario = selectedScenario,
            musicEnabled = prefs.getBoolean("music_enabled", true),
            sfxEnabled = prefs.getBoolean("sfx_enabled", true),
            masterVolume = prefs.getFloat("master_volume", 0.75f).coerceIn(0f, 1f),
            highQuality = prefs.getBoolean("high_quality", true),
            totalRuns = prefs.getInt("total_runs", legacyPrefs.getInt("total_runs", 0)),
            powerBanksCollected = prefs.getInt("powerbanks_collected", 0),
            el100Collected = prefs.getInt("el100_collected", 0),
            skipBuildAnimations = prefs.getBoolean("skip_build_anims", false)
        )
    }

    fun save(data: SaveData) {
        val editor = prefs.edit()
            .putInt("chuchacoins", data.chuchacoins)
            .putInt("best_distance", data.bestDistance)
            .putInt("best_score_100", data.bestScore0To100)
            .putStringSet("unlocked_skins", data.unlockedSkins.map { it.name }.toSet())
            .putString("selected_character", data.selectedCharacter.name)
            .putString("selected_chevo_skin", data.selectedChevoSkin.name)
            .putStringSet("unlocked_scenarios", data.unlockedScenarios.map { it.name }.toSet())
            .putStringSet("completed_zones", data.completedZones.map { it.name }.toSet())
            .putString("selected_scenario", data.selectedScenario.name)
            .putBoolean("music_enabled", data.musicEnabled)
            .putBoolean("sfx_enabled", data.sfxEnabled)
            .putFloat("master_volume", data.masterVolume)
            .putBoolean("high_quality", data.highQuality)
            .putInt("total_runs", data.totalRuns)
            .putInt("powerbanks_collected", data.powerBanksCollected)
            .putInt("el100_collected", data.el100Collected)
            .putBoolean("skip_build_anims", data.skipBuildAnimations)

        data.buildingStages.forEach { (id, stage) ->
            editor.putInt("bld_$id", stage)
        }
        editor.apply()
    }
}
