import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { eq } from "drizzle-orm";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// Postgres Schema
import {
  vendorsTable,
  productsTable,
  customersTable,
  addressesTable,
  boxTypesTable,
  billingCyclesTable,
  subscriptionPlansTable,
  subscriptionsTable,
  deliverySchedulesTable,
  usersTable,
  boxesTable,
  boxProductsTable,
} from "./schema";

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

const reviewSchema = new Schema(
  {
    customerId: { type: Number, required: true, index: true },
    productId: { type: Number, required: true, index: true },
    boxId: { type: Number, required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    body: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);
const Review = models["Review"] ?? model("Review", reviewSchema);

const firstNames = ["Aarav", "Vihaan", "Aditya", "Sai", "Arjun", "Karan", "Rahul", "Amit", "Vikram", "Suresh", "Ramesh", "Deepak", "Anil", "Sunil", "Raj", "Sanjay", "Ravi", "Vijay", "Ajay", "Mohan", "Isha", "Riya", "Diya", "Sneha", "Kavya", "Priya", "Neha", "Pooja", "Anjali", "Shruti"];
const lastNames = ["Sharma", "Verma", "Patel", "Reddy", "Singh", "Kumar", "Gupta", "Das", "Joshi", "Iyer", "Nair", "Pillai", "Chauhan", "Rajput", "Yadav", "Pandey", "Mishra", "Chatterjee", "Bose", "Sengupta", "Banerjee", "Kapoor", "Mehra", "Chopra", "Ahuja", "Bhatia", "Garg", "Agarwal", "Jain", "Shah"];
const cities = ["Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Ahmedabad", "Chennai", "Kolkata", "Surat", "Pune", "Jaipur", "Lucknow", "Kanpur", "Nagpur", "Indore", "Thane", "Bhopal", "Visakhapatnam", "Pimpri-Chinchwad", "Patna", "Vadodara", "Ghaziabad", "Ludhiana", "Agra", "Nashik", "Faridabad", "Meerut", "Rajkot", "Kalyan-Dombivli", "Vasai-Virar", "Varanasi"];
const states = ["Maharashtra", "Delhi", "Karnataka", "Telangana", "Gujarat", "Tamil Nadu", "West Bengal", "Gujarat", "Maharashtra", "Rajasthan", "Uttar Pradesh", "Uttar Pradesh", "Maharashtra", "Madhya Pradesh", "Maharashtra", "Madhya Pradesh", "Andhra Pradesh", "Maharashtra", "Bihar", "Gujarat", "Uttar Pradesh", "Punjab", "Uttar Pradesh", "Maharashtra", "Haryana", "Uttar Pradesh", "Gujarat", "Maharashtra", "Maharashtra", "Uttar Pradesh"];

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomItem<T>(arr: T[]): T {
  return arr[randomInt(0, arr.length - 1)];
}

async function seed() {
  console.log("Connecting to Postgres...");
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool);

  console.log("Connecting to MongoDB...");
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI not set");
  await mongoose.connect(process.env.MONGODB_URI);

  const passwordHash = await bcrypt.hash("demo123", 12);

  console.log("1. Seeding Customers & Users (~30)...");
  const customersToInsert = [];
  const runId = Date.now();
  for (let i = 0; i < 30; i++) {
    customersToInsert.push({
      email: `customer${runId}_${i}@example.in`,
      firstName: firstNames[i % firstNames.length],
      lastName: lastNames[(i * 3) % lastNames.length],
    });
  }
  const insertedCustomers = await db.insert(customersTable).values(customersToInsert).returning();

  const usersToInsert = insertedCustomers.map(c => ({
    email: c.email,
    passwordHash,
    role: "customer" as const,
    firstName: c.firstName,
    lastName: c.lastName,
    customerId: c.id,
  }));
  await db.insert(usersTable).values(usersToInsert);

  console.log("2. Seeding Addresses (~30)...");
  const addressesToInsert = insertedCustomers.map((c, i) => ({
    customerId: c.id,
    label: "Home",
    street: `Plot ${randomInt(10, 999)}, ${randomItem(["MG Road", "Link Road", "Station Road", "Ring Road"])}`,
    city: cities[i % cities.length],
    state: states[i % states.length],
    zip: `${randomInt(110000, 800000)}`,
    country: "India",
    isDefault: true,
  }));
  const insertedAddresses = await db.insert(addressesTable).values(addressesToInsert).returning();

  console.log("3. Seeding Vendors & Users (~30)...");
  const vendorsToInsert = [];
  for (let i = 0; i < 30; i++) {
    const category = randomItem(["beauty", "snacks", "books", "fitness", "home"]);
    vendorsToInsert.push({
      companyName: `${lastNames[i % lastNames.length]} Enterprises`,
      contactName: `${firstNames[i % firstNames.length]} ${lastNames[i % lastNames.length]}`,
      email: `vendor${runId}_${i}@${lastNames[i % lastNames.length].toLowerCase()}enterprises.in`,
      category,
      description: `Premium Indian ${category} provider`,
      status: "approved",
    });
  }
  const insertedVendors = await db.insert(vendorsTable).values(vendorsToInsert).returning();

  const vendorUsersToInsert = insertedVendors.map(v => ({
    email: v.email,
    passwordHash,
    role: "vendor" as const,
    firstName: v.contactName.split(" ")[0],
    lastName: v.contactName.split(" ")[1],
    vendorId: v.id,
  }));
  await db.insert(usersTable).values(vendorUsersToInsert);

  console.log("4. Seeding Products (~35) and MongoDB Attributes...");
  const productsList = [
    // Snacks
    { name: "Khakhra Pack", category: "Snacks", boxType: "snacks", price: "250.00" },
    { name: "Aloo Bhujia", category: "Namkeen", boxType: "snacks", price: "180.00" },
    { name: "Mysore Pak", category: "Sweets", boxType: "snacks", price: "550.00" },
    { name: "Soan Papdi", category: "Sweets", boxType: "snacks", price: "300.00" },
    { name: "Chakli", category: "Snacks", boxType: "snacks", price: "220.00" },
    { name: "Banana Chips", category: "Snacks", boxType: "snacks", price: "150.00" },
    { name: "Mathri", category: "Snacks", boxType: "snacks", price: "200.00" },
    // Beauty
    { name: "Kumkumadi Tailam", category: "Skincare", boxType: "beauty", price: "1800.00" },
    { name: "Neem Face Wash", category: "Cleansers", boxType: "beauty", price: "350.00" },
    { name: "Sandalwood Soap", category: "Bath", boxType: "beauty", price: "200.00" },
    { name: "Bhringraj Hair Oil", category: "Haircare", boxType: "beauty", price: "450.00" },
    { name: "Rose Water Toner", category: "Skincare", boxType: "beauty", price: "250.00" },
    { name: "Multani Mitti Pack", category: "Skincare", boxType: "beauty", price: "180.00" },
    { name: "Kajal (Herbal)", category: "Makeup", boxType: "beauty", price: "300.00" },
    // Books
    { name: "Midnight's Children", category: "Fiction", boxType: "books", price: "450.00" },
    { name: "The God of Small Things", category: "Fiction", boxType: "books", price: "399.00" },
    { name: "A Suitable Boy", category: "Fiction", boxType: "books", price: "899.00" },
    { name: "The White Tiger", category: "Fiction", boxType: "books", price: "350.00" },
    { name: "Train to Pakistan", category: "Historical", boxType: "books", price: "299.00" },
    { name: "Ignited Minds", category: "Non-Fiction", boxType: "books", price: "250.00" },
    { name: "Mahabharata Retold", category: "Mythology", boxType: "books", price: "550.00" },
    // Fitness
    { name: "Yoga Mat (Cotton)", category: "Gear", boxType: "fitness", price: "800.00" },
    { name: "Ayurvedic Protein Powder", category: "Nutrition", boxType: "fitness", price: "1200.00" },
    { name: "Copper Water Bottle", category: "Accessories", boxType: "fitness", price: "950.00" },
    { name: "Resistance Bands Set", category: "Gear", boxType: "fitness", price: "600.00" },
    { name: "Ashwagandha Supplements", category: "Nutrition", boxType: "fitness", price: "450.00" },
    { name: "Shilajit Resin", category: "Nutrition", boxType: "fitness", price: "1500.00" },
    { name: "Skipping Rope", category: "Gear", boxType: "fitness", price: "250.00" },
    // Home
    { name: "Handwoven Dhurrie", category: "Decor", boxType: "home", price: "2500.00" },
    { name: "Brass Diyas (Set of 4)", category: "Decor", boxType: "home", price: "850.00" },
    { name: "Bedsheet (Jaipuri Print)", category: "Bedding", boxType: "home", price: "1200.00" },
    { name: "Incense Sticks (Sandalwood)", category: "Fragrance", boxType: "home", price: "150.00" },
    { name: "Terracotta Planter", category: "Garden", boxType: "home", price: "400.00" },
    { name: "Masala Dabba (Spice Box)", category: "Kitchen", boxType: "home", price: "950.00" },
    { name: "Macrame Wall Hanging", category: "Decor", boxType: "home", price: "750.00" },
  ];

  const productsToInsert = productsList.map(p => ({
    name: p.name,
    description: `Authentic Indian ${p.name}`,
    category: p.category,
    boxType: p.boxType,
    price: p.price,
    vendorId: randomItem(insertedVendors).id,
    inStock: true,
    stockQty: randomInt(50, 500),
  }));
  const insertedProducts = await db.insert(productsTable).values(productsToInsert).returning();

  for (const prod of insertedProducts) {
    const attributes = { origin: "India", quality: "Premium", authenticity: "Verified" };
    const tags = ["Indian", prod.category, "Bestseller"];
    await ProductAttribute.findOneAndUpdate(
      { productId: prod.id },
      { boxType: prod.boxType, attributes, tags },
      { upsert: true }
    );
  }

  console.log("5. Seeding Plans...");
  const insertedBoxTypes = await db.insert(boxTypesTable).values([
    { name: "snacks", description: "Indian Snacks" },
    { name: "beauty", description: "Ayurvedic Beauty" },
    { name: "books", description: "Indian Literature" },
    { name: "fitness", description: "Fitness Gear & Supplements" },
    { name: "home", description: "Home & Decor" },
  ]).returning();

  const insertedBillingCycles = await db.insert(billingCyclesTable).values([
    { name: "monthly", intervalMonths: 1 },
    { name: "quarterly", intervalMonths: 3 }
  ]).returning();

  const plansToInsert = [
    { boxTypeId: insertedBoxTypes.find(b => b.name === "snacks")!.id, billingCycleId: insertedBillingCycles.find(b => b.name === "monthly")!.id, price: "1499.00" },
    { boxTypeId: insertedBoxTypes.find(b => b.name === "snacks")!.id, billingCycleId: insertedBillingCycles.find(b => b.name === "quarterly")!.id, price: "799.00" },
    { boxTypeId: insertedBoxTypes.find(b => b.name === "beauty")!.id, billingCycleId: insertedBillingCycles.find(b => b.name === "monthly")!.id, price: "2499.00" },
    { boxTypeId: insertedBoxTypes.find(b => b.name === "books")!.id, billingCycleId: insertedBillingCycles.find(b => b.name === "quarterly")!.id, price: "1999.00" },
    { boxTypeId: insertedBoxTypes.find(b => b.name === "fitness")!.id, billingCycleId: insertedBillingCycles.find(b => b.name === "monthly")!.id, price: "1899.00" },
    { boxTypeId: insertedBoxTypes.find(b => b.name === "home")!.id, billingCycleId: insertedBillingCycles.find(b => b.name === "monthly")!.id, price: "2999.00" },
  ];
  const insertedPlans = await db.insert(subscriptionPlansTable).values(plansToInsert).returning();

  console.log("6. Seeding Subscriptions (~30)...");
  const subscriptionsToInsert = insertedCustomers.map((c, i) => ({
    customerId: c.id,
    planId: randomItem(insertedPlans).id,
    addressId: insertedAddresses[i].id,
    status: randomItem(["active", "active", "active", "paused", "cancelled"]) as any,
    startDate: new Date(Date.now() - randomInt(10, 100) * 86400000).toISOString().split("T")[0],
  }));
  const insertedSubscriptions = await db.insert(subscriptionsTable).values(subscriptionsToInsert).returning();

  // Create delivery schedules
  const schedulesToInsert = insertedSubscriptions.map(s => ({
    subscriptionId: s.id,
    scheduledDate: new Date(Date.now() + randomInt(1, 20) * 86400000).toISOString().split("T")[0],
    status: "scheduled",
  }));
  await db.insert(deliverySchedulesTable).values(schedulesToInsert);

  console.log("7. Seeding Boxes and Box Products (~30)...");
  const boxesToInsert = insertedSubscriptions.map(s => {
    const plan = insertedPlans.find(p => p.id === s.planId);
    const boxTypeObj = insertedBoxTypes.find(bt => bt.id === plan?.boxTypeId);
    return {
      subscriptionId: s.id,
      customerId: s.customerId,
      boxType: boxTypeObj?.name || "snacks",
      shipDate: new Date(Date.now() - randomInt(1, 15) * 86400000).toISOString().split("T")[0],
      status: randomItem(["delivered", "shipped", "upcoming", "rated"]) as any,
      trackingNumber: `AWB${randomInt(10000000, 99999999)}IN`,
    };
  });
  const insertedBoxes = await db.insert(boxesTable).values(boxesToInsert).returning();

  const boxProductsToInsert = [];
  for (const box of insertedBoxes) {
    const sub = insertedSubscriptions.find(s => s.id === box.subscriptionId);
    const plan = insertedPlans.find(p => p.id === sub?.planId);
    if (!plan) continue;
    const boxTypeObj = insertedBoxTypes.find(bt => bt.id === plan.boxTypeId);
    const availableProds = insertedProducts.filter(p => p.boxType === boxTypeObj?.name);
    if (availableProds.length < 3) continue;
    // Add 3 random products
    const selected = availableProds.sort(() => 0.5 - Math.random()).slice(0, 3);
    for (const p of selected) {
      boxProductsToInsert.push({
        boxId: box.id,
        productId: p.id,
        quantity: 1,
      });
    }
  }
  await db.insert(boxProductsTable).values(boxProductsToInsert);

  console.log("8. Seeding Reviews (~35) into MongoDB...");
  for (let i = 0; i < 35; i++) {
    const box = randomItem(insertedBoxes);
    await Review.create({
      customerId: box.customerId,
      productId: randomItem(insertedProducts).id,
      boxId: box.id,
      rating: randomInt(3, 5),
      body: randomItem(["Excellent product!", "Loved the quality.", "Very authentic taste.", "Fast delivery and great packaging.", "Will definitely buy again.", "Good value for money."]),
      metadata: {
        verifiedPurchase: true,
        recommendToFriend: Math.random() > 0.3,
        tags: ["High Quality", "Value"],
      }
    });
  }

  console.log("Database successfully seeded with ~30 records per table (Indian Context)!");
  await mongoose.disconnect();
  await pool.end();
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
