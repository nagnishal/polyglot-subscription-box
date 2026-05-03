import { Router } from "express";
import { db, productsTable, vendorsTable, reviewsTable } from "@workspace/db";
import { eq, ilike, or, sql, count, avg } from "drizzle-orm";
import { ListProductsQueryParams, CreateProductBody } from "@workspace/api-zod";

const router = Router();

async function enrichProduct(p: typeof productsTable.$inferSelect) {
  const [vendor] = p.vendorId
    ? await db.select().from(vendorsTable).where(eq(vendorsTable.id, p.vendorId))
    : [null];
  const stats = await db.select({
    avgRating: avg(reviewsTable.rating),
    count: count(),
  }).from(reviewsTable).where(eq(reviewsTable.productId, p.id));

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

export default router;
