import { Router } from "express";
import { db, customersTable, subscriptionsTable, paymentsTable, boxesTable, productsTable, vendorsTable, reviewsTable } from "@workspace/db";
import { eq, count, sum, avg, sql } from "drizzle-orm";

const router = Router();

// GET /analytics/dashboard
router.get("/analytics/dashboard", async (req, res) => {
  const [
    totalCustomers,
    activeSubscriptions,
    monthlyRevenue,
    boxesShipped,
    avgRating,
    pendingVendors,
    cancelledSubs,
    totalSubs,
  ] = await Promise.all([
    db.select({ count: count() }).from(customersTable),
    db.select({ count: count() }).from(subscriptionsTable).where(eq(subscriptionsTable.status, "active")),
    db.select({ total: sum(paymentsTable.amount) }).from(paymentsTable)
      .where(sql`${paymentsTable.createdAt} >= date_trunc('month', now())`),
    db.select({ count: count() }).from(boxesTable)
      .where(sql`${boxesTable.shipDate} >= date_trunc('month', now())`),
    db.select({ avg: avg(reviewsTable.rating) }).from(reviewsTable),
    db.select({ count: count() }).from(vendorsTable).where(eq(vendorsTable.status, "pending")),
    db.select({ count: count() }).from(subscriptionsTable).where(eq(subscriptionsTable.status, "cancelled")),
    db.select({ count: count() }).from(subscriptionsTable),
  ]);

  const churnRate = Number(totalSubs[0]?.count ?? 1) > 0
    ? (Number(cancelledSubs[0]?.count ?? 0) / Number(totalSubs[0]?.count ?? 1)) * 100
    : 0;

  // Revenue by box type via plans join
  const revenueByBoxType = await db.execute(sql`
    SELECT p.box_type, COUNT(*) as count,
      SUM(pay.amount) as revenue
    FROM subscriptions s
    JOIN plans p ON s.plan_id = p.id
    LEFT JOIN payments pay ON pay.subscription_id = s.id
    GROUP BY p.box_type
  `);

  // Subscriptions by status
  const subsByStatus = await db.execute(sql`
    SELECT status, COUNT(*) as count FROM subscriptions GROUP BY status
  `);

  // Monthly revenue last 6 months
  const monthlyChart = await db.execute(sql`
    SELECT to_char(date_trunc('month', created_at), 'Mon YYYY') as month,
           SUM(amount) as revenue
    FROM payments
    WHERE created_at >= now() - interval '6 months'
    GROUP BY date_trunc('month', created_at)
    ORDER BY date_trunc('month', created_at)
  `);

  res.json({
    totalCustomers: Number(totalCustomers[0]?.count ?? 0),
    activeSubscriptions: Number(activeSubscriptions[0]?.count ?? 0),
    monthlyRevenue: Number(monthlyRevenue[0]?.total ?? 0),
    boxesShippedThisMonth: Number(boxesShipped[0]?.count ?? 0),
    avgBoxRating: Math.round(Number(avgRating[0]?.avg ?? 0) * 10) / 10,
    pendingVendors: Number(pendingVendors[0]?.count ?? 0),
    churnRate: Math.round(churnRate * 10) / 10,
    revenueByBoxType: (revenueByBoxType.rows ?? []).map((r: Record<string, unknown>) => ({
      boxType: r.box_type as string,
      revenue: Number(r.revenue ?? 0),
      count: Number(r.count ?? 0),
    })),
    subscriptionsByStatus: (subsByStatus.rows ?? []).map((r: Record<string, unknown>) => ({
      status: r.status as string,
      count: Number(r.count ?? 0),
    })),
    monthlyRevenueChart: (monthlyChart.rows ?? []).map((r: Record<string, unknown>) => ({
      month: r.month as string,
      revenue: Number(r.revenue ?? 0),
    })),
  });
});

// GET /analytics/inventory-forecast
router.get("/analytics/inventory-forecast", async (req, res) => {
  const boxType = req.query.boxType as string | undefined;

  let q = db.select().from(productsTable).$dynamic();
  if (boxType) q = q.where(eq(productsTable.boxType, boxType));

  const products = await q.limit(30);
  const activeSubs = Number((await db.select({ count: count() }).from(subscriptionsTable).where(eq(subscriptionsTable.status, "active")))[0]?.count ?? 0);

  const forecast = products.map(p => {
    const forecastedDemand = Math.ceil(activeSubs * 0.15); // ~15% of active subs want each product
    const shortfall = Math.max(0, forecastedDemand - p.stockQty);
    const status = shortfall === 0 ? "ok" : shortfall < 10 ? "low" : "critical";
    return {
      productId: p.id,
      productName: p.name,
      boxType: p.boxType,
      currentStock: p.stockQty,
      forecastedDemand,
      shortfall,
      status,
    };
  });

  res.json(forecast);
});

// GET /analytics/churn
router.get("/analytics/churn", async (req, res) => {
  const [cancelled, total] = await Promise.all([
    db.select({ count: count() }).from(subscriptionsTable).where(eq(subscriptionsTable.status, "cancelled")),
    db.select({ count: count() }).from(subscriptionsTable),
  ]);

  const churnRate = Number(total[0]?.count ?? 1) > 0
    ? (Number(cancelled[0]?.count ?? 0) / Number(total[0]?.count ?? 1)) * 100
    : 0;

  const cancellationsThisMonth = await db.select({ count: count() }).from(subscriptionsTable)
    .where(sql`${subscriptionsTable.cancelledAt} >= date_trunc('month', now())`);

  // Get cancellation reasons breakdown
  const reasons = await db.execute(sql`
    SELECT cancel_reason, COUNT(*) as count
    FROM subscriptions
    WHERE status = 'cancelled' AND cancel_reason IS NOT NULL
    GROUP BY cancel_reason
    ORDER BY count DESC
    LIMIT 5
  `);

  // Churn by box type
  const churnByType = await db.execute(sql`
    SELECT p.box_type,
      ROUND(COUNT(CASE WHEN s.status='cancelled' THEN 1 END)::numeric / NULLIF(COUNT(*),0) * 100, 1) as rate
    FROM subscriptions s JOIN plans p ON s.plan_id=p.id
    GROUP BY p.box_type
  `);

  res.json({
    churnRate: Math.round(churnRate * 10) / 10,
    cancellationsThisMonth: Number(cancellationsThisMonth[0]?.count ?? 0),
    topReasons: (reasons.rows ?? []).map((r: Record<string, unknown>) => ({
      reason: r.cancel_reason as string,
      count: Number(r.count ?? 0),
    })),
    churnByBoxType: (churnByType.rows ?? []).map((r: Record<string, unknown>) => ({
      boxType: r.box_type as string,
      rate: Number(r.rate ?? 0),
    })),
  });
});

// GET /analytics/box-ratings
router.get("/analytics/box-ratings", async (req, res) => {
  const result = await db.execute(sql`
    SELECT
      to_char(date_trunc('month', r.created_at), 'Mon YYYY') as month,
      b.box_type,
      ROUND(AVG(r.rating)::numeric, 1) as avg_rating,
      COUNT(*) as count
    FROM reviews r
    JOIN boxes b ON r.box_id = b.id
    WHERE r.created_at >= now() - interval '6 months'
    GROUP BY date_trunc('month', r.created_at), b.box_type
    ORDER BY date_trunc('month', r.created_at)
  `);

  res.json((result.rows ?? []).map((r: Record<string, unknown>) => ({
    month: r.month as string,
    boxType: r.box_type as string,
    avgRating: Number(r.avg_rating ?? 0),
    count: Number(r.count ?? 0),
  })));
});

export default router;
