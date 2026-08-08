/**
 * db.js
 * -------------------------------------------------------------
 * Connects to MongoDB using Mongoose. Call connectDB() once when
 * the server starts (see server.js). Every model file assumes
 * this connection is already open.
 *
 * Retries with backoff instead of crashing immediately — useful
 * because `mongodb+srv://` URIs depend on DNS SRV lookups, which
 * some networks (hotel wifi, certain ISPs/VPNs) intermittently
 * fail on. A transient DNS hiccup shouldn't take the whole API down.
 * -------------------------------------------------------------
 */
const mongoose = require("mongoose");

async function connectDB(retries = 5, delayMs = 3000) {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Copy backend/.env.example to backend/.env and set your connection string."
    );
  }

  mongoose.connection.on("connected", () => {
    console.log(`MongoDB connected: ${mongoose.connection.name}`);
  });
  mongoose.connection.on("error", (err) => {
    console.error("MongoDB connection error:", err.message);
  });
  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected");
  });

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
      return mongoose.connection;
    } catch (err) {
      const isLast = attempt === retries;
      console.error(`MongoDB connection attempt ${attempt}/${retries} failed: ${err.message}`);
      if (err.message.includes("querySrv") || err.message.includes("ECONNREFUSED")) {
        console.error(
          "This looks like a DNS SRV lookup failure, common on some networks/VPNs. " +
          "Try a different network, switch DNS to 8.8.8.8, or use Atlas's non-SRV " +
          "'standard connection string' instead of mongodb+srv://."
        );
      }
      if (isLast) throw err;
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

module.exports = { connectDB, mongoose };
