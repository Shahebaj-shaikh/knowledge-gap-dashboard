const express = require("express");
const store = require("../store");

const router = express.Router();

// GET /api/kb?businessId=...  — everything a business's workflow has learned so far.
router.get("/", (req, res) => {
  const { businessId } = req.query;
  if (!businessId) return res.status(400).json({ error: "`businessId` query param is required" });
  store.listKbArticles({ businessId })
    .then((articles) => res.json({ articles }))
    .catch((err) => {
      console.error(err);
      res.status(500).json({ error: err.message || "Internal server error" });
    });
});

module.exports = router;
