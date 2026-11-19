import { GradeTheme, normalizeGrade } from '../utils/themeManager.js';
import { BuddyAccessory, BuddyCharacter, BUDDY_META, getBuddyForGrade } from '../components/mascot/Buddy.js';
import { setOnboardingBuddyAccessory } from './onboardingStorage.js';

export type ShopItemCategory = 'ACCESSORY' | 'COLOR' | 'STREAK';

export interface ShopCatalogItem {
  id: string;
  category: ShopItemCategory;
  titleEn: string;
  titleSw: string;
  descriptionEn: string;
  descriptionSw: string;
  costShilingi: number;
  accessoryValue?: BuddyAccessory;
  colorVariant?: string;
}

export interface StickerCatalogItem {
  id: string;
  motif: 'flamingos' | 'mtkenya' | 'ugali' | 'matatu' | 'baobab' | 'acacia' | 'dhow' | 'tilapia';
  titleEn: string;
  titleSw: string;
  funFactEn: string;
  funFactSw: string;
}

export interface ShopInventoryState {
  ownedItemIds: string[];
  equippedAccessory: BuddyAccessory;
  equippedColorId: string | null;
  unlockedStickerIds: string[];
}

export interface CrewBuddyStatus {
  grade: GradeTheme;
  character: BuddyCharacter;
  name: string;
  roleEn: string;
  unlocked: boolean;
  isCurrent: boolean;
}

export const SHOP_ITEMS: ShopCatalogItem[] = [
  {
    id: 'acc-scarf',
    category: 'ACCESSORY',
    titleEn: 'Sunrise Buddy Scarf',
    titleSw: 'Skafu ya Jua ya Rafiki',
    descriptionEn: 'A cosy woven Kenyan scarf your Buddy can wear on every lesson.',
    descriptionSw: 'Skafu maridadi ya rafiki yako anapokuongoza darasani.',
    costShilingi: 20,
    accessoryValue: 'scarf'
  },
  {
    id: 'acc-cap',
    category: 'ACCESSORY',
    titleEn: 'Explorer Safari Cap',
    titleSw: 'Kofia ya Mtalii',
    descriptionEn: 'Keep cool across the Rift Valley and savanna paths.',
    descriptionSw: 'Kofia nzuri kwa safari zako za kujifunza.',
    costShilingi: 30,
    accessoryValue: 'cap'
  },
  {
    id: 'acc-sunglasses',
    category: 'ACCESSORY',
    titleEn: 'Coast to Sky Shades',
    titleSw: 'Miwani ya Pwani',
    descriptionEn: 'Bright shades for sunny afternoons on your learning path.',
    descriptionSw: 'Miwani mizuri kwa mwangaza mkali wa jua.',
    costShilingi: 40,
    accessoryValue: 'sunglasses'
  },
  {
    id: 'col-savanna-gold',
    category: 'COLOR',
    titleEn: 'Golden Badge Glow',
    titleSw: 'Mwangaza wa Dhahabu',
    descriptionEn: 'Add a warm golden halo behind your Buddy profile frame.',
    descriptionSw: 'Ongeza mwangaza wa dhahabu nyuma ya picha ya rafiki yako.',
    costShilingi: 35,
    colorVariant: 'gold-glow'
  },
  {
    id: 'col-rift-emerald',
    category: 'COLOR',
    titleEn: 'Rift Meadow Frame',
    titleSw: 'Fremu ya Kijani ya Bonde',
    descriptionEn: 'Fresh highland green frame around your Buddy companion.',
    descriptionSw: 'Fremu safi ya kijani kuzunguka rafiki yako.',
    costShilingi: 35,
    colorVariant: 'meadow-glow'
  },
  {
    id: 'util-streak-freeze',
    category: 'STREAK',
    titleEn: 'Extra Streak Freeze',
    titleSw: 'Kinga ya Mfululizo',
    descriptionEn: 'Protects your daily streak if you miss one evening of practice.',
    descriptionSw: 'Hulinda mfululizo wako ukikosa kufanya mazoezi siku moja.',
    costShilingi: 50
  }
];

