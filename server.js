const express = require("express");
const http = require("http");
const cors = require("cors");
const helmet = require("helmet");
const bodyParser = require("body-parser");
const rateLimit = require("express-rate-limit");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
require("dotenv").config();

// Routes
const authRoute = require("./routes/auth");
const devicesRoute = require("./routes/devices");
const usersRoute = require("./routes/users");
const modulesRoute = require("./routes/modules");
const arduinoRoute = require("./routes/arduino");

// WebSocket service
const { initSocket, updateDevice } = require("./services/socket");

const app = express();
const server = http.createServer(app);

// ===== Middleware =====
app.use(cors());
app.use(helmet());
app.use(bodyParser.json());

// ===== Global request logger =====
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} from ${req.ip}`);
  next();
});

// ===== Rate limiter =====
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 50,
  message: "Too many requests, try again later."
});
app.use(limiter);

// ===== JWT verification middleware =====
function verifyJWT(req, res, next) {
  const token = req.headers["authorization"]?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "No token provided" });

  jwt.verify(token, process.env.JWT_SECRET || "dev", (err, decoded) => {
    if (err) return res.status(401).json({ error: "Invalid token" });
    req.user = decoded;
    next();
  });
}

// ===== HMAC verification middleware =====
function verifyHMAC(req, res, next) {
  try {
    const { deviceId, payload, hmac } = req.body;

    if (!deviceId || !payload || !hmac)
      return res.status(400).json({ error: "Missing fields" });

    let secrets = {};
    try {
      secrets = JSON.parse(process.env.DEVICE_SECRETS || "{}");
    } catch (err) {
      console.error("⚠️ Invalid DEVICE_SECRETS in .env — must be valid JSON!");
      return res.status(500).json({ error: "Invalid DEVICE_SECRETS format in .env file" });
    }

    const secret =
      secrets[deviceId] || process.env.DEFAULT_DEVICE_SECRET || "super_secret_key";

    const computed = crypto
      .createHmac("sha256", secret)
      .update(JSON.stringify(payload))
      .digest("hex");

    if (computed !== hmac) {
      console.warn(`❌ HMAC mismatch for ${deviceId}`);
      return res.status(401).json({ error: "Invalid signature" });
    }

    next();
  } catch (err) {
    console.error("❌ Error in verifyHMAC:", err);
    return res.status(500).json({ error: "Server error verifying HMAC" });
  }
}

// ===== Routes =====
app.use("/auth", authRoute);
app.use("/devices", devicesRoute);
app.use("/users", verifyJWT, usersRoute);
app.use("/modules", verifyJWT, modulesRoute);
app.use("/arduino", arduinoRoute);

// ===== WebSocket initialization =====
initSocket(server);

// ===== Device update endpoint =====
app.post("/api/device/update", verifyHMAC, (req, res) => {
  const device = req.body;
  console.log(`[DEVICE UPDATE] ${JSON.stringify(device)}`);
  updateDevice(device);
  res.status(200).json({ message: "Device updated successfully" });
});

// ===== Health check =====
app.get("/", (req, res) => res.json({ message: "Aurora Smart Home API Running" }));

// ===== Start server =====
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));

module.exports = { app, server };
