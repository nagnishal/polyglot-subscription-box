import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { eq } from "drizzle-orm";
import mongoose from "mongoose";

// Postgres Schema
import {
  vendorsTable,
  productsTable,
  customersTable,
  addressesTable,
  subscriptionPlansTable,
  boxTypesTable,
  billingCyclesTable,
  subscriptionsTable,
  usersTable,
} from "./schema";

// MongoDB Models
const { Schema, model, models } = mongoose;

const productAttributeSchema = new Schema(
  {
    productId: { type: Number, required: true, unique: true, index: true },
    boxType: { type: String, required: true, index: true },
    attributes: { type: Schema.Types.Mixed, required: true, default: {} },
    tags: { type: [String], default: [], index: true },
    compatiblePreferences: { type: Schema.Types.Mixed, default: {} },
    collaborativeScore: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const ProductAttribute = models["ProductAttribute"] ?? model("ProductAttribute", productAttributeSchema);

async function seed() {
  console.log("Connecting to Postgres...");
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool);

  console.log("Connecting to MongoDB...");
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI not set");
  await mongoose.connect(process.env.MONGODB_URI);

  console.log("Seeding Indian Vendors...");
  const vendorInserts = await db
    .insert(vendorsTable)
    .values([
      {
        companyName: "Haldiram's Snacks",
        contactName: "Rahul Sharma",
        email: "rahul@haldirams.in",
        category: "snacks",
        description: "Authentic Indian sweets and namkeen.",
        status: "approved",
      },
      {
        companyName: "Forest Essentials",
        contactName: "Priya Patel",
        email: "priya@forestessentialsindia.com",
        category: "beauty",
        description: "Luxurious Ayurvedic beauty products.",
        status: "approved",
      },
      {
        companyName: "Rupa Publications",
        contactName: "Amit Kumar",
        email: "amit@rupapublications.co.in",
        category: "books",
        description: "Leading Indian publisher for literature and fiction.",
        status: "approved",
      },
    ])
    .returning();

  const [haldiram, forest, rupa] = vendorInserts;

  console.log("Seeding Indian Products...");
  const productInserts = await db
    .insert(productsTable)
    .values([
      {
        name: "Bhujia Sev",
        description: "Spicy and crispy besan noodles, a classic Indian snack.",
        category: "Namkeen",
        boxType: "snacks",
        price: "120.00",
        vendorId: haldiram.id,
        inStock: true,
        stockQty: 500,
      },
      {
        name: "Kaju Katli Box",
        description: "Premium cashew fudge sweet.",
        category: "Sweets",
        boxType: "snacks",
        price: "450.00",
        vendorId: haldiram.id,
        inStock: true,
        stockQty: 200,
      },
      {
        name: "Soundarya Radiance Cream",
        description: "Ayurvedic anti-aging cream with 24K gold.",
        category: "Skincare",
        boxType: "beauty",
        price: "2400.00",
        vendorId: forest.id,
        inStock: true,
        stockQty: 100,
      },
      {
        name: "The White Tiger by Aravind Adiga",
        description: "Booker Prize-winning novel about India's class struggle.",
        category: "Fiction",
        boxType: "books",
        price: "350.00",
        vendorId: rupa.id,
        inStock: true,
        stockQty: 300,
      },
    ])
    .returning();

  console.log("Seeding MongoDB Product Attributes...");
  for (const prod of productInserts) {
    let attributes = {};
    let tags = [];
    if (prod.name === "Bhujia Sev") {
      attributes = { origin: "Bikaner, Rajasthan", spiceLevel: "Medium", allergens: ["Gram Flour"] };
      tags = ["Spicy", "Tea Time", "Traditional"];
    } else if (prod.name === "Kaju Katli Box") {
      attributes = { origin: "India", sweetness: "High", allergens: ["Cashew Nuts"] };
      tags = ["Sweet", "Festive", "Premium"];
    } else if (prod.name === "Soundarya Radiance Cream") {
      attributes = { ingredients: ["Saffron", "24K Gold", "Ghee"], skinType: "All", crueltyFree: true };
      tags = ["Ayurveda", "Luxury", "Skincare"];
    } else {
      attributes = { author: "Aravind Adiga", language: "English", pages: 320, format: "Paperback" };
      tags = ["Booker Prize", "Contemporary", "Dark Comedy"];
    }

    await ProductAttribute.findOneAndUpdate(
      { productId: prod.id },
      { boxType: prod.boxType, attributes, tags },
      { upsert: true }
    );
  }

  console.log("Seeding Plans...");
  const insertedBoxTypes = await db.insert(boxTypesTable).values([
    { name: "snacks", description: "Indian Snacks" },
    { name: "beauty", description: "Ayurvedic Beauty" }
  ]).returning();

  const insertedBillingCycles = await db.insert(billingCyclesTable).values([
    { name: "monthly", intervalMonths: 1 },
    { name: "quarterly", intervalMonths: 3 }
  ]).returning();

  const plans = await db
    .insert(subscriptionPlansTable)
    .values([
      { boxTypeId: insertedBoxTypes[0].id, billingCycleId: insertedBillingCycles[0].id, price: "999.00" },
      { boxTypeId: insertedBoxTypes[1].id, billingCycleId: insertedBillingCycles[0].id, price: "1999.00" },
    ])
    .returning();

  console.log("Checking for demo customer...");
  const customers = await db.select().from(customersTable).where(eq(customersTable.email, "alex@demo.com"));
  if (customers.length > 0) {
    const customer = customers[0];
    console.log("Adding Indian Address to Demo Customer...");
    const addressInserts = await db
      .insert(addressesTable)
      .values([
        {
          customerId: customer.id,
          label: "Home",
          street: "Flat 402, Royal Residency, Koramangala 4th Block",
          city: "Bengaluru",
          state: "Karnataka",
          zip: "560034",
          country: "India",
          isDefault: true,
        },
      ])
      .returning();

    console.log("Adding Subscription...");
    await db.insert(subscriptionsTable).values({
      customerId: customer.id,
      planId: plans[0].id,
      addressId: addressInserts[0].id,
      status: "active",
      startDate: new Date().toISOString().split("T")[0],
    });
  }

  console.log("Seeding complete!");
  await mongoose.disconnect();
  await pool.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
