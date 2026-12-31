import {
  BatteryCharging, Bluetooth, Cable, Camera, CarFront, Cctv, Cpu, Fan, Gamepad2, Gift, HardDrive, Headphones, Headset, House, Keyboard, Lamp, Laptop,
  MemoryStick, Mic, Monitor, Mouse, Package, Plug, PlugZap, Printer, Projector, Router, ShieldCheck, Smartphone, SmartphoneCharging, Speaker, Tablet, Tv,
  Usb, Watch, Wifi, Wrench, type LucideIcon,
} from "lucide-react";

/**
 * The icons a category can have (owner, 2026-12-31): the panel offers exactly these, the API keeps
 * the key, the store draws the icon. Never rename a key: saved categories hold it.
 */
export const categoryIcons = {
  headphones: Headphones,
  headset: Headset,
  speaker: Speaker,
  microphone: Mic,
  bluetooth: Bluetooth,
  charger: Plug,
  "fast-charger": PlugZap,
  "wireless-charger": SmartphoneCharging,
  "power-bank": BatteryCharging,
  cable: Cable,
  usb: Usb,
  car: CarFront,
  phone: Smartphone,
  protection: ShieldCheck,
  tablet: Tablet,
  laptop: Laptop,
  monitor: Monitor,
  tv: Tv,
  projector: Projector,
  watch: Watch,
  camera: Camera,
  "security-camera": Cctv,
  mouse: Mouse,
  keyboard: Keyboard,
  gaming: Gamepad2,
  router: Router,
  wifi: Wifi,
  memory: MemoryStick,
  storage: HardDrive,
  computer: Cpu,
  printer: Printer,
  lighting: Lamp,
  fan: Fan,
  home: House,
  tools: Wrench,
  gift: Gift,
  other: Package,
} as const satisfies Record<string, LucideIcon>;

export type CategoryIconKey = keyof typeof categoryIcons;

/** The icon saved on a category; none, or a key this version does not know, is `null`. */
export function categoryIcon(key: string | null | undefined): LucideIcon | null {
  return key && Object.hasOwn(categoryIcons, key) ? categoryIcons[key as CategoryIconKey] : null;
}
