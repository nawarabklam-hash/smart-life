import QRCode from "qrcode";

/**
 * The order number as a QR code (owner's request), drawn on the server as an SVG string: no request,
 * no JavaScript in the browser, sharp on paper. Scanning it gives the number, which the panel's
 * search finds. The SVG comes from our own text (the order number), never from user input.
 */
export async function OrderQr({ value, label, className }: { value: string; label: string; className?: string }) {
  const svg = await QRCode.toString(value, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  // dangerouslySetInnerHTML: an SVG we generate from the order number only.
  return <span role="img" aria-label={label} className={className} dangerouslySetInnerHTML={{ __html: svg }} />;
}
