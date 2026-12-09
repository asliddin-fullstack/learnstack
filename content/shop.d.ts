export type ShopKind = 'avatar' | 'frame' | 'background' | 'title';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface ShopItem {
  id: string;
  kind: ShopKind;
  rarity: Rarity;
  price: number;
  name: { en: string; ru: string; uz: string };
}

export const SHOP_KINDS: ShopKind[];
export const RARITY_PRICE: Record<Rarity, number>;
export const SHOP_ITEMS: ShopItem[];
export function getShopItem(id: string): ShopItem | null;
