import { Router } from "express";
import { db, vendorsTable, productsTable } from "@workspace/db";
import { eq, count, sql } from "drizzle-orm";
import { ListVendorsQueryParams, SubmitVendorBody, UpdateVendorBody } from "@workspace/api-zod";

const router = Router();

async function enrichVendor(v: typeof vendorsTable.$inferSelect) {
  const [products] = await db.select({ count: count() }).from(productsTable).where(eq(productsTable.vendorId, v.id));
  return { ...v, productCount: Number(products?.count ?? 0), createdAt: v.createdAt.toISOString() };
}

// GET /vendors
router.get("/vendors", async (req, res) => {
  const query = ListVendorsQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: "Invalid query" }); return; }
  const { status, limit, offset } = query.data;

  let dbQuery = db.select().from(vendorsTable).$dynamic();
  if (status) dbQuery = dbQuery.where(eq(vendorsTable.status, status));

  const [rows, total] = await Promise.all([
    dbQuery.limit(limit).offset(offset),
    db.select({ count: count() }).from(vendorsTable),
  ]);

  const vendors = await Promise.all(rows.map(enrichVendor));
  res.json({ vendors, total: Number(total[0]?.count ?? 0) });
});

// POST /vendors
router.post("/vendors", async (req, res) => {
  const body = SubmitVendorBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid body" }); return; }
  const [v] = await db.insert(vendorsTable).values(body.data).returning();
  res.status(201).json(await enrichVendor(v));
});

// GET /vendors/:id
router.get("/vendors/:vendorId", async (req, res) => {
  const id = Number(req.params.vendorId);
  const [v] = await db.select().from(vendorsTable).where(eq(vendorsTable.id, id));
  if (!v) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await enrichVendor(v));
});

// PATCH /vendors/:id
router.patch("/vendors/:vendorId", async (req, res) => {
  const id = Number(req.params.vendorId);
  const body = UpdateVendorBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid body" }); return; }
  const [v] = await db.update(vendorsTable).set(body.data).where(eq(vendorsTable.id, id)).returning();
  if (!v) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await enrichVendor(v));
});

export default router;

// DELETE /vendors/:vendorId
router.delete("/vendors/:vendorId", async (req, res) => {
  const id = Number(req.params.vendorId);
  try {
    // 1. Delete associated products
    await db.delete(productsTable).where(eq(productsTable.vendorId, id));
    
    // 2. Clear vendorId from users
    await db.execute(sql`UPDATE users SET vendor_id = NULL WHERE vendor_id = ${id}`);
    
    // 3. Delete the vendor
    const [v] = await db.delete(vendorsTable).where(eq(vendorsTable.id, id)).returning();
    
    if (!v) {
      res.status(404).json({ error: "Vendor not found" });
      return;
    }
    
    res.json({ success: true, message: "Vendor and associated products removed" });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to remove vendor" });
  }
});
