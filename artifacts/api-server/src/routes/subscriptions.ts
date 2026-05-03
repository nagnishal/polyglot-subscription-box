import { Router } from "express";
import { db, subscriptionsTable, plansTable } from "@workspace/db";
import { eq, and, sql, count } from "drizzle-orm";
import {
  ListSubscriptionsQueryParams,
  CreateSubscriptionBody,
  UpdateSubscriptionBody,
  PauseSubscriptionBody,
} from "@workspace/api-zod";

const router = Router();

async function enrichSub(sub: typeof subscriptionsTable.$inferSelect) {
  const [plan] = await db.select().from(plansTable).where(eq(plansTable.id, sub.planId));
  return {
    id: sub.id,
    customerId: sub.customerId,
    boxType: plan?.boxType ?? "",
    planId: sub.planId,
    planName: plan?.name ?? "",
    billingCycle: plan?.billingCycle ?? "monthly",
    status: sub.status,
    price: Number(plan?.price ?? 0),
    nextBillingDate: sub.nextBillingDate ?? null,
    nextShipDate: sub.nextShipDate ?? null,
    pauseUntil: sub.pauseUntil ?? null,
    startDate: sub.startDate,
    cancelledAt: sub.cancelledAt ? sub.cancelledAt.toISOString() : null,
    createdAt: sub.createdAt.toISOString(),
  };
}

// GET /subscriptions
router.get("/subscriptions", async (req, res) => {
  const query = ListSubscriptionsQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: "Invalid query" }); return; }
  const { customerId, status, boxType, limit, offset } = query.data;

  let dbQuery = db.select().from(subscriptionsTable).$dynamic();
  const conditions = [];
  if (customerId) conditions.push(eq(subscriptionsTable.customerId, customerId));
  if (status) conditions.push(eq(subscriptionsTable.status, status as "active" | "paused" | "cancelled" | "gift"));
  if (conditions.length) dbQuery = dbQuery.where(and(...conditions));

  const [rows, totalRows] = await Promise.all([
    dbQuery.limit(limit).offset(offset),
    db.select({ count: count() }).from(subscriptionsTable),
  ]);

  let enriched = await Promise.all(rows.map(enrichSub));
  if (boxType) enriched = enriched.filter(s => s.boxType === boxType);

  res.json({ subscriptions: enriched, total: Number(totalRows[0]?.count ?? 0) });
});

// POST /subscriptions
router.post("/subscriptions", async (req, res) => {
  const body = CreateSubscriptionBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid body" }); return; }

  const startDate = body.data.startDate ?? new Date().toISOString().split("T")[0];
  const [sub] = await db.insert(subscriptionsTable).values({
    customerId: body.data.customerId,
    planId: body.data.planId,
    addressId: body.data.addressId,
    startDate,
    nextBillingDate: startDate,
    nextShipDate: startDate,
    status: "active",
  }).returning();

  res.status(201).json(await enrichSub(sub));
});

// GET /subscriptions/:id
router.get("/subscriptions/:subscriptionId", async (req, res) => {
  const id = Number(req.params.subscriptionId);
  const [sub] = await db.select().from(subscriptionsTable).where(eq(subscriptionsTable.id, id));
  if (!sub) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await enrichSub(sub));
});

// PATCH /subscriptions/:id
router.patch("/subscriptions/:subscriptionId", async (req, res) => {
  const id = Number(req.params.subscriptionId);
  const body = UpdateSubscriptionBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid body" }); return; }
  const [sub] = await db.update(subscriptionsTable).set(body.data).where(eq(subscriptionsTable.id, id)).returning();
  if (!sub) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await enrichSub(sub));
});

// POST /subscriptions/:id/pause
router.post("/subscriptions/:subscriptionId/pause", async (req, res) => {
  const id = Number(req.params.subscriptionId);
  const body = PauseSubscriptionBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid body" }); return; }
  const [sub] = await db.update(subscriptionsTable)
    .set({ status: "paused", pauseUntil: body.data.pauseUntil })
    .where(eq(subscriptionsTable.id, id))
    .returning();
  if (!sub) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await enrichSub(sub));
});

// POST /subscriptions/:id/cancel
router.post("/subscriptions/:subscriptionId/cancel", async (req, res) => {
  const id = Number(req.params.subscriptionId);
  const reason = req.body?.reason as string | undefined;
  const [sub] = await db.update(subscriptionsTable)
    .set({ status: "cancelled", cancelledAt: new Date(), cancelReason: reason })
    .where(eq(subscriptionsTable.id, id))
    .returning();
  if (!sub) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await enrichSub(sub));
});

// POST /subscriptions/:id/skip
router.post("/subscriptions/:subscriptionId/skip", async (req, res) => {
  const id = Number(req.params.subscriptionId);
  const [sub] = await db.select().from(subscriptionsTable).where(eq(subscriptionsTable.id, id));
  if (!sub) { res.status(404).json({ error: "Not found" }); return; }

  // Push next billing/ship date by 1 month
  const next = sub.nextBillingDate
    ? new Date(sub.nextBillingDate)
    : new Date();
  next.setMonth(next.getMonth() + 1);
  const nextStr = next.toISOString().split("T")[0];

  const [updated] = await db.update(subscriptionsTable)
    .set({ nextBillingDate: nextStr, nextShipDate: nextStr })
    .where(eq(subscriptionsTable.id, id))
    .returning();

  res.json(await enrichSub(updated));
});

export default router;
