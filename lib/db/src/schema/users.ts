import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";
import { customersTable } from "./customers";
import { vendorsTable } from "./products";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").$type<"customer" | "vendor" | "admin">().notNull(),
  customerId: integer("customer_id").references(() => customersTable.id),
  vendorId: integer("vendor_id").references(() => vendorsTable.id),
  firstName: text("first_name").notNull().default(""),
  lastName: text("last_name").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type User = typeof usersTable.$inferSelect;
export type InsertUser = typeof usersTable.$inferInsert;
