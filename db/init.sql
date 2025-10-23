-- init.sql for SmartHome Backend

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Devices Table
CREATE TABLE IF NOT EXISTS devices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,       -- e.g., door, curtain, light, pc
    last_seen DATETIME,
    meta JSON
);

-- Energy Readings Table
CREATE TABLE IF NOT EXISTS energy_readings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    watts REAL
);

-- Security Logs Table
CREATE TABLE IF NOT EXISTS security_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,       -- motion, intrusion
    data JSON,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- LED / Light Logs Table (optional detailed logging)
CREATE TABLE IF NOT EXISTS light_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id TEXT NOT NULL,
    state TEXT NOT NULL,      -- on/off
    brightness INTEGER,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Gaming / PC Logs Table
CREATE TABLE IF NOT EXISTS pc_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    emulator TEXT,
    game TEXT,
    cmd TEXT,                 -- launch / stop
    status TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Modules Table (for dynamic module management)
CREATE TABLE IF NOT EXISTS modules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,       -- door, curtain, light, energy, security, gaming
    verified BOOLEAN DEFAULT 0,
    meta JSON
);

-- Biometric Token Logs (optional)
CREATE TABLE IF NOT EXISTS biometric_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    token TEXT,
    type TEXT,                -- fingerprint, face, gesture
    valid_until DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
);
