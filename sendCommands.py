# import time
# import serial
# import re

# # ================= CONFIG =================
# LOG_FILE = "backend/logs/arduino-commands.log"

# # Map devices to Arduino ports
# ARDUINO_PORTS = {
#     "LIVING_ROOM_LED": "COM14",
#     "UNO_R4_002": "COM15",
#     "UNO_R4_003": "COM16"
# }

# # Map log commands to Arduino commands
# COMMAND_MAP = {
#     "LIVING_ROOM_LED_ON": "1",
#     "LIVING_ROOM_LED_OFF": "0",
#     "ALL_LIGHTS_ON": "LIGHT_ON",
#     "ALL_LIGHTS_OFF": "LIGHT_OFF"
# }

# BAUD_RATE = 9600
# RETRIES = 3
# RETRY_DELAY = 0.05

# # ================= SERIAL SETUP =================
# arduinos = {}
# for device, port_name in ARDUINO_PORTS.items():
#     try:
#         ser = serial.Serial(port_name, BAUD_RATE, timeout=1)
#         time.sleep(2)
#         arduinos[device] = ser
#         print(f"✅ {device} connected on {port_name}")
#     except Exception as e:
#         print(f"❌ Failed to connect {device}: {e}")

# # ================= FUNCTION TO SEND =================
# def send_to_arduino(device, command):
#     if device not in arduinos:
#         print(f"❌ Device {device} not connected")
#         return False

#     # Map log command to Arduino command
#     arduino_command = COMMAND_MAP.get(command, command)

#     for attempt in range(RETRIES):
#         try:
#             arduinos[device].flushInput()
#             arduinos[device].write((arduino_command + "\n").encode())
#             time.sleep(RETRY_DELAY)
#             print(f"📤 Sent '{arduino_command}' to {device}")
#             return True
#         except Exception as e:
#             print(f"⚠️ Attempt {attempt+1} failed: {e}")
#     return False

# # ================= WATCH LOG FILE =================
# def tail_log(file_path):
#     with open(file_path, "r") as f:
#         f.seek(0, 2)  # go to end

#         while True:
#             line = f.readline()
#             if not line:
#                 time.sleep(0.1)
#                 continue

#             # Parse log lines like: [SENT] Device: LIVING_ROOM_LED | Command: LIVING_ROOM_LED_ON
#             match = re.search(r"\[SENT\] Device: (\S+) \| Command: (\S+)", line)
#             if match:
#                 device, command = match.group(1), match.group(2)
#                 send_to_arduino(device, command)

# # ================= MAIN =================
# if __name__ == "__main__":
#     print("🚀 Watching server log for commands...")
#     tail_log(LOG_FILE)



# import time
# import serial
# import requests

# # ================= CONFIG =================
# ARDUINO_PORT = "COM11"           # Arduino connected to the door
# BAUD_RATE = 9600
# SERVER_URL = "http://localhost:5000/arduino/command?device=DOOR"
# POLL_INTERVAL = 0.5              # seconds between polling
# ARDUINO_AUTH_CHAR = "f"          # character Arduino expects for authentication

# # ================= SERIAL SETUP =================
# try:
#     ser = serial.Serial(ARDUINO_PORT, BAUD_RATE, timeout=1)
#     time.sleep(2)  # Give Arduino time to initialize
#     print(f"✅ DOOR connected on {ARDUINO_PORT}")
# except Exception as e:
#     print(f"❌ Failed to connect DOOR: {e}")
#     exit(1)

# # ================= POLL SERVER =================
# def poll_server():
#     try:
#         response = requests.get(SERVER_URL, timeout=1)
#         if response.status_code == 200:
#             data = response.json()
#             # Expected format from server: { "device": "DOOR", "command": "DOOR_UNLOCK" }
#             command = data.get("command", "")
#             if command == "DOOR_UNLOCK":
#                 send_to_arduino()
#                 acknowledge_command()
#     except Exception as e:
#         print(f"⚠️ Error polling server: {e}")

# # ================= SEND TO ARDUINO =================
# def send_to_arduino():
#     try:
#         ser.flushInput()
#         ser.write((ARDUINO_AUTH_CHAR + "\n").encode())
#         print(f"📤 Sent '{ARDUINO_AUTH_CHAR}' to DOOR for authentication")
#     except Exception as e:
#         print(f"❌ Failed to send to Arduino: {e}")

# # ================= ACKNOWLEDGE COMMAND =================
# def acknowledge_command():
#     """Optional: mark the command as executed to avoid re-sending."""
#     try:
#         # Send POST to /arduino/status or your equivalent endpoint
#         payload = {"device": "DOOR", "command": "UNLOCKED"}
#         requests.post("http://localhost:5000/arduino/status", json=payload, timeout=1)
#         print("✅ Acknowledged DOOR_UNLOCK command to server")
#     except Exception as e:
#         print(f"⚠️ Failed to acknowledge command: {e}")

# # ================= MAIN LOOP =================
# if __name__ == "__main__":
#     print("🚀 Polling server for DOOR_UNLOCK commands...")
#     while True:
#         poll_server()
#         time.sleep(POLL_INTERVAL)




import time
import serial
import serial.tools.list_ports
from flask import Flask, request, jsonify
import threading

# ================= CONFIG =================
ARDUINO_AUTH_CHAR = "f"   # char Arduino expects
BAUD_RATE = 9600
HOST = "0.0.0.0"          # listen on all interfaces
PORT = 5000               # port for Python POST server

# ================= FIND ARDUINO COM PORT =================
def find_arduino_port(name_keyword="CH340"):
    ports = serial.tools.list_ports.comports()
    for port in ports:
        if name_keyword in port.description:
            return port.device
    return None

arduino_port = find_arduino_port()
if not arduino_port:
    print("❌ Could not find Arduino CH340 port")
    exit(1)

# ================= SERIAL SETUP =================
try:
    ser = serial.Serial(arduino_port, BAUD_RATE, timeout=1)
    time.sleep(2)
    print(f"✅ DOOR connected on {arduino_port}")
except Exception as e:
    print(f"❌ Failed to connect Arduino: {e}")
    exit(1)

# ================= FLASK SERVER =================
app = Flask(__name__)

@app.route("/arduino/command", methods=["POST"])
def handle_command():
    try:
        data = request.get_json(force=True)
        device = data.get("device", "")
        command = data.get("command", "")
        print(f"📥 Received POST: Device={device} | Command={command}")

        if device == "DOOR" and command == "DOOR_OPEN":
            ser.flushInput()
            ser.write((ARDUINO_AUTH_CHAR + "\n").encode())
            print(f"📤 Sent '{ARDUINO_AUTH_CHAR}' to DOOR for authentication")

        return jsonify({"status": "ok"}), 200
    except Exception as e:
        print(f"⚠️ Error handling request: {e}")
        return jsonify({"status": "error"}), 500

# ================= RUN FLASK IN THREAD =================
def run_flask():
    app.run(host=HOST, port=PORT)

if __name__ == "__main__":
    print(f"🚀 Python listening for POST /arduino/command on port {PORT}...")
    threading.Thread(target=run_flask).start()





# import serial.tools.list_ports

# ports = serial.tools.list_ports.comports()
# for port in ports:
#     print(port.device, port.description)
