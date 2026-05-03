import { pgTable, serial, text, timestamp, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { customersTable } from "./customers";

export const preferencesTable = pgTable("preferences", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => customersTable.id),
  boxType: text("box_type").notNull(),
  answers: jsonb("answers").notNull().default({}),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertPreferenceSchema = createInsertSchema(preferencesTable).omit({ id: true, updatedAt: true });
export type InsertPreference = z.infer<typeof insertPreferenceSchema>;
export type Preference = typeof preferencesTable.$inferSelect;
