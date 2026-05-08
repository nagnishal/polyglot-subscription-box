import * as dotenv from "dotenv";
import { resolve } from "path";
import { mongoose } from "./lib/mongo";
import { CustomerPreference, ProductAttribute } from "./lib/mongo-models";

dotenv.config({ path: resolve(process.cwd(), ".env") });

async function seedMongo() {
  try {
    console.log("Connecting to MongoDB...");
    // The connection is handled implicitly when we use the models if mongoose is imported from ./lib/mongo,
    // assuming it calls mongoose.connect. Let's make sure it's connected.
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGODB_URI as string);
    }
    
    console.log("Clearing existing MongoDB data...");
    await CustomerPreference.deleteMany({});
    await ProductAttribute.deleteMany({});

    console.log("Seeding CustomerPreference...");
    const customerPreferences = [];
    for (let i = 1; i <= 30; i++) {
      const boxTypes = ["beauty", "snacks", "books", "fitness", "home"];
      const customerBoxType = boxTypes[i % boxTypes.length];
      
      let answers = {};
      if (customerBoxType === "beauty") {
        answers = { skin_type: "oily", concerns: ["acne"], preferred_brands: ["Biotique"] };
      } else if (customerBoxType === "snacks") {
        answers = { spice_level: "medium", dietary: "vegetarian" };
      } else if (customerBoxType === "books") {
        answers = { genres: ["mystery", "thriller"], language: "english" };
      } else if (customerBoxType === "fitness") {
        answers = { fitness_goal: "weight_loss", activity_level: "beginner" };
      } else if (customerBoxType === "home") {
        answers = { home_style: "modern", room_focus: "living_room" };
      }

      customerPreferences.push({
        customerId: i,
        preferences: [
          {
            boxType: customerBoxType,
            answers: answers,
          }
        ],
        lastQuizAt: new Date(),
        subscriptionPreferences: {
          preferredDeliveryDay: (i % 28) + 1,
          giftWrapping: i % 5 === 0,
          surpriseMode: i % 4 === 0,
          notificationsEnabled: true,
        }
      });
    }
    await CustomerPreference.insertMany(customerPreferences);
    console.log(`Inserted ${customerPreferences.length} CustomerPreferences.`);

    console.log("Seeding ProductAttribute...");
    const productAttributes = [];
    for (let i = 1; i <= 35; i++) {
      const boxTypes = ["beauty", "snacks", "books", "fitness", "home"];
      const boxType = boxTypes[i % boxTypes.length];
      
      let attributes = {};
      let tags = [];
      if (boxType === "beauty") {
        attributes = { skinType: "all", SPF: 30, crueltyFree: true };
        tags = ["skincare", "vegan", "glow"];
      } else if (boxType === "snacks") {
        attributes = { calories: 150, allergens: ["nuts"], isOrganic: true };
        tags = ["healthy", "crunchy", "evening-snack"];
      } else if (boxType === "books") {
        attributes = { author: "Indian Author", pages: 300, format: "Paperback" };
        tags = ["bestseller", "mystery", "fiction"];
      } else if (boxType === "fitness") {
        attributes = { material: "cotton", isWashable: true };
        tags = ["workout", "sweat-proof", "durable"];
      } else if (boxType === "home") {
        attributes = { color: "white", material: "ceramic" };
        tags = ["decor", "minimalist", "living-room"];
      }

      productAttributes.push({
        productId: i,
        boxType: boxType,
        attributes: attributes,
        tags: tags,
        compatiblePreferences: {},
        collaborativeScore: Math.random() * 5,
      });
    }
    await ProductAttribute.insertMany(productAttributes);
    console.log(`Inserted ${productAttributes.length} ProductAttributes.`);

    console.log("MongoDB seeding completed successfully.");
  } catch (error) {
    console.error("Error seeding MongoDB:", error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

seedMongo();
