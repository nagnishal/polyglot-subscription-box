import { Router } from "express";
import { db, customersTable, addressesTable, subscriptionsTable, boxesTable } from "@workspace/db";
import { eq, ilike, or, sql, count } from "drizzle-orm";
import {
  ListCustomersQueryParams,
  CreateCustomerBody,
  UpdateCustomerBody,
  CreateAddressBody,
} from "@workspace/api-zod";

const router = Router();

// GET /customers
router.get("/customers", async (req, res) => {
  const query = ListCustomersQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { limit, offset, search } = query.data;
  let base = db
    .select({
      id: customersTable.id,
      email: customersTable.email,
      firstName: customersTable.firstName,
      lastName: customersTable.lastName,
      avatarUrl: customersTable.avatarUrl,
      createdAt: customersTable.createdAt,
    })
    .from(customersTable)
    .$dynamic();

  if (search) {
    base = base.where(
      or(
        ilike(customersTable.firstName, `%${search}%`),
        ilike(customersTable.lastName, `%${search}%`),
        ilike(customersTable.email, `%${search}%`)
      )
    );
  }

  const [rows, totalRows] = await Promise.all([
    base.limit(limit).offset(offset),
    db.select({ count: count() }).from(customersTable),
  ]);

  const customers = await Promise.all(
    rows.map(async (c) => {
      const [activeSubs, totalBoxes] = await Promise.all([
        db.select({ count: count() }).from(subscriptionsTable).where(
          sql`${subscriptionsTable.customerId} = ${c.id} AND ${subscriptionsTable.status} = 'active'`
        ),
        db.select({ count: count() }).from(boxesTable).where(eq(boxesTable.customerId, c.id)),
      ]);
      return {
        ...c,
        activeSubscriptions: Number(activeSubs[0]?.count ?? 0),
        totalBoxes: Number(totalBoxes[0]?.count ?? 0),
      };
    })
  );

  res.json({ customers, total: Number(totalRows[0]?.count ?? 0) });
});

// POST /customers
router.post("/customers", async (req, res) => {
  const body = CreateCustomerBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const [c] = await db.insert(customersTable).values(body.data).returning();
  res.status(201).json({ ...c, activeSubscriptions: 0, totalBoxes: 0 });
});

// GET /customers/:id
router.get("/customers/:customerId", async (req, res) => {
  const customerId = Number(req.params.customerId);
  const [c] = await db.select().from(customersTable).where(eq(customersTable.id, customerId));
  if (!c) { res.status(404).json({ error: "Not found" }); return; }

  const [activeSubs, totalBoxes] = await Promise.all([
    db.select({ count: count() }).from(subscriptionsTable).where(
      sql`${subscriptionsTable.customerId} = ${customerId} AND ${subscriptionsTable.status} = 'active'`
    ),
    db.select({ count: count() }).from(boxesTable).where(eq(boxesTable.customerId, customerId)),
  ]);

  res.json({
    ...c,
    activeSubscriptions: Number(activeSubs[0]?.count ?? 0),
    totalBoxes: Number(totalBoxes[0]?.count ?? 0),
  });
});

// PATCH /customers/:id
router.patch("/customers/:customerId", async (req, res) => {
  const customerId = Number(req.params.customerId);
  const body = UpdateCustomerBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid body" }); return; }
  const [c] = await db.update(customersTable).set(body.data).where(eq(customersTable.id, customerId)).returning();
  if (!c) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...c, activeSubscriptions: 0, totalBoxes: 0 });
});

// GET /customers/:id/addresses
router.get("/customers/:customerId/addresses", async (req, res) => {
  const customerId = Number(req.params.customerId);
  const rows = await db.select().from(addressesTable).where(eq(addressesTable.customerId, customerId));
  res.json(rows);
});

// POST /customers/:id/addresses
router.post("/customers/:customerId/addresses", async (req, res) => {
  const customerId = Number(req.params.customerId);
  const body = CreateAddressBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid body" }); return; }
  const [addr] = await db.insert(addressesTable).values({ ...body.data, customerId }).returning();
  res.status(201).json(addr);
});

export default router;
