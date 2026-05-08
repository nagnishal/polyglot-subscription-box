import { mongoose } from "../lib/mongo";

const { Schema, model, models } = mongoose;

// ─── Customer Preferences (dynamic per box type) ───────────────────────────
// Replaces the PostgreSQL preferences table for unstructured quiz answers.
// Each document stores all box-type answers for one customer.

const preferenceAnswersSchema = new Schema(
  {
    boxType: { type: String, required: true }, // "beauty" | "snacks" | "books" | etc.
    answers: { type: Schema.Types.Mixed, required: true, default: {} },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { _id: false },
);

const customerPreferenceSchema = new Schema(
  {
    customerId: { type: Number, required: true, index: true }, // FK to PostgreSQL customers.id
    preferences: { type: [preferenceAnswersSchema], default: [] },
    lastQuizAt: { type: Date },
    subscriptionPreferences: {
      preferredDeliveryDay: { type: Number }, // 1-28
      giftWrapping: { type: Boolean, default: false },
      surpriseMode: { type: Boolean, default: false }, // skip quiz, let algo decide
      notificationsEnabled: { type: Boolean, default: true },
    },
  },
  { timestamps: true },
);

export const CustomerPreference =
  models["CustomerPreference"] ??
  model("CustomerPreference", customerPreferenceSchema);

// ─── Product Attributes (unstructured per product) ─────────────────────────
// Stores rich, unstructured metadata per product — varies by category.
// Core product info lives in PostgreSQL; extended attributes live here.

const productAttributeSchema = new Schema(
  {
    productId: { type: Number, required: true, unique: true, index: true }, // FK to PostgreSQL products.id
    boxType: { type: String, required: true, index: true },
    attributes: { type: Schema.Types.Mixed, required: true, default: {} },
    // Examples per box type:
    //   beauty: { skinType, ingredients, SPF, crueltyFree }
    //   snacks: { calories, allergens, countryOfOrigin, isOrganic }
    //   books: { author, isbn, pages, language, format }
    //   fitness: { material, weightG, targetMuscle, isWashable }
    tags: { type: [String], default: [], index: true },
    compatiblePreferences: { type: Schema.Types.Mixed, default: {} }, // for matching engine
    collaborativeScore: { type: Number, default: 0 }, // updated by recommendation batch job
  },
  { timestamps: true },
);

export const ProductAttribute =
  models["ProductAttribute"] ??
  model("ProductAttribute", productAttributeSchema);

// ─── Reviews (semi-structured) ──────────────────────────────────────────────
// Stores customer reviews with flexible metadata.
// Using MongoDB for reviews allows for dynamic attributes (e.g., pros/cons, fit, flavor, images).

const reviewSchema = new Schema(
  {
    customerId: { type: Number, required: true, index: true },
    productId: { type: Number, required: true, index: true },
    boxId: { type: Number, required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    body: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} }, // Pros, Cons, Fit, Images, etc.
  },
  { timestamps: true },
);

// Virtual for 'id' to maintain compatibility with existing frontend/PostgreSQL patterns
reviewSchema.virtual("id").get(function () {
  return this._id.toHexString();
});
reviewSchema.set("toJSON", { virtuals: true });
reviewSchema.set("toObject", { virtuals: true });

export const Review = models["Review"] ?? model("Review", reviewSchema);
