import { Router } from "express";
import { db, productsTable, reviewsTable, preferencesTable, boxProductsTable, boxesTable, vendorsTable } from "@workspace/db";
import { eq, desc, avg, count, inArray, ne } from "drizzle-orm";
import { GetRecommendationsQueryParams } from "@workspace/api-zod";

const router = Router();

async function enrichProduct(p: typeof productsTable.$inferSelect) {
  const [vendor] = p.vendorId
    ? await db.select().from(vendorsTable).where(eq(vendorsTable.id, p.vendorId))
    : [null];
  const stats = await db.select({ avgRating: avg(reviewsTable.rating), cnt: count() })
    .from(reviewsTable).where(eq(reviewsTable.productId, p.id));
  return {
    ...p,
    price: Number(p.price),
    vendorName: vendor?.companyName ?? null,
    avgRating: Number(stats[0]?.avgRating ?? 4.2),
    reviewCount: Number(stats[0]?.cnt ?? 0),
    createdAt: p.createdAt.toISOString(),
  };
}

// GET /customers/:id/recommendations
router.get("/customers/:customerId/recommendations", async (req, res) => {
  const customerId = Number(req.params.customerId);
  const query = GetRecommendationsQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: "Invalid query" }); return; }
  const { boxType, limit } = query.data;

  // Simple collaborative filtering: products highly rated that the customer hasn't received yet
  const customerBoxes = await db.select().from(boxesTable).where(eq(boxesTable.customerId, customerId));
  const boxIds = customerBoxes.map(b => b.id);

  let alreadySeenIds: number[] = [];
  if (boxIds.length > 0) {
    const seen = await db.select().from(boxProductsTable).where(inArray(boxProductsTable.boxId, boxIds));
    alreadySeenIds = seen.map(s => s.productId);
  }

  // Get customer preferences to filter by box type
  const prefs = await db.select().from(preferencesTable).where(eq(preferencesTable.customerId, customerId));
  const preferredBoxTypes = prefs.map(p => p.boxType);

  // Fetch products with good ratings
  let productsQuery = db.select().from(productsTable).where(eq(productsTable.inStock, true)).$dynamic();
  if (boxType) productsQuery = productsQuery.where(eq(productsTable.boxType, boxType));

  const products = await productsQuery.limit(50);

  // Score products
  const scored = await Promise.all(
    products
      .filter(p => !alreadySeenIds.includes(p.id))
      .map(async (p) => {
        const stats = await db.select({ avgRating: avg(reviewsTable.rating), cnt: count() })
          .from(reviewsTable).where(eq(reviewsTable.productId, p.id));
        const rating = Number(stats[0]?.avgRating ?? 3.5);
        const reviewCount = Number(stats[0]?.cnt ?? 0);

        // Score: weighted average + preference match bonus
        const prefBonus = preferredBoxTypes.includes(p.boxType) ? 0.5 : 0;
        const score = Math.min(5, rating + prefBonus + (reviewCount > 5 ? 0.2 : 0));

        const reason = prefBonus > 0
          ? `Matches your ${p.boxType} preferences`
          : reviewCount > 5
          ? `Highly rated by ${reviewCount} subscribers`
          : `Popular in the ${p.boxType} community`;

        return { product: await enrichProduct(p), score: Math.round(score * 10) / 10, reason };
      })
  );

  const recommendations = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  res.json({ recommendations, modelVersion: "collaborative-filter-v1" });
});

// GET /recommendations/trending
router.get("/recommendations/trending", async (req, res) => {
  const boxType = req.query.boxType as string | undefined;
  const limit = Number(req.query.limit ?? 8);

  let q = db.select().from(productsTable).where(eq(productsTable.inStock, true)).$dynamic();
  if (boxType) q = q.where(eq(productsTable.boxType, boxType));

  const products = await q.limit(50);

  const withRatings = await Promise.all(products.map(async (p) => {
    const stats = await db.select({ avgRating: avg(reviewsTable.rating), cnt: count() })
      .from(reviewsTable).where(eq(reviewsTable.productId, p.id));
    return { product: p, avgRating: Number(stats[0]?.avgRating ?? 3.5), cnt: Number(stats[0]?.cnt ?? 0) };
  }));

  const trending = withRatings
    .sort((a, b) => (b.avgRating * Math.log1p(b.cnt)) - (a.avgRating * Math.log1p(a.cnt)))
    .slice(0, limit)
    .map(r => r.product);

  const enriched = await Promise.all(trending.map(enrichProduct));
  res.json(enriched);
});

export default router;
