const router = require("express").Router();
const { db } = require("../db");
const { authenticate, adminOnly } = require("../middleware/auth");
router.use(authenticate, adminOnly);

router.get("/stats", (_req, res) => {
  const total = db.prepare("SELECT COUNT(*) AS n FROM requests").get().n;
  const pending = db.prepare("SELECT COUNT(*) AS n FROM requests WHERE status='Pending'").get().n;
  const collected = db.prepare("SELECT COUNT(*) AS n FROM requests WHERE status IN ('Collected','Recycled')").get().n;
  const recycled = db.prepare("SELECT COUNT(*) AS n FROM requests WHERE status='Recycled'").get().n;
  const devices = db.prepare("SELECT COALESCE(SUM(quantity),0) AS n FROM requests WHERE status IN ('Collected','Recycled')").get().n;
  const byCategory = db.prepare("SELECT category, COUNT(*) AS count FROM requests GROUP BY category ORDER BY count DESC").all();
  const byStatus = db.prepare("SELECT status, COUNT(*) AS count FROM requests GROUP BY status").all();
  res.json({ stats: { total, pending, collected, recycled, devices }, byCategory, byStatus });
});

router.get("/requests", (req, res) => {
  const status = req.query.status;
  const q = String(req.query.q || "").trim();
  let sql = `SELECT r.*, u.name AS customer_name, u.email AS customer_email
    FROM requests r JOIN users u ON u.id=r.user_id WHERE 1=1`;
  const params = [];
  if (status && status !== "All") { sql += " AND r.status=?"; params.push(status); }
  if (q) { sql += " AND (r.tracking_code LIKE ? OR u.name LIKE ? OR r.device_name LIKE ?)"; params.push(`%${q}%`,`%${q}%`,`%${q}%`); }
  sql += " ORDER BY r.created_at DESC";
  res.json({ requests: db.prepare(sql).all(...params) });
});

router.patch("/requests/:id", (req, res) => {
  const { status, admin_note = "" } = req.body || {};
  const allowed = ["Pending","Approved","Pickup Scheduled","Collected","Recycled","Rejected"];
  if (!allowed.includes(status)) return res.status(400).json({ error: "Invalid request status" });
  const result = db.prepare("UPDATE requests SET status=?, admin_note=?, updated_at=CURRENT_TIMESTAMP WHERE id=?")
    .run(status, String(admin_note).slice(0, 500), req.params.id);
  if (!result.changes) return res.status(404).json({ error: "Request not found" });
  res.json({ request: db.prepare("SELECT * FROM requests WHERE id=?").get(req.params.id) });
});
module.exports = router;
