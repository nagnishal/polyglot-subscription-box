import { Router } from "express";
import { db, giftSubscriptionsTable, customersTable, plansTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { ListGiftsQueryParams, CreateGiftBody } from "@workspace/api-zod";

const router = Router();

async function enrichGift(g: typeof giftSubscriptionsTable.$inferSelect) {
  const [purchaser] = await db.select().from(customersTable).where(eq(customersTable.id, g.purchaserId));
  return {
    ...g,
    purchaserName: purchaser ? `${purchaser.firstName} ${purchaser.lastName}` : "Unknown",
    startDate: g.startDate,
    createdAt: g.createdAt.toISOString(),
  };
}

// GET /gifts
router.get("/gifts", async (req, res) => {
  const query = ListGiftsQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: "Invalid query" }); return; }
  const { purchaserId, limit, offset } = query.data;

  let dbQuery = db.select().from(giftSubscriptionsTable).$dynamic();
  if (purchaserId) dbQuery = dbQuery.where(eq(giftSubscriptionsTable.purchaserId, purchaserId));

  const [rows, total] = await Promise.all([
    dbQuery.limit(limit).offset(offset),
    db.select({ count: count() }).from(giftSubscriptionsTable),
  ]);

  const gifts = await Promise.all(rows.map(enrichGift));
  res.json({ gifts, total: Number(total[0]?.count ?? 0) });
});

// POST /gifts
router.post("/gifts", async (req, res) => {
  const body = CreateGiftBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid body" }); return; }
  const [g] = await db.insert(giftSubscriptionsTable).values(body.data).returning();
  res.status(201).json(await enrichGift(g));
});

export default router;
