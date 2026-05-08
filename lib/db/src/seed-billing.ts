import { db } from "./index";
import { billingInformationTable, paymentsTable } from "./schema/payments";

async function main() {
  const customerId = 31;
  
  console.log(`Seeding billing data for customer ID ${customerId}...`);
  
  // 1. Insert billing information
  const [billingInfo] = await db.insert(billingInformationTable).values({
    customerId,
    cardLast4: "4242",
    cardBrand: "visa",
    expMonth: 12,
    expYear: 2026,
    isDefault: true,
  }).returning();
  
  console.log(`Inserted billing info: ${billingInfo.id}`);

  // 2. Insert dummy payments
  const paymentsToInsert = [
    {
      customerId,
      billingInfoId: billingInfo.id,
      amount: "1999.00",
      currency: "INR",
      status: "succeeded",
      billingPeriod: "April 2026",
      createdAt: new Date("2026-04-01T10:00:00Z"),
    },
    {
      customerId,
      billingInfoId: billingInfo.id,
      amount: "1999.00",
      currency: "INR",
      status: "succeeded",
      billingPeriod: "March 2026",
      createdAt: new Date("2026-03-01T10:00:00Z"),
    },
    {
      customerId,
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
