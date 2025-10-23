const Database = require('better-sqlite3');
let db;
function initDB(){
db = new Database('smarthome.db');
db.prepare(`CREATE TABLE IF NOT EXISTS users (
id INTEGER PRIMARY KEY AUTOINCREMENT,
name TEXT,
email TEXT UNIQUE,
password TEXT,
role TEXT DEFAULT 'user',
created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)`).run();


db.prepare(`CREATE TABLE IF NOT EXISTS devices (
id INTEGER PRIMARY KEY AUTOINCREMENT,
name TEXT,
type TEXT,
last_seen DATETIME,
meta JSON
)`).run();


db.prepare(`CREATE TABLE IF NOT EXISTS energy_readings (
id INTEGER PRIMARY KEY AUTOINCREMENT,
device_id TEXT,
timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
watts REAL
)`).run();


db.prepare(`CREATE TABLE IF NOT EXISTS security_logs (
id INTEGER PRIMARY KEY AUTOINCREMENT,
type TEXT,
data JSON,
timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
)`).run();
}
module.exports = { db, initDB };