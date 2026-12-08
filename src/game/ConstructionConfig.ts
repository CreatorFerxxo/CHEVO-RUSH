import type { BuildingSpec, ScenarioId } from './types';

export const STAGE_PRICE_MULTIPLIERS: readonly [number, number, number, number, number] = [
  1.0,
  1.5,
  2.2,
  3.2,
  4.5,
];

export const MAX_BUILDING_STAGE = 5;
export const BUILDINGS_PER_ZONE = 3;
export const STAGES_PER_ZONE = BUILDINGS_PER_ZONE * MAX_BUILDING_STAGE; // 15

export const ZONE_BUILDINGS: Record<ScenarioId, readonly [BuildingSpec, BuildingSpec, BuildingSpec]> = {
  ruta_uane: [
    {
      id: 'ruta_rotonda',
      zoneId: 'ruta_uane',
      slotIndex: 1,
      name: 'Rotonda de Cristal UANE',
      basePrice: 120,
      accentColor: '#e11d48',
      stageDescriptions: [
        'Base circular y cimentación con conos de obra',
        'Columnas de acero y escalera interior en espiral',
        'Fachada curva de cristal verde y ventanales',
        'Corona roja UANE superior y puertas negras de acceso',
        'Rotonda iluminada con letrero UANE y explanada circular',
      ],
    },
    {
      id: 'ruta_andador',
      zoneId: 'ruta_uane',
      slotIndex: 0,
      name: 'Gran Pasillo y Quioscos',
      basePrice: 110,
      accentColor: '#ea580c',
      stageDescriptions: [
        'Trazo del andador rojo y guarniciones',
        'Adoquín rojizo del Gran Pasillo y farolas negras',
        'Puesto Café Azúcar Morena y bancas laterales',
        'Módulo OXXO Smart y edificios rojos laterales',
        'Escultura Corazón Rojo de tapitas y arboleda completa',
      ],
    },
    {
      id: 'ruta_portico',
      zoneId: 'ruta_uane',
      slotIndex: 2,
      name: 'Acceso Edificios 1–6',
      basePrice: 140,
      accentColor: '#2563eb',
      stageDescriptions: [
        'Losa de acceso y sendero peatonal',
        'Columnas rojo institucional y muros blancos',
        'Techumbre del pórtico y ventanales oscuros',
        'Puertas dobles de cristal y rampas de acceso',
        'Pórtico completo de Ruta UANE con luminarias',
      ],
    },
  ],
  oasis_universitario: [
    {
      id: 'oasis_plazoleta',
      zoneId: 'oasis_universitario',
      slotIndex: 0,
      name: 'Plazoleta Verde y Mesas',
      basePrice: 220,
      accentColor: '#16a34a',
      stageDescriptions: [
        'Terracería nivelada de la zona verde central',
        'Pasto verde institucional y cuadros de adoquín rojo',
        'Mesas circulares negras de picnic y bancas de parque',
        'Sombrillas, andadores perimetrales y jardineras',
        'Oasis central completo con mobiliario de convivencia',
      ],
    },
    {
      id: 'oasis_vending',
      zoneId: 'oasis_universitario',
      slotIndex: 1,
      name: 'Zona Vending y Café',
      basePrice: 260,
      accentColor: '#0284c7',
      stageDescriptions: [
        'Plataforma de concreto para máquinas expendedoras',
        'Módulo estructural y techado de estación',
        'Expendedoras GA Vending y barra de cafetería',
        'Iluminación nocturna y estación CHARGY',
        'Área comercial estudiantil 100% equipada',
      ],
    },
    {
      id: 'oasis_arboleda',
      zoneId: 'oasis_universitario',
      slotIndex: 2,
      name: 'Arboleda y Ruta Elevada',
      basePrice: 290,
      accentColor: '#0d9488',
      stageDescriptions: [
        'Cajetes circulares para árboles del campus',
        'Árboles adultos con troncos pintados de blanco',
        'Rampa de acceso y pasarelas de copa verde',
        'Puentes colgantes entre copas de árboles',
        'Corredor ecológico con palmeras y luminarias UANE',
      ],
    },
  ],
  zona_academica: [
    {
      id: 'academica_atrio',
      zoneId: 'zona_academica',
      slotIndex: 1,
      name: 'Atrio y Gran Tragaluz',
      basePrice: 360,
      accentColor: '#dc2626',
      stageDescriptions: [
        'Firme de loseta crema y marco oscuro hundido',
        'Zoclo de loseta café y columnas rojo coral',
        'Balcón de segundo piso y barandales curvos',
        'Gran tragaluz reticular con iluminación LED',
        'Vestíbulo académico terminado con emblema UANE',
      ],
    },
    {
      id: 'academica_circulacion',
      zoneId: 'zona_academica',
      slotIndex: 0,
      name: 'Escaleras y Lockers',
      basePrice: 410,
      accentColor: '#475569',
      stageDescriptions: [
        'Cubo de escaleras y nichos de pasillo',
        'Escaleras con huella negra antiderrapante',
        'Barandales tubulares curvos de acero',
        'Módulos de 4 lockers grises ventilados',
        'Circulación vertical y pasillos terminados',
      ],
    },
    {
      id: 'academica_aulas',
      zoneId: 'zona_academica',
      slotIndex: 2,
      name: 'Salones Edificios 1–6',
      basePrice: 460,
      accentColor: '#d97706',
      stageDescriptions: [
        'Muros de aula con zoclo café y ventanas',
        'Puertas de madera caoba con doble mirilla',
        'Pizarrón blanco docente y reloj de pared',
        'Pupitres de madera y sillas negras perforadas',
        'Complejo académico UANE totalmente equipado',
      ],
    },
  ],
};

export const LEGACY_BUILDING_MIGRATION: Record<string, string> = {
  entrada_rotonda: 'ruta_rotonda',
  entrada_patio: 'ruta_andador',
  entrada_pasillo: 'ruta_portico',
  vestibulo_piso: 'oasis_plazoleta',
  vestibulo_balcon: 'academica_atrio',
  vestibulo_tragaluz: 'oasis_arboleda',
  pasillos_estructura: 'academica_circulacion',
  pasillos_puertas: 'academica_aulas',
  pasillos_iluminacion: 'oasis_vending',
  escaleras_modulo: 'academica_circulacion',
  escaleras_barandal: 'academica_circulacion',
  escaleras_lockers: 'academica_circulacion',
  salones_pizarron: 'academica_aulas',
  salones_pupitres: 'academica_aulas',
  salones_equipo: 'academica_aulas',
  deportivo_campo: 'oasis_plazoleta',
  deportivo_porterias: 'oasis_vending',
  deportivo_entorno: 'oasis_arboleda',
};

export function getBuildingsForZone(zoneId: ScenarioId): readonly [BuildingSpec, BuildingSpec, BuildingSpec] {
  return ZONE_BUILDINGS[zoneId];
}

export function getAllBuildings(): BuildingSpec[] {
  return Object.values(ZONE_BUILDINGS).flat();
}
