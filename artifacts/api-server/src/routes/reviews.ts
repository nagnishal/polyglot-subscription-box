import { Router } from "express";
import { db, reviewsTable, customersTable, productsTable } from "@workspace/db";
import { eq, and, count } from "drizzle-orm";
import { ListReviewsQueryParams, CreateReviewBody } from "@workspace/api-zod";

const router = Router();

// GET /reviews
router.get("/reviews", async (req, res) => {
  const query = ListReviewsQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: "Invalid query" }); return; }
  const { productId, customerId, boxId, limit, offset } = query.data;

  let dbQuery = db.select().from(reviewsTable).$dynamic();
  const conditions = [];
  if (productId) conditions.push(eq(reviewsTable.productId, productId));
  if (customerId) conditions.push(eq(reviewsTable.customerId, customerId));
  if (boxId) conditions.push(eq(reviewsTable.boxId, boxId));
  if (conditions.length) dbQuery = dbQuery.where(and(...conditions));

  const [rows, total] = await Promise.all([
    dbQuery.limit(limit).offset(offset),
    db.select({ count: count() }).from(reviewsTable),
  ]);

  const reviews = await Promise.all(rows.map(async (r) => {
    const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, r.customerId));
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, r.productId));
    return {
      ...r,
      customerName: customer ? `${customer.firstName} ${customer.lastName}` : "Unknown",
      customerAvatar: customer?.avatarUrl ?? null,
      productName: product?.name ?? "Unknown",
      createdAt: r.createdAt.toISOString(),
    };
  }));

  res.json({ reviews, total: Number(total[0]?.count ?? 0) });
});

// POST /reviews
router.post("/reviews", async (req, res) => {
  const body = CreateReviewBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid body" }); return; }

  const [r] = await db.insert(reviewsTable).values(body.data).returning();
  const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, r.customerId));
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, r.productId));

  res.status(201).json({
    ...r,
    customerName: customer ? `${customer.firstName} ${customer.lastName}` : "Unknown",
    customerAvatar: customer?.avatarUrl ?? null,
    productName: product?.name ?? "Unknown",
    createdAt: r.createdAt.toISOString(),
  });
});

export default router;
