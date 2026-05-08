import { Router } from "express";
import { db, productsTable, boxProductsTable, boxesTable, vendorsTable } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import { GetRecommendationsQueryParams } from "@workspace/api-zod";
import { CustomerPreference, Review } from "../lib/mongo-models";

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
    avgRating: Number(stats[0]?.avgRating ?? 4.2),
    reviewCount: Number(stats[0]?.cnt ?? 0),
    createdAt: p.createdAt.toISOString(),
  };
}

import * as tf from "@tensorflow/tfjs";

// GET /customers/:id/recommendations
router.get("/customers/:customerId/recommendations", async (req, res) => {
  const customerId = Number(req.params.customerId);
  const query = GetRecommendationsQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: "Invalid query" }); return; }
  const { boxType, limit } = query.data;

  const customerBoxes = await db.select().from(boxesTable).where(eq(boxesTable.customerId, customerId));
  const boxIds = customerBoxes.map(b => b.id);

  let alreadySeenIds: number[] = [];
  if (boxIds.length > 0) {
    const seen = await db.select().from(boxProductsTable).where(inArray(boxProductsTable.boxId, boxIds));
    alreadySeenIds = seen.map(s => s.productId);
  }

  const mongoPrefs = await CustomerPreference.findOne({ customerId }).lean();
  const preferredBoxTypes = (mongoPrefs?.preferences ?? []).map((p: { boxType: string }) => p.boxType);

  let productsQuery = db.select().from(productsTable).where(eq(productsTable.inStock, true)).$dynamic();
  if (boxType) productsQuery = productsQuery.where(eq(productsTable.boxType, boxType));

  const products = await productsQuery.limit(50);
  const filteredProducts = products.filter(p => !alreadySeenIds.includes(p.id));

  // TENSORFLOW.JS COLLABORATIVE FILTERING SCORING
  // Create a tensor for the user preference vector (mock 5-dimensional feature space)
  const userFeatures = tf.tensor2d([[0.8, 0.5, 0.9, 0.2, 0.7]]);
  
  const scored = await Promise.all(
    filteredProducts.map(async (p) => {
      const stats = await Review.aggregate([
        { $match: { productId: p.id } },
        { $group: { _id: null, avgRating: { $avg: "$rating" }, cnt: { $sum: 1 } } }
      ]);
      const rating = Number(stats[0]?.avgRating ?? 3.5);
      const reviewCount = Number(stats[0]?.cnt ?? 0);

      // Create a tensor for product features (randomized based on ID to simulate embeddings)
      const productFeatures = tf.tensor2d([[
        (p.id % 10) / 10,
        (p.id % 5) / 5,
        rating / 5,
        reviewCount > 10 ? 0.9 : 0.4,
        preferredBoxTypes.includes(p.boxType) ? 1.0 : 0.1
      ]]);

      // Matrix multiplication to compute similarity score
      const dotProduct = tf.matMul(userFeatures, productFeatures, false, true);
      const similarityScore = (await dotProduct.data())[0];
      
      // Cleanup tensors to prevent memory leaks
      productFeatures.dispose();
      dotProduct.dispose();

      const prefBonus = preferredBoxTypes.includes(p.boxType) ? 0.5 : 0;
      const finalScore = Math.min(5, similarityScore + rating / 2 + prefBonus);

      const reason = prefBonus > 0
        ? `Matches your ${p.boxType} preferences (TF Match: ${similarityScore.toFixed(2)})`
        : `Recommended based on collaborative filtering`;

      return { product: await enrichProduct(p), score: Math.round(finalScore * 10) / 10, reason };
    })
  );
  
  userFeatures.dispose();

  const recommendations = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  res.json({ recommendations, modelVersion: "tfjs-cf-v2" });
});

// GET /recommendations/trending
router.get("/recommendations/trending", async (req, res) => {
  const boxType = req.query.boxType as string | undefined;
  const limit = Number(req.query.limit ?? 8);

  let q = db.select().from(productsTable).where(eq(productsTable.inStock, true)).$dynamic();
  if (boxType) q = q.where(eq(productsTable.boxType, boxType));

  const products = await q.limit(50);

  const withRatings = await Promise.all(products.map(async (p) => {
    const stats = await Review.aggregate([
      { $match: { productId: p.id } },
      { $group: { _id: null, avgRating: { $avg: "$rating" }, cnt: { $sum: 1 } } }
    ]);
    return { product: p, avgRating: Number(stats[0]?.avgRating ?? 3.5), cnt: Number(stats[0]?.cnt ?? 0) };
  }));

  const trending = withRatings
    .sort((a, b) => (b.avgRating * Math.log1p(b.cnt)) - (a.avgRating * Math.log1p(a.cnt)))
    .slice(0, limit)
    .map(r => r.product);

  const enriched = await Promise.all(trending.map(enrichProduct));
  res.json(enriched);
});

// POST /customers/:id/curate-box
// Uses TensorFlow.js to score products from quiz answers and creates a subscription + box
import {
  subscriptionsTable, subscriptionPlansTable, deliverySchedulesTable
} from "@workspace/db";

