import { Router } from "express";
import { db, subscriptionsTable, subscriptionPlansTable, boxTypesTable, billingCyclesTable, deliverySchedulesTable } from "@workspace/db";
import { eq, and, sql, count } from "drizzle-orm";
import {
  ListSubscriptionsQueryParams,
  CreateSubscriptionBody,
  UpdateSubscriptionBody,
  PauseSubscriptionBody,
} from "@workspace/api-zod";

const router = Router();

async function enrichSub(sub: typeof subscriptionsTable.$inferSelect) {
  const [plan] = await db.select().from(subscriptionPlansTable).where(eq(subscriptionPlansTable.id, sub.planId));
  const [boxTypeObj] = plan ? await db.select().from(boxTypesTable).where(eq(boxTypesTable.id, plan.boxTypeId)) : [];
  const [billingCycleObj] = plan ? await db.select().from(billingCyclesTable).where(eq(billingCyclesTable.id, plan.billingCycleId)) : [];
  
  const [nextDelivery] = await db.select()
    .from(deliverySchedulesTable)
    .where(and(eq(deliverySchedulesTable.subscriptionId, sub.id), eq(deliverySchedulesTable.status, "scheduled")))
    .limit(1);

  return {
    id: sub.id,
    customerId: sub.customerId,
    boxType: boxTypeObj?.name ?? "",
    planId: sub.planId,
    planName: `${boxTypeObj?.name || ''} Box`,
    billingCycle: billingCycleObj?.name ?? "monthly",
    status: sub.status,
    price: Number(plan?.price ?? 0),
    nextBillingDate: nextDelivery?.scheduledDate ?? null,
    nextShipDate: nextDelivery?.scheduledDate ?? null,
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
    startDate: startDate,
    status: "active",
  }).returning();

  await db.insert(deliverySchedulesTable).values({
    subscriptionId: sub.id,
    scheduledDate: startDate,
    status: "scheduled"
  });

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

  // Push next delivery date by 1 month
  const [sched] = await db.select().from(deliverySchedulesTable).where(and(eq(deliverySchedulesTable.subscriptionId, id), eq(deliverySchedulesTable.status, "scheduled"))).limit(1);
  const next = sched?.scheduledDate
    ? new Date(sched.scheduledDate)
    : new Date();
  next.setMonth(next.getMonth() + 1);
  const nextStr = next.toISOString().split("T")[0];

  if (sched) {
    await db.update(deliverySchedulesTable).set({ scheduledDate: nextStr }).where(eq(deliverySchedulesTable.id, sched.id));
  } else {
    await db.insert(deliverySchedulesTable).values({ subscriptionId: id, scheduledDate: nextStr, status: "scheduled" });
  }

  const [updated] = await db.select().from(subscriptionsTable).where(eq(subscriptionsTable.id, id));

  res.json(await enrichSub(updated));
});

export default router;
