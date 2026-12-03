require("dotenv").config();
const { initDb } = require("../src/db");
initDb();
console.log("Database initialized successfully.");
process.exit(0);
