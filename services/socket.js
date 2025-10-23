let io;
let users = [];    // Connected users
let devices = [];  // Connected devices (master + slaves)

/**
 * Initialize WebSocket server with Socket.IO
 * @param {http.Server} server - Node HTTP server
 */
function initSocket(server) {
  io = require("socket.io")(server, {
    cors: { origin: "*" }, // Adjust CORS in production
  });

  io.on("connection", (socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);

    // Send current users & devices on new connection
    socket.emit("init", { users, devices });

    // User registration
    socket.on("register-user", (user) => {
      if (!user?.id) return;
      if (!users.find(u => u.id === user.id)) {
        users.push({ ...user, socketId: socket.id });
        broadcast("users-update", { users, devices });
        console.log(`[Socket] User registered: ${user.id}`);
      }
    });

    // Device registration
    socket.on("register-device", (device) => {
      if (!device?.id) return;
      const index = devices.findIndex(d => d.id === device.id);
      if (index >= 0) devices[index] = { ...device, socketId: socket.id };
      else devices.push({ ...device, socketId: socket.id });

      broadcast("devices-update", { users, devices });
      console.log(`[Socket] Device registered: ${device.id}`);
    });

    // Module updates (Door, Curtain, Light, Energy, etc.)
    socket.on("module-update", (data) => {
      if (!data?.module || !data?.state) return;
      broadcast(`${data.module}-update`, data.state);
      console.log(`[Socket] Module update: ${data.module}`, data.state);
    });

    // Disconnect handler
    socket.on("disconnect", () => {
      users = users.filter(u => u.socketId !== socket.id);
      devices = devices.filter(d => d.socketId !== socket.id);

      broadcast("users-update", { users, devices });
      broadcast("devices-update", { users, devices });

      console.log(`[Socket] Client disconnected: ${socket.id}`);
    });
  });
}

/**
 * Broadcast event to all connected clients
 * @param {string} event - Event name
 * @param {any} data - Data to send
 */
function broadcast(event, data) {
  if (io) io.emit(event, data);
}

/**
 * Update or register a device in memory
 * @param {object} device
 */
function updateDevice(device) {
  if (!device?.id) return;
  const index = devices.findIndex(d => d.id === device.id);
  if (index >= 0) devices[index] = device;
  else devices.push(device);

  broadcast("devices-update", { users, devices });
}

/**
 * Get a device by ID
 * @param {string} id
 * @returns {object|undefined}
 */
function getDevice(id) {
  return devices.find(d => d.id === id);
}

module.exports = { initSocket, broadcast, updateDevice, getDevice };
