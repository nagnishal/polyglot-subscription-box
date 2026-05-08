import { pgTable, serial, text, timestamp, integer, numeric, date, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { customersTable, addressesTable } from "./customers";

export const subscriptionStatusEnum = pgEnum("subscription_status", ["active", "paused", "cancelled", "gift"]);

// 1. Box Types (BCNF)
export const boxTypesTable = pgTable("box_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(), // e.g., beauty, snacks
  description: text("description"),
});

// 2. Billing Cycles (BCNF)
export const billingCyclesTable = pgTable("billing_cycles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(), // e.g., monthly, quarterly
  intervalMonths: integer("interval_months").notNull(),
});

// 3. Subscription Plans (BCNF - determined purely by boxType and billingCycle)
export const subscriptionPlansTable = pgTable("subscription_plans", {
  id: serial("id").primaryKey(),
  boxTypeId: integer("box_type_id").notNull().references(() => boxTypesTable.id),
  billingCycleId: integer("billing_cycle_id").notNull().references(() => billingCyclesTable.id),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
});

// 4. Subscriptions
export const subscriptionsTable = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => customersTable.id),
  planId: integer("plan_id").notNull().references(() => subscriptionPlansTable.id),
  addressId: integer("address_id").references(() => addressesTable.id),
  status: subscriptionStatusEnum("status").notNull().default("active"),
  startDate: date("start_date").notNull(),
  pauseUntil: date("pause_until"),
  cancelledAt: timestamp("cancelled_at"),
  cancelReason: text("cancel_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 5. Delivery Schedules (BCNF)
export const deliverySchedulesTable = pgTable("delivery_schedules", {
  id: serial("id").primaryKey(),
  subscriptionId: integer("subscription_id").notNull().references(() => subscriptionsTable.id),
  scheduledDate: date("scheduled_date").notNull(),
  status: text("status").notNull().default("scheduled"), // scheduled, skipped, processed
});

export const insertSubscriptionSchema = createInsertSchema(subscriptionsTable).omit({ id: true, createdAt: true });
export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;
export type Subscription = typeof subscriptionsTable.$inferSelect;
