// File: routes/energy.js
const express = require('express');
const router = express.Router();
const { db } = require('../services/db');


router.get('/',(req,res)=>{
const range = req.query.range || 'daily';
// aggregate dummy data
const data = db.prepare('SELECT * FROM energy_readings').all();
res.json({range,data});
});

let energyData = {
  daily: [], weekly: [], monthly: [], yearly: [],
  current: 0,
  battery: { health: 100, level: 100 },
  shutdown: false,
};

router.get("/", (req, res) => {
  const { period } = req.query;
  res.json(energyData[period] || []);
});

router.post("/shutdown", (req, res) => {
  const { shutdown } = req.body;
  energyData.shutdown = shutdown;
  broadcast("energy-update", energyData);
  res.json({ success: true, shutdown });
});

module.exports = router;