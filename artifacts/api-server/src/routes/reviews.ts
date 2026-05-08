import { Router } from "express";
import { db, customersTable, productsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { ListReviewsQueryParams, CreateReviewBody } from "@workspace/api-zod";
import { Review } from "../lib/mongo-models";

const router = Router();

// GET /reviews
router.get("/reviews", async (req, res) => {
  const query = ListReviewsQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: "Invalid query" }); return; }
  const { productId, customerId, boxId, limit, offset } = query.data;

  const filter: any = {};
  if (productId) filter.productId = productId;
  if (customerId) filter.customerId = customerId;
  if (boxId) filter.boxId = boxId;

  const [rows, total] = await Promise.all([
    Review.find(filter).sort({ createdAt: -1 }).skip(offset).limit(limit),
    Review.countDocuments(filter),
  ]);

  const reviews = await Promise.all(rows.map(async (r) => {
    const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, r.customerId));
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, r.productId));
    
    // Convert Mongoose document to plain object and handle virtuals
    const reviewObj = r.toJSON();
    
    return {
      ...reviewObj,
      customerName: customer ? `${customer.firstName} ${customer.lastName}` : "Unknown",
      customerAvatar: customer?.avatarUrl ?? null,
      productName: product?.name ?? "Unknown",
      createdAt: reviewObj.createdAt.toISOString(),
    };
  }));

  res.json({ reviews, total });
});

// POST /reviews
router.post("/reviews", async (req, res) => {
  const body = CreateReviewBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid body" }); return; }

  const newReview = await Review.create(body.data);
  const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, newReview.customerId));
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, newReview.productId));

  const reviewObj = newReview.toJSON();

  res.status(201).json({
    ...reviewObj,
    customerName: customer ? `${customer.firstName} ${customer.lastName}` : "Unknown",
    customerAvatar: customer?.avatarUrl ?? null,
    productName: product?.name ?? "Unknown",
    createdAt: reviewObj.createdAt.toISOString(),
  });
});

export default router;
