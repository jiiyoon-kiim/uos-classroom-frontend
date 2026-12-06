#include <Arduino.h>
const int buildingPins[] = {25,26,27,13,14};
const char* buildings[] = {"it","future","law","jeonnong","changgong"};
const int colorPins[] = {18,19,21};
const char* colors[] = {"RED","YELLOW","GREEN"};

void clearDisplay() {
  for (int pin : colorPins) digitalWrite(pin, LOW);
  for (int pin : buildingPins) pinMode(pin, INPUT);
}

void show(const String& command) {
  clearDisplay();
  for (int b = 0; b < 5; b++) {
    for (int c = 0; c < 3; c++) {
      if (command == String(buildings[b]) + " " + colors[c]) {
        pinMode(buildingPins[b], OUTPUT);
        digitalWrite(buildingPins[b], LOW);
        digitalWrite(colorPins[c], HIGH);
        return;
      }
    }
  }
}

void setup() {
  for (int pin : colorPins) pinMode(pin, OUTPUT);
  clearDisplay();
  Serial.begin(115200);
}

void loop() {
  static String line;
  static bool overflow = false;
  while (Serial.available()) {
    char ch = Serial.read();
    if (ch == '\n') {
      if (overflow) clearDisplay();
      else show(line);
      line = "";
      overflow = false;
    } else if (ch != '\r') {
      if (line.length() < 32) line += ch;
      else overflow = true;
    }
  }
}