const router = require("express").Router();
const { db } = require("../db");
const { authenticate } = require("../middleware/auth");
router.use(authenticate);

const makeCode = () => "ECO-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();

router.post("/", (req, res) => {
  const { category, device_name, quantity, condition, address, city, postal_code, pickup_date, notes = "" } = req.body || {};
  const required = [category, device_name, quantity, condition, address, city, postal_code, pickup_date];
  if (required.some(v => v === undefined || v === null || String(v).trim() === "")) return res.status(400).json({ error: "Please complete all required fields" });
  if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1 || Number(quantity) > 500) return res.status(400).json({ error: "Quantity must be between 1 and 500" });
  if (!["Mobile Phones","Computers & Laptops","Batteries","Cables & Chargers","Home Appliances","Other Electronics"].includes(category)) return res.status(400).json({ error: "Choose a valid e-waste category" });
  const code = makeCode();
  const result = db.prepare(`INSERT INTO requests
    (tracking_code,user_id,category,device_name,quantity,condition,address,city,postal_code,pickup_date,notes)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(code, req.user.id, category, device_name, Number(quantity), condition, address, city, postal_code, pickup_date, notes);
  const item = db.prepare("SELECT * FROM requests WHERE id=?").get(result.lastInsertRowid);
  res.status(201).json({ request: item });
});

router.get("/mine", (req, res) => {
  const requests = db.prepare("SELECT * FROM requests WHERE user_id=? ORDER BY created_at DESC").all(req.user.id);
  res.json({ requests });
});

router.get("/track/:code", (req, res) => {
  const item = db.prepare("SELECT tracking_code,category,device_name,quantity,pickup_date,status,admin_note,created_at,updated_at FROM requests WHERE tracking_code=? AND user_id=?")
    .get(req.params.code, req.user.id);
  if (!item) return res.status(404).json({ error: "No request found with that tracking code" });
  res.json({ request: item });
});
module.exports = router;
