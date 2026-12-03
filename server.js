require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { initDb } = require("./src/db");
const authRoutes = require("./src/routes/auth");
const requestRoutes = require("./src/routes/requests");
const adminRoutes = require("./src/routes/admin");

const app = express();
const PORT = process.env.PORT || 3000;

initDb();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json({ limit: "1mb" }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 250, standardHeaders: "draft-7", legacyHeaders: false }));

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "ewaste-api", timestamp: new Date().toISOString() }));
app.get("/api/public/stats", (_req, res) => {
  const { db } = require("./src/db");
  const requests = db.prepare("SELECT COUNT(*) AS n FROM requests").get().n;
  const devices = db.prepare("SELECT COALESCE(SUM(quantity),0) AS n FROM requests WHERE status IN ('Collected','Recycled')").get().n;
  const recycled = db.prepare("SELECT COUNT(*) AS n FROM requests WHERE status='Recycled'").get().n;
  res.json({ requests, devices, recycled });
});
app.use("/api/auth", authRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/admin", adminRoutes);

app.use(express.static(path.join(__dirname, "public")));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return res.status(404).json({ error: "API route not found" });
  res.sendFile(path.join(__dirname, "public", "index.html"), err => err && next(err));
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`♻️ E-Waste app running at http://localhost:${PORT}`));
}
module.exports = app;