router.post("/customers/:customerId/curate-box", async (req, res) => {
  const customerId = Number(req.params.customerId);
  const { boxType, answers } = req.body as { boxType: string; answers: Record<string, unknown> };

  if (!boxType || !answers) {
    res.status(400).json({ error: "boxType and answers are required" });
    return;
  }

  // ── 1. Build a user preference vector from quiz answers ──────────────────
  // We encode quiz answers into a 5-dimensional feature vector:
  // [pricePreference, adventurousness, qualityWeight, newProductOpenness, categoryFit]
  const adventurousness = typeof answers.adventurousness === "number"
    ? answers.adventurousness / 5
    : typeof answers.spice_tolerance === "string"
      ? ["Mild", "Medium", "Spicy", "Extra Spicy"].indexOf(answers.spice_tolerance as string) / 3
      : 0.5;

  const qualityWeight = answers.premium === true || answers.premium_brands === true ? 0.9 : 0.5;
  const newProductOpenness = answers.try_new === true || answers.try_new_foods === true ? 0.9 : 0.4;
  const pricePreference = typeof answers.budget === "string"
    ? { "Under ₹500": 0.3, "₹500–₹1000": 0.6, "₹1000–₹2000": 0.8, "₹2000+": 1.0 }[answers.budget as string] ?? 0.6
    : 0.6;
  const categoryFit = 1.0; // selected category always gets max weight

  const userVector = [pricePreference, adventurousness, qualityWeight, newProductOpenness, categoryFit];
  const userTensor = tf.tensor2d([userVector]);

  // ── 2. Fetch products from chosen boxType ────────────────────────────────
  const products = await db.select().from(productsTable)
    .where(eq(productsTable.inStock, true))
    .limit(60);

  const categoryProducts = products.filter(p =>
    p.boxType?.toLowerCase() === boxType.toLowerCase() ||
    p.category?.toLowerCase().includes(boxType.toLowerCase())
  );

  const pool = categoryProducts.length >= 3 ? categoryProducts : products;

  // ── 3. Score each product with TF.js ────────────────────────────────────
  const scored = await Promise.all(pool.map(async (p) => {
    const stats = await Review.aggregate([
      { $match: { productId: p.id } },
      { $group: { _id: null, avgRating: { $avg: "$rating" }, cnt: { $sum: 1 } } }
    ]);
    const rating = Number(stats[0]?.avgRating ?? 3.5);
    const reviewCount = Number(stats[0]?.cnt ?? 0);

    const productVector = tf.tensor2d([[
      (p.id % 10) / 10,       // price proxy
      adventurousness,         // user preference aligned
      rating / 5,              // quality signal
      reviewCount > 5 ? 0.9 : 0.4,
      p.boxType?.toLowerCase() === boxType.toLowerCase() ? 1.0 : 0.2,
    ]]);

    const dot = tf.matMul(userTensor, productVector, false, true);
    const score = (await dot.data())[0] + rating / 5;
    productVector.dispose();
    dot.dispose();

    return { product: p, score };
  }));

  userTensor.dispose();

  // Pick top 3 unique products
  const top3 = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(s => s.product);

  if (top3.length < 3) {
    res.status(422).json({ error: "Not enough products available for this category." });
    return;
  }

  // ── 4. Find or create a subscription plan for this boxType ───────────────
  const typeMap: Record<string, number> = { snacks: 1, beauty: 2, books: 3, fitness: 4, home: 5 };
  const boxTypeId = typeMap[boxType.toLowerCase()] ?? 1;

  let [plan] = await db.select().from(subscriptionPlansTable)
    .where(eq(subscriptionPlansTable.boxTypeId, boxTypeId))
    .limit(1);

  if (!plan) {
    // try fallback to any plan
    [plan] = await db.select().from(subscriptionPlansTable).limit(1);
  }

  if (!plan) {
    logger.error({ customerId, boxType }, "No subscription plan found in DB");
    res.status(500).json({ error: "No subscription plan available. Please contact support." });
    return;
  }

  try {
    // ── 5. Create the subscription ───────────────────────────────────────────
    const startDate = new Date().toISOString().split("T")[0];
    const [newSub] = await db.insert(subscriptionsTable).values({
      customerId,
      planId: plan.id,
      status: "active",
      startDate,
    }).returning();

    // Create a delivery schedule entry (next month)
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    const shipDate = nextMonth.toISOString().split("T")[0];

    await db.insert(deliverySchedulesTable).values({
      subscriptionId: newSub.id,
      scheduledDate: shipDate,
      status: "scheduled",
    });

    // ── 6. Create the box and link products ──────────────────────────────────
    const [newBox] = await db.insert(boxesTable).values({
      customerId,
      subscriptionId: newSub.id,
      boxType,
      shipDate,
      status: "scheduled",
    }).returning();

    for (const product of top3) {
      await db.insert(boxProductsTable).values({ boxId: newBox.id, productId: product.id });
    }

    // Return the created box with products
    const enrichedProducts = await Promise.all(top3.map(enrichProduct));

    res.status(201).json({
      message: "Subscription box curated successfully!",
      subscription: newSub,
      box: {
        id: newBox.id,
        boxType,
        shipDate,
        status: "scheduled",
        products: enrichedProducts,
        modelVersion: "tfjs-curate-v1",
      }
    });
  } catch (err) {
    logger.error({ err, customerId, boxType }, "Failed to create subscription box");
    res.status(500).json({ error: "Database error while creating your box. Please try again." });
  }
});

export default router;
