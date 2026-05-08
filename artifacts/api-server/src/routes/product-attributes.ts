import { Router } from "express";
import { ProductAttribute } from "../lib/mongo-models";

const router = Router();

// GET /products/:productId/attributes — rich unstructured attributes from MongoDB
router.get("/products/:productId/attributes", async (req, res) => {
  const productId = Number(req.params.productId);
  const doc = await ProductAttribute.findOne({ productId }).lean();
  if (!doc) { res.status(404).json({ error: "No attributes found for product" }); return; }
  res.json(doc);
});

// PUT /products/:productId/attributes — upsert product attributes
router.put("/products/:productId/attributes", async (req, res) => {
  const productId = Number(req.params.productId);
  const { attributes, tags, boxType, compatiblePreferences } = req.body;

  const updated = await ProductAttribute.findOneAndUpdate(
    { productId },
    {
      $set: {
        ...(boxType && { boxType }),
        ...(attributes && { attributes }),
        ...(tags && { tags }),
        ...(compatiblePreferences && { compatiblePreferences }),
      },
    },
    { new: true, upsert: true },
  );
  res.json(updated);
});

// GET /products/attributes/by-box/:boxType — all attributes for a box type (for recommendation engine)
router.get("/products/attributes/by-box/:boxType", async (req, res) => {
  const docs = await ProductAttribute.find({ boxType: req.params.boxType }).lean();
  res.json(docs);
});

export default router;
