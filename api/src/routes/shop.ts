import { Router } from 'express';
import { getShopItem, SHOP_KINDS, type ShopKind } from '@learnstack/content/shop.js';
import { z } from 'zod';
import { prisma } from '../db.js';
import { HttpError, isUniqueViolation } from '../lib/errors.js';
import { requireAuth, uid } from '../middleware/auth.js';
import { publicUser } from './auth.js';

export const shopRouter = Router();
shopRouter.use(requireAuth);

const EQUIP_COLUMN = { avatar: 'equippedAvatar', frame: 'equippedFrame', background: 'equippedBackground', title: 'equippedTitle' } as const satisfies Record<ShopKind, string>;

/** What the shop page needs: balance, owned item ids and the user (with what is equipped). */
async function shopState(userId: string) {
  const [user, items] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.userItem.findMany({ where: { userId }, select: { itemId: true }, orderBy: { boughtAt: 'asc' } }),
  ]);
  if (!user) throw new HttpError(401, 'Not signed in');
  return { coins: user.coins, owned: items.map((i) => i.itemId), user: publicUser(user) };
}

shopRouter.get('/', async (req, res) => {
  res.json(await shopState(uid(req)));
});

const itemId = z.string().min(1).max(60);

shopRouter.post('/buy', async (req, res) => {
  const userId = uid(req);
  const { itemId: id } = z.object({ itemId: itemId }).strict().parse(req.body);
  const item = getShopItem(id);
  if (!item) throw new HttpError(404, 'No such item');
  try {
    await prisma.$transaction(async (tx) => {
      // Owning it twice is a unique violation; paying is a guarded decrement, so two quick clicks can't overspend.
      await tx.userItem.create({ data: { userId, itemId: item.id } });
      const paid = await tx.user.updateMany({ where: { id: userId, coins: { gte: item.price } }, data: { coins: { decrement: item.price } } });
      if (paid.count === 0) throw new HttpError(400, 'Not enough coins');
    });
  } catch (e) {
    if (isUniqueViolation(e)) throw new HttpError(409, 'You already own this item');
    throw e;
  }
  res.json(await shopState(userId));
});

shopRouter.post('/equip', async (req, res) => {
  const userId = uid(req);
  const { kind, itemId: id } = z.object({ kind: z.enum(SHOP_KINDS as [ShopKind, ...ShopKind[]]), itemId: itemId.nullable() }).strict().parse(req.body);
  if (id !== null) {
    const item = getShopItem(id);
    if (!item || item.kind !== kind) throw new HttpError(400, 'That item does not go there');
    const owned = await prisma.userItem.findUnique({ where: { userId_itemId: { userId, itemId: id } } });
    if (!owned) throw new HttpError(403, 'Buy this item first');
  }
  await prisma.user.update({ where: { id: userId }, data: { [EQUIP_COLUMN[kind]]: id } });
  res.json(await shopState(userId));
});