export const STICKER_CATALOG: StickerCatalogItem[] = [
  {
    id: 'sticker-flamingos',
    motif: 'flamingos',
    titleEn: 'Lake Nakuru Flamingos',
    titleSw: 'Flamingo wa Ziwa Nakuru',
    funFactEn: 'Thousands of pink flamingos gather at Lake Nakuru to feed on algae.',
    funFactSw: 'Maelfu ya flamingo waridi hukusanyika Ziwa Nakuru kula mwani.'
  },
  {
    id: 'sticker-mt-kenya',
    motif: 'mtkenya',
    titleEn: 'Mount Kenya Peak',
    titleSw: 'Kilele cha Mlima Kenya',
    funFactEn: 'At 5,199 metres, Mount Kenya is the highest mountain in Kenya.',
    funFactSw: 'Kwa urefu wa mita 5,199, Mlima Kenya ndio mrefu zaidi nchini Kenya.'
  },
  {
    id: 'sticker-ugali-sukuma',
    motif: 'ugali',
    titleEn: 'Ugali & Sukuma Wiki',
    titleSw: 'Ugali na Sukuma Wiki',
    funFactEn: 'Maize meal ugali and sukuma wiki greens energise families across Kenya.',
    funFactSw: 'Ugali wa mahindi na sukuma wiki hupendwa na familia kote Kenya.'
  },
  {
    id: 'sticker-matatu',
    motif: 'matatu',
    titleEn: 'Nairobi Matatu',
    titleSw: 'Matatu ya Nairobi',
    funFactEn: 'Colourful Nairobi matatus carry commuters safely from estates to markets.',
    funFactSw: 'Matatu za rangi nyingi huwasafirisha abiria mjini Nairobi.'
  },
  {
    id: 'sticker-baobab',
    motif: 'baobab',
    titleEn: 'Coastal Baobab',
    titleSw: 'Mbuyu wa Pwani',
    funFactEn: 'Ancient baobab trees along Kenya’s coast can live for over 1,000 years.',
    funFactSw: 'Mibuyu ya pwani ya Kenya inaweza kuishi zaidi ya miaka 1,000.'
  },
  {
    id: 'sticker-acacia',
    motif: 'acacia',
    titleEn: 'Savannah Acacia',
    titleSw: 'Mgunga wa Savana',
    funFactEn: 'Tall flat-topped acacia trees give shade to giraffes and cheetah cubs.',
    funFactSw: 'Migunga mirefu hutoa kivuli kwa twiga na duma mbugani.'
  },
  {
    id: 'sticker-dhow',
    motif: 'dhow',
    titleEn: 'Lamu Dhow',
    titleSw: 'Jahazi la Lamu',
    funFactEn: 'Traditional wooden dhows sail across the Indian Ocean near Lamu Island.',
    funFactSw: 'Majehazi ya mbao husafiri katika Bahari Hindi karibu na Lamu.'
  },
  {
    id: 'sticker-tilapia',
    motif: 'tilapia',
    titleEn: 'Kisumu Tilapia',
    titleSw: 'Sato wa Kisumu',
    funFactEn: 'Fresh tilapia from Lake Victoria is a famous Kisumu market delicacy.',
    funFactSw: 'Samaki sato kutoka Ziwa Victoria ni maarufu mjini Kisumu.'
  }
];

const INVENTORY_STORAGE_PREFIX = 'jifuno_shop_inventory_';
const memoryStore = new Map<string, ShopInventoryState>();

function defaultInventory(): ShopInventoryState {
  return {
    ownedItemIds: [],
    equippedAccessory: 'none',
    equippedColorId: null,
    unlockedStickerIds: []
  };
}

export function getShopInventory(studentId: string): ShopInventoryState {
  const key = `${INVENTORY_STORAGE_PREFIX}${studentId}`;
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(key);
      if (raw) {
        return { ...defaultInventory(), ...(JSON.parse(raw) as Partial<ShopInventoryState>) };
      }
    }
  } catch {
    // use memoryStore fallback
  }
  return memoryStore.get(key) || defaultInventory();
}

