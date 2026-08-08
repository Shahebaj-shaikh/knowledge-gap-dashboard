const express = require("express");
const store = require("../store");

const router = express.Router();

/**
 * GET /api/businesses
 * -------------------------------------------------------------
 * Lists the businesses (tenants) the dashboard has data for.
 *
 * In a real Cati integration, this would NOT be a standalone
 * collection — it should be replaced with whatever already
 * identifies "which business is this admin logged into" in the
 * main platform's auth/account system. This endpoint exists so
 * the demo dashboard has a business switcher to select from.
 */
router.get("/", (req, res) => {
  store.listBusinesses()
    .then((businesses) => res.json({ businesses }))
    .catch((err) => {
      console.error(err);
      res.status(500).json({ error: err.message || "Internal server error" });
    });
});

module.exports = router;
