import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  SHOP_ITEMS,
  STICKER_CATALOG,
  getShopInventory,
  purchaseShopItem,
  equipShopItem,
  unlockSticker,
  getCrewStatus
} from '../src/services/shopCatalog.js';

let passed = 0;
function check(label: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${label}`);
}

console.log('=== Prompt 14: Shilingi Shop, Sticker Book & Crew Tests ===');

check('Purchasing an item deducts exact Shilingi and marks owned + equipped', () => {
  const sId = 'shop-student-1';
  const res = purchaseShopItem(sId, 'acc-scarf', 50);
  assert.equal(res.ok, true);
  assert.equal(res.remainingShilingi, 30);
  assert.ok(res.inventory.ownedItemIds.includes('acc-scarf'));
  assert.equal(res.inventory.equippedAccessory, 'scarf');
});

check('Insufficient Shilingi is blocked with exact missingShilingi count', () => {
  const sId = 'shop-student-2';
  const res = purchaseShopItem(sId, 'acc-sunglasses', 15);
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'INSUFFICIENT_SHILINGI');
  assert.equal(res.missingShilingi, 25);
  assert.equal(res.remainingShilingi, 15);
});

check('equipShopItem toggles owned accessories and colour frames', () => {
  const sId = 'shop-student-3';
  purchaseShopItem(sId, 'acc-cap', 100);
  assert.equal(getShopInventory(sId).equippedAccessory, 'cap');
  const unequipped = equipShopItem(sId, 'acc-cap');
  assert.equal(unequipped.equippedAccessory, 'none');
  const reequipped = equipShopItem(sId, 'acc-cap');
  assert.equal(reequipped.equippedAccessory, 'cap');
});

check('Stickers include bilingual EN/SW fun facts and unlock cleanly', () => {
  assert.ok(STICKER_CATALOG.length >= 6);
  for (const st of STICKER_CATALOG) {
    assert.ok(st.funFactEn.length > 10 && st.funFactSw.length > 10);
  }
  const inv = unlockSticker('shop-student-4', 'sticker-baobab');
  assert.ok(inv.unlockedStickerIds.includes('sticker-baobab'));
});

check('Crew preserves past-grade Buddies unlocked and marks higher-grade Buddies locked for silhouettes', () => {
  const g4Crew = getCrewStatus('4');
  assert.equal(g4Crew.length, 4);
  assert.equal(g4Crew.find(c => c.grade === '3')?.unlocked, true);
  assert.equal(g4Crew.find(c => c.grade === '4')?.unlocked, true);
  assert.equal(g4Crew.find(c => c.grade === '5')?.unlocked, false);
  assert.equal(g4Crew.find(c => c.grade === '6')?.unlocked, false);
});

check('Shop UI & catalog contain zero real-money purchase keywords', () => {
  const shopSrc = fs.readFileSync(path.resolve('src/components/shop/DukaniShopView.tsx'), 'utf8');
  const catalogSrc = fs.readFileSync(path.resolve('src/services/shopCatalog.ts'), 'utf8');
  const combined = `${shopSrc}\n${catalogSrc}`.toLowerCase();
  for (const forbidden of ['m-pesa', 'mpesa', 'stripe', 'checkout', 'usd', 'credit card']) {
    assert.ok(!combined.includes(forbidden), `Shop must never reference real money (${forbidden})`);
  }
  assert.ok(SHOP_ITEMS.every(i => i.costShilingi > 0));
});

console.log(`ALL ${passed} SHOP & STICKER BOOK CHECKS PASSED.`);
