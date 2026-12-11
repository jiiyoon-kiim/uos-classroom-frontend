#include <Arduino.h>

const int buildingPins[] = {25, 26, 27, 13, 14};
const char* const buildings[] = {"it", "future", "law", "jeonnong", "changgong"};
const int colorPins[] = {18, 19, 21};
const char* const colors[] = {"RED", "YELLOW", "GREEN"};
const char colorCodes[] = "RYG";
constexpr int buildingCount = sizeof(buildingPins) / sizeof(buildingPins[0]);
int displayColors[buildingCount] = {-1, -1, -1, -1, -1};
int activeBuilding = -1;
uint32_t lastSlot = 0;

void blankDisplay() {
  for (int pin : colorPins) digitalWrite(pin, LOW);
  if (activeBuilding >= 0) pinMode(buildingPins[activeBuilding], INPUT);
  activeBuilding = -1;
}

void applyCommand(const String& command) {
  blankDisplay();
  for (int& color : displayColors) color = -1;

  if (command.startsWith("ALL ") && command.length() == 4 + buildingCount) {
    for (int i = 0; i < buildingCount; ++i) {
      for (int c = 0; c < 3; ++c) {
        if (command[4 + i] == colorCodes[c]) displayColors[i] = c;
      }
    }
    return;
  }
  for (int i = 0; i < buildingCount; ++i) {
    for (int c = 0; c < 3; ++c) {
      if (command == String(buildings[i]) + " " + colors[c]) displayColors[i] = c;
    }
  }
}

void refreshDisplay() {
  const uint32_t now = micros();
  if (now - lastSlot < 1000) return;
  lastSlot = now;

  for (int offset = 1; offset <= buildingCount; ++offset) {
    const int next = (activeBuilding + offset) % buildingCount;
    const int color = displayColors[next];
    if (color < 0) continue;
    if (next == activeBuilding) return;

    blankDisplay();
    digitalWrite(buildingPins[next], LOW);
    pinMode(buildingPins[next], OUTPUT);
    digitalWrite(colorPins[color], HIGH);
    activeBuilding = next;
    return;
  }
}

void setup() {
  for (int pin : buildingPins) pinMode(pin, INPUT);
  for (int pin : colorPins) pinMode(pin, OUTPUT);
  blankDisplay();
  Serial.begin(115200);
}

void loop() {
  static String line;
  static bool overflow = false;
  while (Serial.available()) {
    const char ch = Serial.read();
    if (ch == '\n') {
      applyCommand(overflow ? "OFF" : line);
      line = "";
      overflow = false;
    } else if (ch != '\r') {
      if (line.length() < 32) line += ch;
      else overflow = true;
    }
  }
  refreshDisplay();
}
