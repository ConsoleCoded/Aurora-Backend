const express = require("express");
const router = express.Router();
const { sendDoorCommand, sendCurtainCommand, sendLightCommand } = require("../services/mqttClient");
const { broadcast } = require("../services/socket");
const { verifyJWT } = require("../middlewares/auth"); // Optional: secure API with JWT


// ===== In-memory states (can later migrate to DB) =====
let doorState = { locked: true, bellRang: false };
let curtainState = { open: false, schedule: null };
let lightState = { on: false, brightness: 50, consumption: { daily: [], monthly: [], yearly: [] } };

// ===== DOOR =====
router.post("/door", verifyJWT, (req, res) => {
  const { action } = req.body;
  if (!["lock", "unlock"].includes(action))
    return res.status(400).json({ error: "Invalid action" });

  doorState.locked = action === "lock";
  sendDoorCommand(action);         // MQTT command to Arduino master
  broadcast("door-update", doorState); // Notify all connected clients

  res.json({ success: true, state: doorState });
});

router.get("/door", verifyJWT, (req, res) => {
  res.json(doorState);
});

// ===== CURTAIN =====
router.post("/curtain", verifyJWT, (req, res) => {
  const { action } = req.body;
  if (!["open", "close"].includes(action))
    return res.status(400).json({ error: "Invalid action" });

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

// ===== LIGHT =====
router.post("/light", verifyJWT, (req, res) => {
  const { action } = req.body;
  if (!["on", "off"].includes(action))
    return res.status(400).json({ error: "Invalid action" });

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

// ===== Example: Add Multi-slave support =====
router.post("/device/slave", verifyJWT, (req, res) => {
  const { slaveId, command } = req.body;
  if (!slaveId || !command) return res.status(400).json({ error: "Missing slaveId or command" });

  // Send command to a specific slave via MQTT
  sendDoorCommand({ slaveId, command }); // Replace with appropriate function
  res.json({ success: true, message: `Command sent to slave ${slaveId}` });
});

module.exports = router;