function saveShopInventory(studentId: string, inv: ShopInventoryState): void {
  const key = `${INVENTORY_STORAGE_PREFIX}${studentId}`;
  memoryStore.set(key, inv);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(inv));
    }
  } catch {
    // non-blocking
  }
}

export function purchaseShopItem(
  studentId: string,
  itemId: string,
  currentShilingi: number
): {
  ok: boolean;
  reason?: 'NOT_FOUND' | 'ALREADY_OWNED' | 'INSUFFICIENT_SHILINGI';
  missingShilingi?: number;
  remainingShilingi: number;
  inventory: ShopInventoryState;
  item?: ShopCatalogItem;
} {
  const item = SHOP_ITEMS.find(i => i.id === itemId);
  const inv = getShopInventory(studentId);
  if (!item) {
    return { ok: false, reason: 'NOT_FOUND', remainingShilingi: currentShilingi, inventory: inv };
  }
  if (inv.ownedItemIds.includes(item.id) && item.category !== 'STREAK') {
    return {
      ok: false,
      reason: 'ALREADY_OWNED',
      remainingShilingi: currentShilingi,
      inventory: inv,
      item
    };
  }
  if (currentShilingi < item.costShilingi) {
    return {
      ok: false,
      reason: 'INSUFFICIENT_SHILINGI',
      missingShilingi: item.costShilingi - currentShilingi,
      remainingShilingi: currentShilingi,
      inventory: inv,
      item
    };
  }

  const nextInv: ShopInventoryState = {
    ...inv,
    ownedItemIds: inv.ownedItemIds.includes(item.id)
      ? inv.ownedItemIds
      : [...inv.ownedItemIds, item.id],
    equippedAccessory: item.accessoryValue ?? inv.equippedAccessory,
    equippedColorId: item.colorVariant ?? inv.equippedColorId
  };

  if (item.accessoryValue) {
    setOnboardingBuddyAccessory(item.accessoryValue);
  }
  saveShopInventory(studentId, nextInv);

  return {
    ok: true,
    remainingShilingi: currentShilingi - item.costShilingi,
    inventory: nextInv,
    item
  };
}

export function equipShopItem(studentId: string, itemId: string): ShopInventoryState {
  const inv = getShopInventory(studentId);
  const item = SHOP_ITEMS.find(i => i.id === itemId);
  if (!item || !inv.ownedItemIds.includes(item.id)) {
    return inv;
  }

  const nextInv: ShopInventoryState = {
    ...inv,
    equippedAccessory: item.accessoryValue
      ? inv.equippedAccessory === item.accessoryValue
        ? 'none'
        : item.accessoryValue
      : inv.equippedAccessory,
    equippedColorId: item.colorVariant
      ? inv.equippedColorId === item.colorVariant
        ? null
        : item.colorVariant
      : inv.equippedColorId
  };

  if (item.accessoryValue) {
    setOnboardingBuddyAccessory(nextInv.equippedAccessory);
  }
  saveShopInventory(studentId, nextInv);
  return nextInv;
}

export function unlockSticker(studentId: string, stickerId: string): ShopInventoryState {
  const inv = getShopInventory(studentId);
  if (inv.unlockedStickerIds.includes(stickerId)) return inv;
  const nextInv: ShopInventoryState = {
    ...inv,
    unlockedStickerIds: [...inv.unlockedStickerIds, stickerId]
  };
  saveShopInventory(studentId, nextInv);
  return nextInv;
}

/**
 * Past-grade Buddies stay unlocked forever; future-grade Buddies render as Crew silhouettes.
 */
export function getCrewStatus(currentGrade: GradeTheme | string | null | undefined): CrewBuddyStatus[] {
  const gNum = Number(normalizeGrade(currentGrade));
  const grades: GradeTheme[] = ['3', '4', '5', '6'];
  return grades.map(grade => {
    const character = getBuddyForGrade(grade);
    const meta = BUDDY_META[character];
    const num = Number(grade);
    return {
      grade,
      character,
      name: meta.name,
      roleEn: `${meta.species} · ${meta.themeName}`,
      unlocked: num <= gNum,
      isCurrent: num === gNum
    };
  });
}
