import { db, billingInformationTable, paymentsTable, subscriptionsTable } from "@workspace/db";

async function main() {
  const customerId = 31; // The logged in user "test@example.com"
  
  console.log(`Seeding billing data for customer ID ${customerId}...`);
  
  // 0. Create a dummy subscription so payments have a subscription_id
  const [subscription] = await db.insert(subscriptionsTable).values({
    customerId,
    planId: 1, // Assume plan 1 exists
    addressId: 1, // Assume address 1 exists or is nullable
    status: "active",
    startDate: new Date("2026-02-01T10:00:00Z").toISOString().split("T")[0],
  }).returning();
  
  console.log(`Created subscription: ${subscription.id}`);

  // 1. Insert billing information
  const [billingInfo] = await db.insert(billingInformationTable).values({
    customerId,
    cardLastFour: "4242",
    cardExpiry: "12/26",
    method: "card",
  }).returning();
  
  console.log(`Inserted billing info: ${billingInfo.id}`);

  // 2. Insert dummy payments
  const paymentsToInsert = [
    {
      customerId,
      subscriptionId: subscription.id,
      billingInfoId: billingInfo.id,
      amount: "1999.00",
      currency: "INR",
      status: "succeeded",
      billingPeriod: "April 2026",
      createdAt: new Date("2026-04-01T10:00:00Z"),
    },
    {
      customerId,
      subscriptionId: subscription.id,
      billingInfoId: billingInfo.id,
      amount: "1999.00",
      currency: "INR",
      status: "succeeded",
      billingPeriod: "March 2026",
      createdAt: new Date("2026-03-01T10:00:00Z"),
    },
    {
      customerId,
      subscriptionId: subscription.id,
      billingInfoId: billingInfo.id,
      amount: "2499.00",
      currency: "INR",
      status: "succeeded",
      billingPeriod: "February 2026",
      createdAt: new Date("2026-02-01T10:00:00Z"),
    }
  ];

  for (const p of paymentsToInsert) {
    await db.insert(paymentsTable).values(p as any);
  }
  
  console.log(`Inserted ${paymentsToInsert.length} payments for customer ${customerId}.`);
  process.exit(0);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
