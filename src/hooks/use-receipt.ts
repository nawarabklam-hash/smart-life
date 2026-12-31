"use client";

import { useEffect, useState } from "react";
import { compressImage } from "@/lib/image-compress";

/** The receipt photo: JPG, PNG or WebP, up to 5 MB (contract PlaceOrderRequest.receipt, uploadReceipt). */
export const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;
/** POST /product-requests refuses a picture with a side over 7000px. */
const MAX_HEIGHT = 7000;

/**
 * A Sham Cash receipt picked in the browser, kept in memory only (owner's checkout spec: nothing about
 * the payment is stored on the device). Type checked, made smaller for the upload, then checked
 * against the contract's 5 MB. `preview` is an object URL, released when it changes or the page closes.
 * Used by the checkout, by "upload a new receipt" on an order, and for the photo of a product request.
 */
export function useReceipt() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [problem, setProblem] = useState<"type" | "size" | null>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const pick = async (picked: File) => {
    if (!RECEIPT_TYPES.includes(picked.type)) {
      setProblem("type");
      return;
    }
    const smaller = await compressImage(picked, { maxHeight: MAX_HEIGHT });
    if (smaller.size > RECEIPT_MAX_BYTES) {
      setProblem("size");
      return;
    }
    setProblem(null);
    setFile(smaller);
    setPreview(URL.createObjectURL(smaller));
  };

  const clear = () => {
    setFile(null);
    setPreview(null);
    setProblem(null);
  };

  return { file, preview, problem, pick, clear };
}

export type Receipt = ReturnType<typeof useReceipt>;
