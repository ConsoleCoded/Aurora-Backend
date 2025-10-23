const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();
const { broadcast } = require("../services/socket");

const ARDUINO_API_KEY = process.env.ARDUINO_API_KEY || "supersecretkey";
const LOG_FILE = path.join(__dirname, "../logs/arduino-commands.log");

// Ensure log directory exists
fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });

// Simple log function
function logCommand(direction, device, command, extra = "") {
  const logLine = `[${new Date().toISOString()}] [${direction}] Device: ${device} | Command: ${command} ${extra}\n`;
  fs.appendFile(LOG_FILE, logLine, (err) => {
    if (err) console.error("❌ Error writing log:", err);
  });
  console.log(logLine.trim());
}

// Middleware to check Arduino API key
function verifyArduino(req, res, next) {
  const key = req.headers["x-api-key"];
  if (key !== ARDUINO_API_KEY) return res.status(401).json({ error: "Unauthorized" });
  next();
}

// Temporary in-memory command store
let pendingCommands = {};

// ---------------------------
// Arduino polls for command
// ---------------------------
router.get("/command", verifyArduino, (req, res) => {
  const { device } = req.query;
  if (!device) return res.status(400).json({ error: "Missing device parameter" });

  console.log(`[POLL] Arduino polling: ${device}`);
  const command = pendingCommands[device];

  if (command) {
    delete pendingCommands[device]; // one-time execution
    logCommand("POLL", device, command.command, "(Delivered to Arduino)");
    res.json(command);
  } else {
    logCommand("POLL", device, "NONE", "(No pending command)");
    res.json({ device, command: null });
  }
});

// ---------------------------
// App or API sends a command
// ---------------------------
router.post("/command", (req, res) => {
  const { device, command } = req.body;
  if (!device || !command) return res.status(400).json({ error: "Invalid request" });

  pendingCommands[device] = { device, command };
  logCommand("SENT", device, command, "(Received from App/API)");
  broadcast("new-command", { device, command });

  res.json({ success: true });
});

// ---------------------------
// Arduino sends status update
// ---------------------------
router.post("/status", verifyArduino, (req, res) => {
  const { device, command } = req.body;
  if (!device || !command) return res.status(400).json({ error: "Invalid request" });

  logCommand("STATUS", device, command, "(Reported by Arduino)");
  broadcast("status-update", { device, command });

  res.json({ success: true });
});

module.exports = router;
