const express = require("express");
const router = express.Router();
const { broadcast } = require("../services/socket");

// In-memory users list (replace with DB in production)
let users = [
  { id: 1, name: "Shawwn", role: "Admin", status: "online" },
  { id: 2, name: "Ava", role: "User", status: "online" },
  { id: 3, name: "Daniel", role: "User", status: "offline" },
];

// GET all users
router.get("/", (req, res) => {
  res.json(users);
});

// Add a new user
router.post("/", (req, res) => {
  const user = req.body;
  if (!user.id || !user.name) return res.status(400).json({ error: "Invalid user data" });

  users.push(user);
  broadcast("users-update", { users }); // Notify all clients
  res.status(201).json({ message: "User added", user });
});

// Remove a user
router.delete("/:id", (req, res) => {
  const id = parseInt(req.params.id);
  users = users.filter((u) => u.id !== id);
  broadcast("users-update", { users }); // Notify all clients
  res.json({ message: "User removed" });
});

module.exports = router;
