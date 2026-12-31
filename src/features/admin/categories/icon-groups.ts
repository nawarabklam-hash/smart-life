import type { CategoryIconKey } from "@/components/product/category-icons";

/** The icon picker's groups, in the order it shows them. Their names and the icons' are in Categories.icon. */
export const iconGroups = {
  audio: [
    "headphones", "headset", "earphones", "speaker", "computer-speaker", "boombox", "microphone", "studio-microphone", "radio",
    "music", "audio-wave", "megaphone",
  ],
  power: [
    "charger", "fast-charger", "wireless-charger", "power-bank", "battery", "cable", "usb", "hdmi", "extension", "smart-plug",
    "switch", "electricity", "solar", "generator", "ev-charger",
  ],
  mobile: [
    "phone", "tablet", "watch", "fitness", "smart-glasses", "vr", "protection", "sim-card", "nfc", "fingerprint", "stylus",
    "landline",
  ],
  computer: [
    "laptop", "desktop", "computer-set", "monitor", "keyboard", "mouse", "webcam", "computer", "graphics-card", "memory",
    "storage", "server", "circuit", "printer", "ink", "projector", "barcode-scanner", "calculator", "office",
  ],
  network: [
    "router", "wifi", "ethernet", "bluetooth", "antenna", "satellite", "signal", "internet",
  ],
  camera: [
    "camera", "video-camera", "lens", "drone", "security-camera", "doorbell", "alarm", "lock",
  ],
  gaming: [
    "gaming", "joystick", "arcade", "robot", "toys",
  ],
  home: [
    "tv", "tv-box", "home", "smart-home", "fan", "air-conditioner", "heater", "fridge", "washer", "microwave", "blender",
    "cooking", "coffee", "cleaning", "humidifier", "scale", "clock", "thermometer",
  ],
  light: [
    "lighting", "bulb", "ceiling-light", "desk-lamp", "flashlight", "tools", "drill", "toolbox",
  ],
  car: [
    "car", "gps", "dashboard", "motorbike", "scooter", "bike",
  ],
  general: [
    "offers", "new", "gift", "beauty", "hair-dryer", "shaver", "health", "sport", "kids", "backpack", "shopping", "other",
  ],
} as const satisfies Record<string, readonly CategoryIconKey[]>;

export type IconGroup = keyof typeof iconGroups;
