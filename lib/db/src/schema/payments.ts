import { pgTable, serial, text, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { customersTable, addressesTable } from "./customers";
import { subscriptionsTable } from "./subscriptions";

export const billingInformationTable = pgTable("billing_information", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => customersTable.id),
  addressId: integer("address_id").references(() => addressesTable.id),
  cardLastFour: text("card_last_four").notNull(),
  cardExpiry: text("card_expiry").notNull(), // MM/YY
  method: text("method").notNull().default("card"),
});

export const paymentsTable = pgTable("payments", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => customersTable.id),
  subscriptionId: integer("subscription_id").notNull().references(() => subscriptionsTable.id),
  billingInfoId: integer("billing_info_id").notNull().references(() => billingInformationTable.id),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("USD"),
  status: text("status").notNull().default("succeeded"),
  billingPeriod: text("billing_period").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertPaymentSchema = createInsertSchema(paymentsTable).omit({ id: true, createdAt: true });
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof paymentsTable.$inferSelect;
