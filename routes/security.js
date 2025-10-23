let securityData = {
  status: "Disarmed",
  logs: [],
  intrusion: false,
};

// Fetch security logs/status
router.get("/", (req, res) => {
  res.json(securityData);
});

// Update security system (from ESP32 motion sensors)
function updateSecurity(newData) {
  securityData = { ...securityData, ...newData };
  broadcast("security-update", securityData);
}

client.on("message", (topic, message) => {
  if (topic === "home/security") {
    const data = JSON.parse(message.toString());
    updateSecurity(data);
  }
});
