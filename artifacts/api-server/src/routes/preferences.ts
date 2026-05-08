import { Router } from "express";
import { CustomerPreference } from "../lib/mongo-models";
import { UpsertPreferencesBody } from "@workspace/api-zod";
import { isConnected } from "../lib/mongo";
import { logger } from "../lib/logger";

const router = Router();

// ─── Dynamic questionnaire definitions (vary by box type) ─────────────────
const QUESTIONNAIRES: Record<string, { title: string; fields: unknown[] }> = {
  beauty: {
    title: "Beauty Box Preferences",
    fields: [
      { key: "skinType", label: "Skin Type", type: "select", options: ["Oily", "Dry", "Combination", "Normal", "Sensitive"], required: true },
      { key: "skinTone", label: "Skin Tone", type: "select", options: ["Fair", "Light", "Medium", "Tan", "Deep"], required: true },
      { key: "hairType", label: "Hair Type", type: "select", options: ["Straight", "Wavy", "Curly", "Coily"], required: false },
      { key: "preferredBrands", label: "Brand Preferences", type: "multiselect", options: ["Luxury", "Clean Beauty", "Drugstore", "K-Beauty", "Indie"], required: false },
      { key: "allergies", label: "Allergies / Ingredients to Avoid", type: "text", options: [], required: false },
      { key: "makeupIntensity", label: "Makeup Intensity", type: "select", options: ["No makeup", "Minimal", "Everyday glam", "Bold"], required: true },
    ],
  },
  snacks: {
    title: "Snack Box Preferences",
    fields: [
      { key: "dietaryRestrictions", label: "Dietary Restrictions", type: "multiselect", options: ["Vegan", "Vegetarian", "Gluten-Free", "Dairy-Free", "Nut-Free", "Halal", "Kosher"], required: false },
      { key: "flavorProfile", label: "Flavor Profile", type: "multiselect", options: ["Sweet", "Salty", "Spicy", "Savory", "Sour"], required: true },
      { key: "adventurousness", label: "Adventurousness Level", type: "range", options: [], required: true },
      { key: "snackTypes", label: "Preferred Snack Types", type: "multiselect", options: ["Chips & Crisps", "Chocolate & Candy", "Granola & Bars", "Jerky & Protein", "International"], required: true },
    ],
  },
  books: {
    title: "Book Box Preferences",
    fields: [
      { key: "genres", label: "Favorite Genres", type: "multiselect", options: ["Literary Fiction", "Mystery & Thriller", "Romance", "Science Fiction", "Fantasy", "Non-Fiction", "Biography", "Self-Help"], required: true },
      { key: "readingPace", label: "Reading Pace", type: "select", options: ["1 book/month", "2-3 books/month", "4+ books/month"], required: true },
      { key: "hardcoverOnly", label: "Hardcover Only", type: "boolean", options: [], required: false },
      { key: "avoidTopics", label: "Topics to Avoid", type: "text", options: [], required: false },
    ],
  },
  fitness: {
    title: "Fitness Box Preferences",
    fields: [
      { key: "fitnessLevel", label: "Fitness Level", type: "select", options: ["Beginner", "Intermediate", "Advanced", "Athlete"], required: true },
      { key: "activities", label: "Primary Activities", type: "multiselect", options: ["Running", "Weightlifting", "Yoga", "HIIT", "Cycling", "Swimming", "CrossFit"], required: true },
      { key: "gender", label: "Gender (for sizing)", type: "select", options: ["Male", "Female", "Non-binary / Any"], required: true },
      { key: "supplementsOk", label: "Supplements / Nutrition Products OK", type: "boolean", options: [], required: false },
    ],
  },
  home: {
    title: "Home & Living Preferences",
    fields: [
      { key: "style", label: "Home Style", type: "select", options: ["Modern Minimal", "Boho", "Farmhouse", "Industrial", "Coastal", "Eclectic"], required: true },
      { key: "roomFocus", label: "Rooms to Improve", type: "multiselect", options: ["Kitchen", "Living Room", "Bedroom", "Bathroom", "Office", "Outdoor"], required: true },
      { key: "hasPets", label: "Pets at Home", type: "boolean", options: [], required: false },
      { key: "hasKids", label: "Kids at Home", type: "boolean", options: [], required: false },
      { key: "colorPalette", label: "Preferred Color Palette", type: "multiselect", options: ["Neutrals", "Earth Tones", "Bold Colors", "Pastels", "Monochrome"], required: false },
    ],
  },
};

// GET /questionnaire/:boxType — returns the dynamic question fields for a box type
router.get("/questionnaire/:boxType", (req, res) => {
  const boxType = req.params.boxType;
  const q = QUESTIONNAIRES[boxType];
  if (!q) { res.status(404).json({ error: "Box type not found" }); return; }
  res.json({ boxType, ...q });
});

// GET /customers/:customerId/preferences — fetch from MongoDB
router.get("/customers/:customerId/preferences", async (req, res) => {
  const customerId = Number(req.params.customerId);
  const boxType = req.query.boxType as string | undefined;

  const doc = await CustomerPreference.findOne({ customerId }).lean();
  if (!doc) { res.status(404).json({ error: "No preferences found" }); return; }

  if (boxType) {
    const pref = doc.preferences?.find((p: { boxType: string }) => p.boxType === boxType);
    if (!pref) { res.status(404).json({ error: "No preferences for that box type" }); return; }
    res.json({ customerId, ...pref });
  } else {
    res.json(doc);
  }
});

// PUT /customers/:customerId/preferences — upsert answers in MongoDB
router.put("/customers/:customerId/preferences", async (req, res) => {
  const customerId = Number(req.params.customerId);
  const body = UpsertPreferencesBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid body" }); return; }

  const { boxType, answers } = body.data;

  // Upsert the customer preference document, updating just the matching boxType entry
  if (!isConnected) {
    logger.warn({ customerId, boxType }, "MongoDB disconnected, returning mock preference save response");
    res.json({
      customerId,
      preferences: [{ boxType, answers, updatedAt: new Date() }],
      lastQuizAt: new Date(),
      _mock: true,
    });
    return;
  }

  const doc = await CustomerPreference.findOneAndUpdate(
    { customerId, "preferences.boxType": boxType },
    {
      $set: {
        "preferences.$.answers": answers,
        "preferences.$.updatedAt": new Date(),
        lastQuizAt: new Date(),
      },
    },
    { new: true },
  );

  if (!doc) {
    // No existing boxType entry — push a new one
    const updated = await CustomerPreference.findOneAndUpdate(
      { customerId },
      {
        $push: { preferences: { boxType, answers, updatedAt: new Date() } },
        $set: { lastQuizAt: new Date() },
      },
      { new: true, upsert: true },
    );
    res.json(updated);
    return;
  }

  res.json(doc);
});

// GET /customers/:customerId/subscription-preferences — subscription meta preferences
router.get("/customers/:customerId/subscription-preferences", async (req, res) => {
  const customerId = Number(req.params.customerId);
  const doc = await CustomerPreference.findOne({ customerId }).select("subscriptionPreferences").lean();
  res.json(doc?.subscriptionPreferences ?? {});
});

// PUT /customers/:customerId/subscription-preferences
router.put("/customers/:customerId/subscription-preferences", async (req, res) => {
  const customerId = Number(req.params.customerId);
  const updated = await CustomerPreference.findOneAndUpdate(
    { customerId },
    { $set: { subscriptionPreferences: req.body } },
    { new: true, upsert: true },
  );
  res.json(updated?.subscriptionPreferences ?? {});
});

export default router;
