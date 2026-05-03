import { pgTable, serial, text, timestamp, integer, numeric, date, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { subscriptionsTable } from "./subscriptions";
import { customersTable } from "./customers";
import { productsTable } from "./products";

export const boxStatusEnum = ["upcoming", "shipped", "delivered", "rated"] as const;

export const boxesTable = pgTable("boxes", {
  id: serial("id").primaryKey(),
  subscriptionId: integer("subscription_id").notNull().references(() => subscriptionsTable.id),
  customerId: integer("customer_id").notNull().references(() => customersTable.id),
  boxType: text("box_type").notNull(),
  shipDate: date("ship_date").notNull(),
  status: text("status").notNull().default("upcoming"),
  trackingNumber: text("tracking_number"),
  rating: real("rating"),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertBoxSchema = createInsertSchema(boxesTable).omit({ id: true, createdAt: true });
export type InsertBox = z.infer<typeof insertBoxSchema>;
export type Box = typeof boxesTable.$inferSelect;

export const boxProductsTable = pgTable("box_products", {
  id: serial("id").primaryKey(),
  boxId: integer("box_id").notNull().references(() => boxesTable.id),
  productId: integer("product_id").notNull().references(() => productsTable.id),
});

export const insertBoxProductSchema = createInsertSchema(boxProductsTable).omit({ id: true });
export type InsertBoxProduct = z.infer<typeof insertBoxProductSchema>;
export type BoxProduct = typeof boxProductsTable.$inferSelect;
