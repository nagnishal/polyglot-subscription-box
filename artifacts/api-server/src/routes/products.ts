import { Router } from "express";
import { db, productsTable, vendorsTable, boxProductsTable } from "@workspace/db";
import { eq, ilike, or, count } from "drizzle-orm";
import { Review } from "../lib/mongo-models";
import { ListProductsQueryParams, CreateProductBody } from "@workspace/api-zod";

const router = Router();

async function enrichProduct(p: typeof productsTable.$inferSelect) {
  const [vendor] = p.vendorId
    ? await db.select().from(vendorsTable).where(eq(vendorsTable.id, p.vendorId))
    : [null];
  const stats = await Review.aggregate([
    { $match: { productId: p.id } },
    { $group: { _id: null, avgRating: { $avg: "$rating" }, count: { $sum: 1 } } }
  ]);

  return {
    ...p,
    price: Number(p.price),
    vendorName: vendor?.companyName ?? null,
    avgRating: Number(stats[0]?.avgRating ?? 0),
    reviewCount: Number(stats[0]?.count ?? 0),
    createdAt: p.createdAt.toISOString(),
  };
}

// GET /products
router.get("/products", async (req, res) => {
  const query = ListProductsQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: "Invalid query" }); return; }
  const { category, search, vendorId, limit, offset } = query.data;

  let dbQuery = db.select().from(productsTable).$dynamic();
  if (category) dbQuery = dbQuery.where(eq(productsTable.category, category));
  if (vendorId) dbQuery = dbQuery.where(eq(productsTable.vendorId, vendorId));
  if (search) dbQuery = dbQuery.where(or(ilike(productsTable.name, `%${search}%`), ilike(productsTable.description, `%${search}%`)));

  const [rows, total] = await Promise.all([
    dbQuery.limit(limit).offset(offset),
    db.select({ count: count() }).from(productsTable),
  ]);

  const products = await Promise.all(rows.map(enrichProduct));
  res.json({ products, total: Number(total[0]?.count ?? 0) });
});

// POST /products
router.post("/products", async (req, res) => {
  const body = CreateProductBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid body" }); return; }
  const [p] = await db.insert(productsTable).values(body.data).returning();
  res.status(201).json(await enrichProduct(p));
});

// GET /products/:id
router.get("/products/:productId", async (req, res) => {
  const productId = Number(req.params.productId);
  const [p] = await db.select().from(productsTable).where(eq(productsTable.id, productId));
  if (!p) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await enrichProduct(p));
});

// DELETE /products/:productId
router.delete("/products/:productId", async (req, res) => {
  const productId = Number(req.params.productId);
  try {
    // 1. Check if product is in any boxes (optional check, or just delete from box_products)
    await db.delete(boxProductsTable).where(eq(boxProductsTable.productId, productId));
    
    // 2. Delete the product
    const [p] = await db.delete(productsTable).where(eq(productsTable.id, productId)).returning();
    
    if (!p) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    
    res.json({ success: true, message: "Product removed" });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to remove product" });
  }
});
export default router;
