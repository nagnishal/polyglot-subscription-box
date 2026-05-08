import { Router } from "express";
import { db, boxesTable, boxProductsTable, productsTable, vendorsTable } from "@workspace/db";
import { eq, and, count } from "drizzle-orm";
import { Review } from "../lib/mongo-models";
import { ListBoxesQueryParams } from "@workspace/api-zod";

const router = Router();

async function enrichProduct(p: typeof productsTable.$inferSelect) {
  const [vendor] = p.vendorId
    ? await db.select().from(vendorsTable).where(eq(vendorsTable.id, p.vendorId))
    : [null];
  const stats = await Review.aggregate([
    { $match: { productId: p.id } },
    { $group: { _id: null, avgRating: { $avg: "$rating" }, cnt: { $sum: 1 } } }
  ]);
  return {
    ...p,
    price: Number(p.price),
    vendorName: vendor?.companyName ?? null,
    avgRating: Number(stats[0]?.avgRating ?? 0),
    reviewCount: Number(stats[0]?.cnt ?? 0),
    createdAt: p.createdAt.toISOString(),
  };
}

async function enrichBox(box: typeof boxesTable.$inferSelect) {
  const bps = await db.select().from(boxProductsTable).where(eq(boxProductsTable.boxId, box.id));
  const products = await Promise.all(
    bps.map(async (bp) => {
      const [p] = await db.select().from(productsTable).where(eq(productsTable.id, bp.productId));
      return p ? enrichProduct(p) : null;
    })
  );
  const validProducts = (await Promise.all(products)).filter(Boolean) as Awaited<ReturnType<typeof enrichProduct>>[];
  const totalValue = validProducts.reduce((sum, p) => sum + p.price, 0);

  return {
    id: box.id,
    subscriptionId: box.subscriptionId,
    customerId: box.customerId,
    boxType: box.boxType,
    shipDate: box.shipDate,
    status: box.status,
    trackingNumber: box.trackingNumber ?? null,
    rating: box.rating ?? null,
    imageUrl: box.imageUrl ?? null,
    productCount: validProducts.length,
    totalValue,
    createdAt: box.createdAt.toISOString(),
    products: validProducts,
  };
}

// GET /boxes
router.get("/boxes", async (req, res) => {
  const query = ListBoxesQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: "Invalid query" }); return; }
  const { customerId, subscriptionId, limit, offset } = query.data;

  let dbQuery = db.select().from(boxesTable).$dynamic();
  const conditions = [];
  if (customerId) conditions.push(eq(boxesTable.customerId, customerId));
  if (subscriptionId) conditions.push(eq(boxesTable.subscriptionId, subscriptionId));
  if (conditions.length) dbQuery = dbQuery.where(and(...conditions));

  const [rows, total] = await Promise.all([
    dbQuery.limit(limit).offset(offset),
    db.select({ count: count() }).from(boxesTable),
  ]);

  const boxes = await Promise.all(rows.map(enrichBox));
  res.json({ boxes, total: Number(total[0]?.count ?? 0) });
});

// GET /boxes/:id
router.get("/boxes/:boxId", async (req, res) => {
  const boxId = Number(req.params.boxId);
  const [box] = await db.select().from(boxesTable).where(eq(boxesTable.id, boxId));
  if (!box) { res.status(404).json({ error: "Not found" }); return; }

  res.json(await enrichBox(box));
});

// PATCH /boxes/:id/products — swap one product for another
router.patch("/boxes/:boxId/products", async (req, res) => {
  const boxId = Number(req.params.boxId);
  const { removeProductId, addProductId } = req.body as { removeProductId: number; addProductId: number };

  if (!removeProductId || !addProductId) {
    res.status(400).json({ error: "removeProductId and addProductId are required" });
    return;
  }

  // Verify the box exists
  const [box] = await db.select().from(boxesTable).where(eq(boxesTable.id, boxId));
  if (!box) { res.status(404).json({ error: "Box not found" }); return; }

  // Remove old product from box_products
  await db.delete(boxProductsTable)
    .where(and(eq(boxProductsTable.boxId, boxId), eq(boxProductsTable.productId, removeProductId)));

  // Add new product to box_products
  await db.insert(boxProductsTable).values({ boxId, productId: addProductId });

  res.json(await enrichBox(box));
});

export default router;
