const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { db } = require("../db");
const { authenticate } = require("../middleware/auth");

const secret = () => process.env.JWT_SECRET || "development_only_change_me";
const tokenFor = user => jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, secret(), { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });

router.post("/register", (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: "Name, email and password are required" });
  if (String(password).length < 8) return res.status(400).json({ error: "Password must be at least 8 characters" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: "Enter a valid email address" });
  try {
    const hash = bcrypt.hashSync(password, 10);
    const result = db.prepare("INSERT INTO users(name,email,password_hash) VALUES(?,?,?)")
      .run(String(name).trim(), String(email).toLowerCase().trim(), hash);
    const user = db.prepare("SELECT id,name,email,role FROM users WHERE id=?").get(result.lastInsertRowid);
    res.status(201).json({ token: tokenFor(user), user });
  } catch (e) {
    if (String(e.message).includes("UNIQUE")) return res.status(409).json({ error: "An account with this email already exists" });
    throw e;
  }
});

router.post("/login", (req, res) => {
  const { email, password } = req.body || {};
  const user = db.prepare("SELECT * FROM users WHERE email=?").get(String(email || "").toLowerCase().trim());
  if (!user || !bcrypt.compareSync(password || "", user.password_hash)) return res.status(401).json({ error: "Incorrect email or password" });
  const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role };
  res.json({ token: tokenFor(safeUser), user: safeUser });
});

router.get("/me", authenticate, (req, res) => {
  const user = db.prepare("SELECT id,name,email,role,created_at FROM users WHERE id=?").get(req.user.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json({ user });
});
module.exports = router;
