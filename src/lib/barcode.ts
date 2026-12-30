/**
 * Reading box barcodes on the user's own device (TD decision 19, SRS §2.7 and §6.5): the browser's
 * BarcodeDetector when it reads our formats (Android Chrome), else @zxing/browser, loaded only then
 * (iPhone, desktop). No image ever goes to the server. Shared by the store and the admin, browser only.
 */

/** The box formats the SRS lists: EAN-13, EAN-8, UPC-A, UPC-E and Code 128. */
const NATIVE_FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"];

/** What people type or paste, as the server stores it: spaces and dashes go, Arabic digits become 0-9. */
export function normalizeBarcode(raw: string) {
  return raw.replace(/[\s-]/g, "").replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

/** The contract's barcode: 8 to 14 digits. */
export function isBarcode(code: string) {
  return /^\d{8,14}$/.test(code);
}

type Source = HTMLVideoElement | HTMLCanvasElement;

/** Reads one frame or picture; `null` when no valid barcode is in it. */
export type BarcodeReader = (source: Source) => Promise<string | null>;

interface NativeDetector {
  detect(source: Source): Promise<{ rawValue: string }[]>;
}
interface NativeDetectorClass {
  new (options: { formats: string[] }): NativeDetector;
  getSupportedFormats(): Promise<string[]>;
}

/** The first value that is a box barcode. A Code 128 with letters is not one, so it is skipped. */
function firstBarcode(values: string[]) {
  for (const value of values) {
    const code = normalizeBarcode(value);
    if (isBarcode(code)) return code;
  }
  return null;
}

async function createBarcodeReader(): Promise<BarcodeReader> {
  const Native = (globalThis as { BarcodeDetector?: NativeDetectorClass }).BarcodeDetector;
  if (Native) {
    const supported = await Native.getSupportedFormats().catch((): string[] => []);
    const formats = NATIVE_FORMATS.filter((format) => supported.includes(format));
    if (formats.includes("ean_13")) {
      const detector = new Native({ formats });
      return async (source) => {
        try {
          return firstBarcode((await detector.detect(source)).map((found) => found.rawValue));
        } catch {
          return null;
        }
      };
    }
  }

  const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
    import("@zxing/browser"),
    import("@zxing/library"),
  ]);
  const hints = new Map<(typeof DecodeHintType)[keyof typeof DecodeHintType], unknown>([
    [
      DecodeHintType.POSSIBLE_FORMATS,
      [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.CODE_128],
    ],
    [DecodeHintType.TRY_HARDER, true],
  ]);
  const reader = new BrowserMultiFormatReader(hints);
  return async (source) => {
    try {
      // Throws when the frame holds no barcode: that is the normal "keep looking" case.
      const result = source instanceof HTMLCanvasElement ? reader.decodeFromCanvas(source) : reader.decode(source);
      return firstBarcode([result.getText()]);
    } catch {
      return null;
    }
  };
}

let reader: Promise<BarcodeReader> | null = null;

/** One reader for the camera and the photos. A failed download is forgotten, so the next try asks again. */
export function getBarcodeReader(): Promise<BarcodeReader> {
  return (reader ??= createBarcodeReader().catch((failure: unknown) => {
    reader = null;
    throw failure;
  }));
}

export type CameraProblem = "insecure" | "denied" | "noCamera" | "failed";

/** The back camera, or the reason it can't be used. Needs https (or localhost). */
export async function openCamera(): Promise<MediaStream | CameraProblem> {
  if (!window.isSecureContext) return "insecure";
  if (!navigator.mediaDevices?.getUserMedia) return "noCamera";
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
    });
  } catch (error) {
    const name = error instanceof DOMException ? error.name : "";
    if (name === "NotAllowedError" || name === "SecurityError") return "denied";
    if (name === "NotFoundError" || name === "OverconstrainedError") return "noCamera";
    return "failed";
  }
}

/** A picture from the device, drawn on a canvas no larger than `maxSide`, ready for the reader. */
export async function imageToCanvas(file: Blob, maxSide = 1600) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}
