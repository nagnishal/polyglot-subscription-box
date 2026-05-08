import { pgTable, serial, text, timestamp, integer, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { customersTable } from "./customers";
import { subscriptionPlansTable } from "./subscriptions";

export const giftSubscriptionsTable = pgTable("gift_subscriptions", {
  id: serial("id").primaryKey(),
  purchaserId: integer("purchaser_id").notNull().references(() => customersTable.id),
  recipientEmail: text("recipient_email").notNull(),
  recipientName: text("recipient_name").notNull(),
  boxType: text("box_type").notNull(),
  planId: integer("plan_id").notNull().references(() => subscriptionPlansTable.id),
  months: integer("months").notNull(),
  message: text("message"),
  startDate: date("start_date").notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertGiftSchema = createInsertSchema(giftSubscriptionsTable).omit({ id: true, createdAt: true });
export type InsertGift = z.infer<typeof insertGiftSchema>;
export type GiftSubscription = typeof giftSubscriptionsTable.$inferSelect;
