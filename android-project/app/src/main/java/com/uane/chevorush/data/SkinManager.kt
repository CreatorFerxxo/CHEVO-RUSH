package com.uane.chevorush.data

enum class CharacterId {
    CHEVO,
    CEMENTITO,
    RATITA
}

enum class SkinId {
    CHEVO_CLASICO,
    CHEVO_PALETA,
    CHEVO_LOTERIA,
    CHEVO_MAZAPAN,
    CHEVO_PAPA,
    CHEVO_DORADO,
    CEMENTITO_DEFAULT,
    RATITA_DEFAULT
}

enum class ScenarioId(
    val title: String,
    val subtitle: String,
    val order: Int,
    val speedBonus: Float
) {
    RUTA_UANE("1. RUTA UANE", "El Gran Pasillo", 1, 0f),
    OASIS_UNIVERSITARIO("2. OASIS UNIVERSITARIO", "La Zona Verde", 2, 0.65f),
    ZONA_ACADEMICA("3. ZONA ACADÉMICA", "El Circuito de los Edificios", 3, 1.25f)
}

data class BuildingSpec(
    val id: String,
    val zoneId: ScenarioId,
    val name: String,
    val basePrice: Int,
    val stageDescriptions: List<String>
)

object ConstructionConfig {
    val STAGE_MULTIPLIERS = floatArrayOf(1.0f, 1.5f, 2.2f, 3.2f, 4.5f)
    const val MAX_STAGE = 5
    const val TOTAL_STAGES_PER_ZONE = 15

    val zoneBuildings: Map<ScenarioId, List<BuildingSpec>> = mapOf(
        ScenarioId.RUTA_UANE to listOf(
            BuildingSpec(
                "ruta_rotonda",
                ScenarioId.RUTA_UANE,
                "Rotonda de Cristal UANE",
                110,
                listOf("Cimentación circular", "Escalera en espiral", "Cilindro de cristal verde", "Corona roja UANE", "Rotonda inaugurada")
            ),
            BuildingSpec(
                "ruta_andador",
                ScenarioId.RUTA_UANE,
                "Gran Pasillo y Quioscos",
                125,
                listOf("Trazo de adoquín rojo", "Bancas y jardineras", "Módulo OXXO Smart", "Escultura Corazón y Café", "Gran Pasillo completo")
            ),
            BuildingSpec(
                "ruta_portico",
                ScenarioId.RUTA_UANE,
                "Fachada Edificios 1–6",
                140,
                listOf("Losa y muros blancos", "Columnas rojas", "Techumbre del pórtico", "Estación CHARGY", "Acceso campus completo")
            )
        ),
        ScenarioId.OASIS_UNIVERSITARIO to listOf(
            BuildingSpec(
                "oasis_plazoleta",
                ScenarioId.OASIS_UNIVERSITARIO,
                "Plazoleta Verde y Mesas",
                240,
                listOf("Terracería y guarniciones", "Franjas de pasto verde", "Planchetas de adoquín", "Mesas circulares negras", "Plazoleta terminada")
            ),
            BuildingSpec(
                "oasis_vending",
                ScenarioId.OASIS_UNIVERSITARIO,
                "Isla GA Vending y CHARGY",
                265,
                listOf("Base eléctrica", "Techumbre ligera", "Máquinas GA Vending", "Tótem CHARGY Ponte las pilas", "Isla de snacks lista")
            ),
            BuildingSpec(
                "oasis_arboleda",
                ScenarioId.OASIS_UNIVERSITARIO,
                "Arboleda y Rutas Elevadas",
                290,
                listOf("Árboles con tronco blanco", "Rampa de acceso alta", "Pasarela entre copas", "Luminarias del jardín", "Oasis verde terminado")
            )
        ),
        ScenarioId.ZONA_ACADEMICA to listOf(
            BuildingSpec(
                "academica_atrio",
                ScenarioId.ZONA_ACADEMICA,
                "Atrio y Gran Tragaluz",
                420,
                listOf("Loseta crema y zoclo", "Balcón rojo coral", "Vigas café del tragaluz", "Ventanales y luminarias", "Atrio UANE terminado")
            ),
            BuildingSpec(
                "academica_circulacion",
                ScenarioId.ZONA_ACADEMICA,
                "Pasillos, Escaleras y Lockers",
                460,
                listOf("Pilastras rojas", "Puertas madera caoba", "Escaleras de huella oscura", "Lockers grises de 4 puertas", "Circulación lista")
            ),
            BuildingSpec(
                "academica_aulas",
                ScenarioId.ZONA_ACADEMICA,
                "Salones de Clase 1–6",
                500,
                listOf("Pizarrones blancos", "Mesas binarias de madera", "Sillas con respaldo negro", "Plafón LED y proyección", "Zona Académica lista")
            )
        )
    )

