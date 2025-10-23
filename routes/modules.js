const express = require("express");
const router = express.Router();
const { broadcast } = require("../services/socket");
const { sendDoorCommand, sendCurtainCommand, sendLightCommand, sendGamingCommand } = require("../services/mqttClient");
const { verifyJWT } = require("../middlewares/auth"); // JWT verification middleware

// ===== In-memory states (replace with DB for production) =====
let doorState = { locked: true, bellRang: false };
let curtainState = { open: false, schedule: null };
let lightState = { on: false, brightness: 50, consumption: { daily: [], monthly: [], yearly: [] } };
let energyState = { consumption: { daily: [], weekly: [], monthly: [], yearly: [] }, battery: 100, shutdown: false };
let securityState = { motionLogs: [], intrusionDetected: false };
let gamingState = { emulators: [], running: null };

// ==================== DOOR ====================
router.post("/door", verifyJWT, (req, res) => {
  const { action } = req.body;
  if (!["lock", "unlock"].includes(action)) return res.status(400).json({ error: "Invalid action" });

  doorState.locked = action === "lock";
  sendDoorCommand(action); // MQTT command to Arduino master
  broadcast("door-update", doorState);

  res.json({ success: true, state: doorState });
});

router.get("/door", verifyJWT, (req, res) => {
  res.json(doorState);
});

// ==================== CURTAIN ====================
router.post("/curtain", verifyJWT, (req, res) => {
  const { action } = req.body;
  if (!["open", "close"].includes(action)) return res.status(400).json({ error: "Invalid action" });

  curtainState.open = action === "open";
  sendCurtainCommand(action);
  broadcast("curtain-update", curtainState);

  res.json({ success: true, state: curtainState });
});

router.post("/curtain/schedule", verifyJWT, (req, res) => {
  curtainState.schedule = req.body;
  broadcast("curtain-update", curtainState);
  res.json({ success: true, schedule: curtainState.schedule });
});

router.get("/curtain", verifyJWT, (req, res) => {
  res.json(curtainState);
});

// ==================== LIGHT ====================
router.post("/light", verifyJWT, (req, res) => {
  const { action } = req.body;
  if (!["on", "off"].includes(action)) return res.status(400).json({ error: "Invalid action" });

  lightState.on = action === "on";
  sendLightCommand(lightState);
  broadcast("light-update", lightState);

  res.json({ success: true, state: lightState });
});

router.post("/light/brightness", verifyJWT, (req, res) => {
  const { brightness } = req.body;
  if (typeof brightness !== "number" || brightness < 0 || brightness > 100)
    return res.status(400).json({ error: "Invalid brightness value" });

  lightState.brightness = brightness;
  sendLightCommand(lightState);
  broadcast("light-update", lightState);

  res.json({ success: true, brightness });
});

router.get("/light", verifyJWT, (req, res) => {
  res.json(lightState);
});

// ==================== ENERGY ====================
router.get("/energy", verifyJWT, (req, res) => {
  res.json(energyState);
});

router.post("/energy/shutdown", verifyJWT, (req, res) => {
  const { shutdown } = req.body;
  if (typeof shutdown !== "boolean") return res.status(400).json({ error: "Invalid value" });

  energyState.shutdown = shutdown;
  broadcast("energy-update", energyState);
  res.json({ success: true, state: energyState });
});

// ==================== SECURITY ====================
router.get("/security", verifyJWT, (req, res) => {
  res.json(securityState);
});

router.post("/security/log", verifyJWT, (req, res) => {
  const { type, message } = req.body;
  if (!type || !message) return res.status(400).json({ error: "Missing type or message" });

  const log = { type, message, timestamp: new Date() };
  securityState.motionLogs.push(log);
  if (type === "intrusion") securityState.intrusionDetected = true;

  broadcast("security-update", securityState);
  res.json({ success: true, log });
});

// ==================== GAMING ====================
router.get("/gaming", verifyJWT, (req, res) => {
  res.json(gamingState);
});

router.post("/gaming/run", verifyJWT, (req, res) => {
  const { emulator, game } = req.body;
  if (!emulator || !game) return res.status(400).json({ error: "Missing emulator or game" });

  gamingState.running = { emulator, game };
  sendGamingCommand({ emulator, game }); // MQTT to backend PC
  broadcast("gaming-update", gamingState);

  res.json({ success: true, running: gamingState.running });
});

module.exports = router;
