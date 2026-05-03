import { Router } from "express";
import { db, paymentsTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { ListPaymentsQueryParams } from "@workspace/api-zod";

const router = Router();

// GET /customers/:id/payments
router.get("/customers/:customerId/payments", async (req, res) => {
  const customerId = Number(req.params.customerId);
  const query = ListPaymentsQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: "Invalid query" }); return; }
  const { limit, offset } = query.data;

  const [rows, total] = await Promise.all([
    db.select().from(paymentsTable).where(eq(paymentsTable.customerId, customerId)).limit(limit).offset(offset),
    db.select({ count: count() }).from(paymentsTable).where(eq(paymentsTable.customerId, customerId)),
  ]);

  res.json({
    payments: rows.map(p => ({ ...p, amount: Number(p.amount), createdAt: p.createdAt.toISOString() })),
    total: Number(total[0]?.count ?? 0),
  });
});

export default router;