    fun getUpgradePrice(basePrice: Int, targetStage: Int): Int {
        if (targetStage !in 1..MAX_STAGE) return 0
        val raw = basePrice * STAGE_MULTIPLIERS[targetStage - 1]
        return (((raw / 10f).toInt()) * 10)
    }

    fun getZoneCompletedStages(zoneId: ScenarioId, stages: Map<String, Int>): Int {
        val list = zoneBuildings[zoneId].orEmpty()
        return list.sumOf { (stages[it.id] ?: 0).coerceIn(0, MAX_STAGE) }
    }

    fun nextZone(zoneId: ScenarioId): ScenarioId? {
        val all = ScenarioId.entries
        val idx = all.indexOf(zoneId)
        return if (idx >= 0 && idx + 1 < all.size) all[idx + 1] else null
    }
}

data class SkinConfig(
    val id: SkinId,
    val characterId: CharacterId,
    val name: String,
    val subtitle: String,
    val price: Int,
    val description: String,
    val jacketColor: FloatArray,
    val shirtColor: FloatArray,
    val tieColor: FloatArray,
    val sleeveColor: FloatArray,
    val pantsColor: FloatArray,
    val shoeColor: FloatArray,
    val isIndependentCharacter: Boolean = false
)

object SkinManager {
    val catalog: List<SkinConfig> = listOf(
        SkinConfig(
            id = SkinId.CHEVO_CLASICO,
            characterId = CharacterId.CHEVO,
            name = "Chevo Clásico",
            subtitle = "Docente UANE",
            price = 0,
            description = "Chamarra azul marino capitonada, suéter en V azul marino, camisa rayada, pantalón oscuro, tenis blancos con franjas negras y lentes negros.",
            jacketColor = floatArrayOf(0.10f, 0.17f, 0.29f, 1f),
            shirtColor = floatArrayOf(0.86f, 0.89f, 0.93f, 1f),
            tieColor = floatArrayOf(0.11f, 0.20f, 0.37f, 1f),
            sleeveColor = floatArrayOf(0.10f, 0.17f, 0.29f, 1f),
            pantsColor = floatArrayOf(0.15f, 0.16f, 0.19f, 1f),
            shoeColor = floatArrayOf(0.97f, 0.98f, 0.99f, 1f)
        ),
        SkinConfig(
            id = SkinId.CHEVO_PALETA,
            characterId = CharacterId.CHEVO,
            name = "Chevo Paleta Payaso",
            subtitle = "Especial Halloween",
            price = 650,
            description = "Chaleco marrón, mangas largas blancas, dos círculos azules en el pecho, boca roja en el abdomen, pantalón oscuro y zapatos rojos de payaso.",
            jacketColor = floatArrayOf(0.32f, 0.18f, 0.11f, 1f),
            shirtColor = floatArrayOf(0.95f, 0.96f, 0.98f, 1f),
            tieColor = floatArrayOf(0.86f, 0.15f, 0.15f, 1f),
            sleeveColor = floatArrayOf(0.95f, 0.96f, 0.98f, 1f),
            pantsColor = floatArrayOf(0.15f, 0.16f, 0.19f, 1f),
            shoeColor = floatArrayOf(0.86f, 0.15f, 0.15f, 1f)
        ),
        SkinConfig(
            id = SkinId.CHEVO_LOTERIA,
            characterId = CharacterId.CHEVO,
            name = "Chevo Lotería",
            subtitle = "Festividad escolar",
            price = 1100,
            description = "Traje festivo inspirado en la Lotería Mexicana con carta decorativa en pecho y espalda.",
            jacketColor = floatArrayOf(0.06f, 0.46f, 0.43f, 1f),
            shirtColor = floatArrayOf(0.99f, 0.95f, 0.78f, 1f),
            tieColor = floatArrayOf(0.86f, 0.15f, 0.15f, 1f),
            sleeveColor = floatArrayOf(0.05f, 0.58f, 0.53f, 1f),
            pantsColor = floatArrayOf(0.12f, 0.16f, 0.23f, 1f),
            shoeColor = floatArrayOf(0.96f, 0.62f, 0.04f, 1f)
        ),
        SkinConfig(
            id = SkinId.CHEVO_MAZAPAN,
            characterId = CharacterId.CHEVO,
            name = "Chevo Mazapán",
            subtitle = "Dulce mexicano",
            price = 1650,
            description = "Disfraz redondeado color beige crema inspirado en el envoltorio del clásico dulce mexicano.",
            jacketColor = floatArrayOf(0.92f, 0.83f, 0.68f, 1f),
            shirtColor = floatArrayOf(0.86f, 0.15f, 0.15f, 1f),
            tieColor = floatArrayOf(0.86f, 0.15f, 0.15f, 1f),
            sleeveColor = floatArrayOf(0.92f, 0.83f, 0.68f, 1f),
            pantsColor = floatArrayOf(0.60f, 0.42f, 0.24f, 1f),
            shoeColor = floatArrayOf(0.86f, 0.15f, 0.15f, 1f)
        ),
        SkinConfig(
            id = SkinId.CHEVO_PAPA,
            characterId = CharacterId.CHEVO,
            name = "Chevo Papa",
            subtitle = "El tubérculo",
            price = 2400,
            description = "Botarga cómica con forma de gran papa marrón claro con el rostro y lentes de Chevo.",
            jacketColor = floatArrayOf(0.71f, 0.53f, 0.30f, 1f),
            shirtColor = floatArrayOf(0.47f, 0.31f, 0.15f, 1f),
            tieColor = floatArrayOf(0.47f, 0.31f, 0.15f, 1f),
            sleeveColor = floatArrayOf(0.71f, 0.53f, 0.30f, 1f),
            pantsColor = floatArrayOf(0.36f, 0.24f, 0.14f, 1f),
            shoeColor = floatArrayOf(0.57f, 0.25f, 0.05f, 1f)
        ),
        SkinConfig(
            id = SkinId.CHEVO_DORADO,
            characterId = CharacterId.CHEVO,
            name = "Chevo Dorado",
            subtitle = "Edición legendaria",
            price = 6700,
            description = "Cuerpo y lentes completamente dorados metálicos con brillo especial y partículas doradas.",
            jacketColor = floatArrayOf(0.98f, 0.80f, 0.08f, 1f),
            shirtColor = floatArrayOf(1.00f, 0.94f, 0.54f, 1f),
            tieColor = floatArrayOf(0.92f, 0.70f, 0.03f, 1f),
            sleeveColor = floatArrayOf(0.98f, 0.80f, 0.08f, 1f),
            pantsColor = floatArrayOf(0.92f, 0.70f, 0.03f, 1f),
            shoeColor = floatArrayOf(1.00f, 0.94f, 0.54f, 1f)
        ),
        SkinConfig(
            id = SkinId.CEMENTITO_DEFAULT,
            characterId = CharacterId.CEMENTITO,
            name = "Cementito Cruz Azul",
            subtitle = "Personaje independiente",
            price = 3500,
            description = "Saco de cemento animado con guantes blancos, zapatos blancos, gorra roja y rostro amistoso.",
            jacketColor = floatArrayOf(0.95f, 0.96f, 0.98f, 1f),
            shirtColor = floatArrayOf(0.11f, 0.31f, 0.85f, 1f),
            tieColor = floatArrayOf(0.86f, 0.15f, 0.15f, 1f),
            sleeveColor = floatArrayOf(0.89f, 0.91f, 0.94f, 1f),
            pantsColor = floatArrayOf(0.15f, 0.39f, 0.92f, 1f),
            shoeColor = floatArrayOf(1f, 1f, 1f, 1f),
            isIndependentCharacter = true
        ),
        SkinConfig(
            id = SkinId.RATITA_DEFAULT,
            characterId = CharacterId.RATITA,
            name = "Ratita Papa",
            subtitle = "Personaje independiente",
            price = 4800,
            description = "Ratita simpática con orejitas, cola y patitas dentro de un disfraz de papa marrón.",
            jacketColor = floatArrayOf(0.66f, 0.47f, 0.26f, 1f),
            shirtColor = floatArrayOf(0.58f, 0.64f, 0.72f, 1f),
            tieColor = floatArrayOf(0.96f, 0.66f, 0.72f, 1f),
            sleeveColor = floatArrayOf(0.71f, 0.53f, 0.30f, 1f),
            pantsColor = floatArrayOf(0.58f, 0.64f, 0.72f, 1f),
            shoeColor = floatArrayOf(0.97f, 0.98f, 0.99f, 1f),
            isIndependentCharacter = true
        )
    )

    fun getSkin(id: SkinId): SkinConfig = catalog.firstOrNull { it.id == id } ?: catalog.first()

    fun getActiveSkin(save: SaveData): SkinConfig {
        val skinId = when (save.selectedCharacter) {
            CharacterId.CEMENTITO -> SkinId.CEMENTITO_DEFAULT
            CharacterId.RATITA -> SkinId.RATITA_DEFAULT
            CharacterId.CHEVO -> save.selectedChevoSkin
        }
        return getSkin(skinId)
    }

    fun unlockOrSelect(save: SaveData, skinId: SkinId): SaveData {
        val skin = getSkin(skinId)
        val equip = { base: SaveData ->
            if (skin.characterId == CharacterId.CHEVO) {
                base.copy(selectedCharacter = CharacterId.CHEVO, selectedChevoSkin = skinId)
            } else {
                base.copy(selectedCharacter = skin.characterId)
            }
        }
        if (save.unlockedSkins.contains(skinId)) {
            return equip(save)
        }
        if (save.chuchacoins < skin.price) return save
        return equip(
            save.copy(
                chuchacoins = save.chuchacoins - skin.price,
                unlockedSkins = save.unlockedSkins + skinId
            )
        )
    }
}
