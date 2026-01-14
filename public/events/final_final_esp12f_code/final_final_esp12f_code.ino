#include <Wire.h>
#include <MPU6050.h> // Ensure you have the 'MPU6050' library installed (e.g. by ElectronicCats)
#include <WiFi.h>    // ESP32 uses WiFi.h, not ESP8266WiFi.h

MPU6050 mpu;

// ==== WIFI CONFIG ====
const char* ssid = "JioFiber 2.4Gh";    // Your WiFi Name
const char* password = "atleast8";      // Your WiFi Password

// ==== PC SERVER CONFIG ====
const char* host = "192.168.230.85";    // REPLACE WITH YOUR PC's IPv4 ADDRESS
const uint16_t port = 5050;             // Must match Python port

WiFiClient client;

void setup() {
  Serial.begin(115200);
  
  // ESP32 I2C Pins: SDA=21, SCL=22
  Wire.begin(21, 22); 

  Serial.println("\n[ESP32] Starting System...");

  // 1. Connect to WiFi
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);

  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\n✅ WiFi Connected!");
  Serial.print("IP: ");
  Serial.println(WiFi.localIP());

  // 2. Initialize MPU6050
  Serial.println("Initializing MPU6050...");
  mpu.initialize();
  if (mpu.testConnection()) {
    Serial.println("✅ MPU6050 Connection Successful");
  } else {
    Serial.println("❌ MPU6050 Connection Failed");
    while (1); // Stop if sensor fails
  }

  // 3. Connect to Python Game Server
  Serial.print("Connecting to Game Server at ");
  Serial.print(host);
  Serial.print(":");
  Serial.println(port);

  while (!client.connect(host, port)) {
    Serial.println("⚠️ Connection failed. Retrying in 2 seconds...");
    delay(2000);
  }
  Serial.println("✅ Connected to PC Server!");
}

void loop() {
  // Reconnection Logic
  if (WiFi.status() != WL_CONNECTED) {
    ESP.restart(); // Restart if WiFi drops
  }
  if (!client.connected()) {
    Serial.println("⚠️ Lost Server. Reconnecting...");
    client.stop();
    if (client.connect(host, port)) {
      Serial.println("✅ Reconnected!");
    } else {
      delay(1000);
      return;
    }
  }

  // Read Raw Accelerometer Data
  int16_t ax, ay, az;
  mpu.getAcceleration(&ax, &ay, &az);

  // Convert to 'g' force (approximate)
  float accelX = ax / 16384.0;

  // Determine Direction (Thresholds)
  // Adjusted for responsiveness
  String direction = "CENTER";
  if (accelX > 0.35) {
    direction = "RIGHT";
  } else if (accelX < -0.35) {
    direction = "LEFT";
  }

  // Send Data via TCP
  // We send a newline '\n' so Python knows when the message ends
  client.print(direction);
  client.print("\n"); 

  // Debug on Serial Monitor
  // Serial.println(direction); 

  // Lower delay for smoother game (50ms = 20 updates per second)
  delay(50); 
}