package com.uane.chevorush.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.uane.chevorush.data.*
import com.uane.chevorush.engine.GameState
import com.uane.chevorush.engine.HudSnapshot
import com.uane.chevorush.world.PowerUpType

@Composable
fun GameUI(
    gameState: GameState,
    save: SaveData,
    hud: HudSnapshot,
    phrase: String?,
    onPlay: () -> Unit,
    onOpenConstruir: () -> Unit,
    onOpenVestidor: () -> Unit,
    onBackFromVestidor: () -> Unit,
    onPause: () -> Unit,
    onResume: () -> Unit,
    onMainMenu: () -> Unit,
    onSelectOrBuySkin: (SkinId) -> Unit,
    onSelectScenario: (ScenarioId) -> Unit,
    onUpgradeBuilding: (ScenarioId, String) -> Unit,
    onToggleMusic: () -> Unit,
    onToggleSfx: () -> Unit,
    onVolumeChange: (Float) -> Unit,
    onToggleQuality: () -> Unit
) {
    var activeModal by remember { mutableStateOf<String?>(null) }
    var pendingPurchase by remember { mutableStateOf<SkinConfig?>(null) }
    var buildZoneId by remember { mutableStateOf(save.selectedScenario) }
    var mapSelectorIdx by remember { mutableStateOf(ScenarioId.entries.indexOf(save.selectedScenario).coerceAtLeast(0)) }

    Box(modifier = Modifier.fillMaxSize()) {
        when (gameState) {
            GameState.TITLE -> {
                val zoneCompleted = ConstructionConfig.getZoneCompletedStages(save.selectedScenario, save.buildingStages)
                val totalMapCards = ScenarioId.entries.size + 1
                val isComingSoonCard = mapSelectorIdx >= ScenarioId.entries.size
                val selectedCardScenario = if (!isComingSoonCard) ScenarioId.entries[mapSelectorIdx] else null

                Column(
                    modifier = Modifier.fillMaxSize().padding(16.dp),
                    verticalArrangement = Arrangement.SpaceBetween,
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Chuchacoins: ${save.chuchacoins} · Récord: ${save.bestDistance} m",
                                color = Color(0xFFFACC15),
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp,
                                modifier = Modifier
                                    .background(Color(0xD90F172A), RoundedCornerShape(12.dp))
                                    .padding(horizontal = 10.dp, vertical = 6.dp)
                            )
                            Text("CHEVO RUSH", fontSize = 20.sp, fontWeight = FontWeight.ExtraBold, color = Color(0xFFFACC15))
                        }
                        Text(
                            text = "${SkinManager.getActiveSkin(save).name} · ${save.selectedScenario.title}",
                            fontSize = 11.sp,
                            color = Color(0xFF38BDF8)
                        )
                    }

                    // Bottom Map Selector + Vestidor + Action Dock
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(Color(0xEB0F172A), RoundedCornerShape(12.dp))
                                .border(1.dp, Color(0xFF334155), RoundedCornerShape(12.dp))
                                .padding(horizontal = 8.dp, vertical = 6.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            TextButton(onClick = {
                                mapSelectorIdx = (mapSelectorIdx - 1 + totalMapCards) % totalMapCards
                                if (mapSelectorIdx < ScenarioId.entries.size) {
                                    val sc = ScenarioId.entries[mapSelectorIdx]
                                    if (save.unlockedScenarios.contains(sc)) onSelectScenario(sc)
                                }
                            }) { Text("◀", color = Color.White) }
                            Column(modifier = Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                                if (isComingSoonCard) {
                                    Text("PRÓXIMAMENTE — EN DESARROLLO", color = Color(0xFF94A3B8), fontWeight = FontWeight.ExtraBold, fontSize = 11.sp)
                                    Text("Llegará en una próxima actualización", color = Color(0xFF64748B), fontSize = 10.sp)
                                } else {
                                    val sc = selectedCardScenario!!
                                    Text(sc.title, color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 12.sp)
                                    Text(
                                        "${sc.subtitle} · Obras ${ConstructionConfig.getZoneCompletedStages(sc, save.buildingStages)}/15",
                                        color = Color(0xFF38BDF8),
                                        fontSize = 10.sp
                                    )
                                }
                            }
                            TextButton(onClick = {
                                mapSelectorIdx = (mapSelectorIdx + 1) % totalMapCards
                                if (mapSelectorIdx < ScenarioId.entries.size) {
                                    val sc = ScenarioId.entries[mapSelectorIdx]
                                    if (save.unlockedScenarios.contains(sc)) onSelectScenario(sc)
                                }
                            }) { Text("▶", color = Color.White) }
                        }

                        LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            items(SkinManager.catalog) { skin ->
                                val unlocked = save.unlockedSkins.contains(skin.id)
                                val selected = SkinManager.getActiveSkin(save).id == skin.id
                                Button(
                                    onClick = {
                                        if (unlocked) onSelectOrBuySkin(skin.id) else pendingPurchase = skin
                                    },
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = if (selected) Color(0xFFFACC15) else Color(0xE60F172A)
                                    )
                                ) {
                                    Text(
                                        text = if (unlocked) skin.name else "${skin.name} (${skin.price})",
                                        color = if (selected) Color(0xFF0F172A) else Color.White,
                                        fontSize = 10.sp
                                    )
                                }
                            }
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Button(
                                onClick = onPlay,
                                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFFACC15)),
                                modifier = Modifier.weight(1f).height(52.dp),
                                shape = RoundedCornerShape(14.dp)
                            ) {
                                Text("JUGAR", color = Color(0xFF0F172A), fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
                            }
                            Button(
                                onClick = onOpenConstruir,
                                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF10B981)),
                                modifier = Modifier.weight(1f).height(52.dp),
                                shape = RoundedCornerShape(14.dp)
                            ) {
                                Text("CONSTRUIR ($zoneCompleted/15)", color = Color(0xFF0F172A), fontWeight = FontWeight.ExtraBold, fontSize = 13.sp)
                            }
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Button(onClick = { activeModal = "scenarios" }, modifier = Modifier.weight(1f)) { Text("ESCENARIOS", fontSize = 10.sp) }
                            Button(onClick = { activeModal = "shop" }, modifier = Modifier.weight(1f)) { Text("TIENDA", fontSize = 10.sp) }
                            Button(onClick = { activeModal = "settings" }, modifier = Modifier.weight(1f)) { Text("AJUSTES", fontSize = 10.sp) }
                        }
                        Card(
                            colors = CardDefaults.cardColors(containerColor = Color(0xE60F172A)),
                            modifier = Modifier.fillMaxWidth().border(1.dp, Color(0xFF38BDF8), RoundedCornerShape(12.dp))
                        ) {
                            Column(modifier = Modifier.padding(10.dp)) {
                                Text("CHARGY · PONTE LAS PILAS", color = Color(0xFF38BDF8), fontWeight = FontWeight.ExtraBold, fontSize = 12.sp)
                                Text(
                                    "¿Te quedaste sin batería en UANE? ¡Ponte las pilas con CHARGY!",
                                    color = Color.White,
                                    fontSize = 11.sp
                                )
                            }
                        }
                    }
                }
            }

            GameState.CONSTRUIR -> {
                val buildings = ConstructionConfig.zoneBuildings[buildZoneId].orEmpty()
                val progress = ConstructionConfig.getZoneCompletedStages(buildZoneId, save.buildingStages)
                Column(
                    modifier = Modifier.fillMaxSize().padding(16.dp),
                    verticalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Button(onClick = onBackFromVestidor) { Text("Volver") }
                        Text(
                            text = "PROGRESO: $progress/15",
                            color = Color(0xFF34D399),
                            fontWeight = FontWeight.ExtraBold,
                            modifier = Modifier.background(Color(0xD90F172A), RoundedCornerShape(10.dp)).padding(8.dp)
                        )
                        Text(
                            text = "${save.chuchacoins}",
                            color = Color(0xFFFACC15),
                            fontWeight = FontWeight.ExtraBold,
                            modifier = Modifier.background(Color(0xD90F172A), RoundedCornerShape(10.dp)).padding(8.dp)
                        )
                    }
                    Card(colors = CardDefaults.cardColors(containerColor = Color(0xEB0F172A)), modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(buildZoneId.title, color = Color.White, fontWeight = FontWeight.ExtraBold)
                            buildings.forEach { b ->
                                val st = (save.buildingStages[b.id] ?: 0).coerceIn(0, ConstructionConfig.MAX_STAGE)
                                val isMax = st >= ConstructionConfig.MAX_STAGE
                                val price = if (isMax) 0 else ConstructionConfig.getUpgradePrice(b.basePrice, st + 1)
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("${b.name} (Etapa $st/5)", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                        Text(
                                            if (isMax) b.stageDescriptions.last() else b.stageDescriptions[st],
                                            color = Color(0xFF38BDF8),
                                            fontSize = 11.sp
                                        )
                                    }
                                    Button(
                                        onClick = { onUpgradeBuilding(buildZoneId, b.id) },
                                        enabled = !isMax && save.chuchacoins >= price
                                    ) {
                                        Text(if (isMax) "Listo" else "$price", fontSize = 11.sp)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            GameState.VESTIDOR -> {
                Column(
                    modifier = Modifier.fillMaxSize().padding(16.dp),
                    verticalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Button(onClick = onBackFromVestidor) { Text("Volver") }
                        Text("VESTIDOR 3D", color = Color.White, fontWeight = FontWeight.Bold)
                        Text("${save.chuchacoins}", color = Color(0xFFFACC15), fontWeight = FontWeight.ExtraBold)
                    }
                    Card(colors = CardDefaults.cardColors(containerColor = Color(0xEB0F172A)), modifier = Modifier.fillMaxWidth()) {
                        LazyColumn(modifier = Modifier.heightIn(max = 220.dp).padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(SkinManager.catalog) { skin ->
                                val unlocked = save.unlockedSkins.contains(skin.id)
                                val selected = SkinManager.getActiveSkin(save).id == skin.id
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("${skin.name} · ${skin.subtitle}", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                        Text(if (unlocked) "Desbloqueado" else "${skin.price} Chuchacoins", color = Color(0xFFFACC15), fontSize = 11.sp)
                                    }
                                    Button(onClick = { if (unlocked) onSelectOrBuySkin(skin.id) else pendingPurchase = skin }, enabled = unlocked || save.chuchacoins >= skin.price) {
                                        Text(if (selected) "Activo" else if (unlocked) "Elegir" else "Comprar", fontSize = 11.sp)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            GameState.STARTING -> {
                Box(modifier = Modifier.fillMaxSize().padding(24.dp), contentAlignment = Alignment.BottomCenter) {
                    Text(
                        text = "¡EN SUS MARCAS... LISTO EN UANE!",
                        color = Color(0xFFFACC15),
                        fontWeight = FontWeight.ExtraBold,
                        modifier = Modifier.background(Color(0xD90F172A), RoundedCornerShape(14.dp)).padding(horizontal = 16.dp, vertical = 10.dp)
                    )
                }
            }

            GameState.PLAYING -> {
                Column(
                    modifier = Modifier.fillMaxSize().padding(16.dp),
                    verticalArrangement = Arrangement.SpaceBetween,
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(
                            modifier = Modifier
                                .background(Color(0xCC0F172A), RoundedCornerShape(12.dp))
                                .padding(horizontal = 12.dp, vertical = 8.dp)
                        ) {
                            Text("${hud.distance} m", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp)
                            Text("Chuchacoins: ${hud.runCoins}", color = Color(0xFFFACC15), fontSize = 13.sp, fontWeight = FontWeight.Bold)
                        }
                        Button(onClick = onPause) { Text("PAUSA") }
                    }

                    Column(verticalArrangement = Arrangement.spacedBy(6.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                        hud.slots.forEach { slot ->
                            val label = when (slot.type) {
                                PowerUpType.CHARGY -> "CHARGY · PONTE LAS PILAS"
                                PowerUpType.CHEVO_EXAMEN -> "CHEVO EXAMEN · 2X"
                                PowerUpType.EL_100 -> "EL 100 · MODO VUELO"
                            }
                            Text(
                                text = "$label: ${"%.1f".format(slot.remaining)}s",
                                color = if (slot.type == PowerUpType.CHARGY) Color(0xFF38BDF8) else Color(0xFFFACC15),
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp,
                                modifier = Modifier.background(Color(0xE60F172A), RoundedCornerShape(10.dp)).padding(horizontal = 12.dp, vertical = 8.dp)
                            )
                        }
                        if (phrase != null) {
                            Text(
                                text = "“$phrase”",
                                color = Color(0xFF0F172A),
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier
                                    .background(Color.White, RoundedCornerShape(14.dp))
                                    .border(2.dp, Color(0xFF0F172A), RoundedCornerShape(14.dp))
                                    .padding(horizontal = 14.dp, vertical = 8.dp)
                            )
                        }
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                }
            }

            GameState.CRASHING -> {
                Box(modifier = Modifier.fillMaxSize())
            }

            GameState.PAUSED -> {
                Box(modifier = Modifier.fillMaxSize().background(Color(0xCC0F172A)), contentAlignment = Alignment.Center) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("PAUSA", color = Color.White, fontSize = 28.sp, fontWeight = FontWeight.ExtraBold)
                        Button(onClick = onResume) { Text("REANUDAR") }
                        Button(onClick = onMainMenu) { Text("MENÚ PRINCIPAL") }
                    }
                }
            }

            GameState.GAME_OVER -> {
                Box(modifier = Modifier.fillMaxSize().background(Color(0xD90F172A)), contentAlignment = Alignment.Center) {
                    Column(
                        modifier = Modifier.padding(24.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text("RESULTADOS UANE", color = Color.White, fontSize = 26.sp, fontWeight = FontWeight.ExtraBold)
                        Text(
                            "Calificación: ${hud.score0To100}/100 · ${hud.stickerRankLabel}",
                            color = Color(0xFF34D399),
                            fontWeight = FontWeight.Bold
                        )
                        Text("Distancia: ${hud.distance} m · Chuchacoins: +${hud.runCoins}", color = Color(0xFFFACC15))
                        Text("Objetos: ${hud.itemsCollected} · Power-ups: ${hud.powerUpsUsed} · Esquivados: ${hud.obstaclesDodged}", color = Color.White, fontSize = 12.sp)
                        Text("Récord personal: ${save.bestDistance} m", color = Color(0xFF38BDF8))
                        Button(onClick = onPlay, modifier = Modifier.fillMaxWidth()) { Text("REINTENTAR") }
                        Button(onClick = onOpenConstruir, modifier = Modifier.fillMaxWidth()) { Text("CONSTRUIR ZONA") }
                        OutlinedButton(onClick = onMainMenu, modifier = Modifier.fillMaxWidth()) { Text("MENÚ PRINCIPAL") }
                    }
                }
            }
        }

        if (activeModal == "scenarios") {
            AlertDialog(
                onDismissRequest = { activeModal = null },
                confirmButton = { TextButton(onClick = { activeModal = null }) { Text("Cerrar") } },
                title = { Text("ESCENARIOS UANE") },
                text = {
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(ScenarioId.entries) { sc ->
                            val unlocked = save.unlockedScenarios.contains(sc)
                            val done = ConstructionConfig.getZoneCompletedStages(sc, save.buildingStages)
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(sc.title, fontWeight = FontWeight.Bold)
                                    Text("${sc.subtitle} · $done/15 obras", fontSize = 11.sp)
                                }
                                Button(onClick = { onSelectScenario(sc) }, enabled = unlocked) {
                                    Text(if (save.selectedScenario == sc) "Activo" else if (unlocked) "Elegir" else "Bloq.")
                                }
                            }
                        }
                        item {
                            Text("4. PRÓXIMAMENTE — EN DESARROLLO (Próxima actualización)", fontSize = 11.sp, color = Color(0xFF94A3B8))
                        }
                    }
                }
            )
        } else if (activeModal == "shop") {
            AlertDialog(
                onDismissRequest = { activeModal = null },
                confirmButton = { TextButton(onClick = { activeModal = null }) { Text("Cerrar") } },
                title = { Text("TIENDA · ${save.chuchacoins} Chuchacoins") },
                text = {
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(SkinManager.catalog) { skin ->
                            val unlocked = save.unlockedSkins.contains(skin.id)
                            val selected = SkinManager.getActiveSkin(save).id == skin.id
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(skin.name, fontWeight = FontWeight.Bold)
                                    Text(skin.description, fontSize = 11.sp)
                                }
                                Button(
                                    onClick = {
                                        if (unlocked) onSelectOrBuySkin(skin.id) else pendingPurchase = skin
                                    },
                                    enabled = unlocked || save.chuchacoins >= skin.price
                                ) {
                                    Text(if (selected) "Activo" else if (unlocked) "Elegir" else "${skin.price}")
                                }
                            }
                        }
                    }
                }
            )
        } else if (activeModal == "settings") {
            AlertDialog(
                onDismissRequest = { activeModal = null },
                confirmButton = { TextButton(onClick = { activeModal = null }) { Text("Cerrar") } },
                title = { Text("AJUSTES · CHARGY") },
                text = {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("¿Te quedaste sin batería en UANE? ¡Ponte las pilas con CHARGY!")
                        Button(onClick = onToggleQuality) {
                            Text(if (save.highQuality) "Calidad: Alta" else "Calidad: Fluida")
                        }
                        Button(onClick = onToggleMusic) { Text(if (save.musicEnabled) "Música: Activada" else "Música: Apagada") }
                        Button(onClick = onToggleSfx) { Text(if (save.sfxEnabled) "Efectos: Activados" else "Efectos: Apagados") }
                        Slider(value = save.masterVolume, onValueChange = onVolumeChange)
                        Text("Créditos: CHEVO RUSH · Homenaje al profesor Chevo y campus UANE.", fontSize = 11.sp)
                    }
                }
            )
        }

        if (pendingPurchase != null) {
            val target = pendingPurchase!!
            AlertDialog(
                onDismissRequest = { pendingPurchase = null },
                confirmButton = {
                    Button(onClick = {
                        onSelectOrBuySkin(target.id)
                        pendingPurchase = null
                    }) { Text("Confirmar") }
                },
                dismissButton = {
                    TextButton(onClick = { pendingPurchase = null }) { Text("Cancelar") }
                },
                title = { Text("¿Comprar ${target.name}?") },
                text = { Text("Costo: ${target.price} Chuchacoins") }
            )
        }
    }
}
