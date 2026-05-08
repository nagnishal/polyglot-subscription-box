import "dotenv/config";
import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { eq } from "drizzle-orm";
import {
  usersTable,
  customersTable,
  vendorsTable,
} from "./schema";

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

const DEMO_ACCOUNTS = [
  {
    email: "admin@demo.com",
    password: "demo1234",
    role: "admin" as const,
    firstName: "Nag",
    lastName: "Nishal",
  },
  {
    email: "vendor@demo.com",
    password: "demo1234",
    role: "vendor" as const,
    firstName: "Demo",
    lastName: "Vendor",
    companyName: "DemoShop Co.",
  },
  {
    email: "customer@demo.com",
    password: "demo1234",
    role: "customer" as const,
    firstName: "Demo",
    lastName: "Customer",
  },
];

async function seedDemoAccounts() {
  console.log("🌱 Seeding demo accounts...\n");

  for (const acc of DEMO_ACCOUNTS) {
    const passwordHash = await bcrypt.hash(acc.password, 10);
    const existing = await db.select().from(usersTable).where(eq(usersTable.email, acc.email));
    
    if (existing.length > 0) {
      await db.update(usersTable).set({ passwordHash }).where(eq(usersTable.email, acc.email));
      console.log(`🔄 Updated password for: ${acc.email}`);
      continue;
    }
    let customerId: number | null = null;
    let vendorId: number | null = null;

    if (acc.role === "customer") {
      const [c] = await db.insert(customersTable).values({
        email: acc.email,
        firstName: acc.firstName,
        lastName: acc.lastName,
      }).returning();
      customerId = c.id;
    }

    if (acc.role === "vendor") {
      const [v] = await db.insert(vendorsTable).values({
        companyName: (acc as any).companyName ?? `${acc.firstName}'s Store`,
        contactName: `${acc.firstName} ${acc.lastName}`,
        email: acc.email,
        category: "beauty",
        description: "Demo vendor for presentation purposes.",
        status: "approved",
      }).returning();
      vendorId = v.id;
    }

    await db.insert(usersTable).values({
      email: acc.email,
      passwordHash,
      role: acc.role,
      firstName: acc.firstName,
      lastName: acc.lastName,
      customerId,
      vendorId,
    });

    console.log(`✅ Created [${acc.role.padEnd(8)}] ${acc.email}  →  password: ${acc.password}`);
  }

  console.log("\n🎉 Done!\n");
  console.log("  ADMIN    → admin@demo.com    / demo1234");
  console.log("  VENDOR   → vendor@demo.com   / demo1234");
  console.log("  CUSTOMER → customer@demo.com / demo1234\n");
  await pool.end();
}

seedDemoAccounts().catch((e) => { console.error(e); process.exit(1); });
