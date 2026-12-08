import { CATALOG_ITEMS, equipOrBuyCatalogItem } from './rules';
import type { CatalogItem, CharacterId, SaveData, SkinId } from './types';

export class SkinManager {
  static getAllCatalogItems(): readonly CatalogItem[] {
    return CATALOG_ITEMS;
  }

  static getChevoSkins(): readonly CatalogItem[] {
    return CATALOG_ITEMS.filter((item) => item.characterId === 'chevo');
  }

  static getIndependentCharacters(): readonly CatalogItem[] {
    return CATALOG_ITEMS.filter((item) => item.isIndependentCharacter);
  }

  static getItem(skinId: SkinId): CatalogItem {
    return CATALOG_ITEMS.find((item) => item.skinId === skinId) ?? CATALOG_ITEMS[0];
  }

  static getDefaultSkinForCharacter(characterId: CharacterId, preferredChevoSkin: SkinId): SkinId {
    if (characterId === 'cementito') return 'cementito_default';
    if (characterId === 'ratita') return 'ratita_default';
    return preferredChevoSkin;
  }

  static tryBuyOrEquip(save: SaveData, skinId: SkinId): SaveData {
    return equipOrBuyCatalogItem(save, skinId);
  }
}
