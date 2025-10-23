const mqtt = require("mqtt");
const socket = require("./socket");

// Replace with your MQTT broker URL
const MQTT_BROKER = "mqtt://broker.hivemq.com"; 
const client = mqtt.connect(MQTT_BROKER);

client.on("connect", () => {
  console.log("MQTT Connected");

  // Subscribe to door, curtain, and light status topics
  client.subscribe(["home/door-status", "home/curtain-status", "home/light-status"], (err) => {
    if (err) console.error("MQTT Subscribe error:", err);
  });
});

// Receive updates from ESP32/Arduino
client.on("message", (topic, message) => {
  try {
    const data = JSON.parse(message.toString());

    switch (topic) {
      case "home/door-status":
        socket.broadcast("door-update", data);
        break;
      case "home/curtain-status":
        socket.broadcast("curtain-update", data);
        break;
      case "home/light-status":
        socket.broadcast("light-update", data);
        break;
      default:
        console.warn("Unhandled MQTT topic:", topic);
    }
  } catch (err) {
    console.error("MQTT Message parse error:", err);
  }
});

// Function to send command to ESP32 / Arduino
function sendDoorCommand(action) {
  const payload = JSON.stringify({ action });
  client.publish("home/door", payload);
}

function sendCurtainCommand(action) {
  const payload = JSON.stringify({ action });
  client.publish("home/curtains", payload);
}

function sendLightCommand(state) {
  const payload = JSON.stringify({ on: state.on, brightness: state.brightness });
  client.publish("home/lights", payload);
}

module.exports = {
  sendDoorCommand,
  sendCurtainCommand,
  sendLightCommand,
};
