"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { components, operations } from "@/lib/api/schema";

/*
 * POST /admin/uploads: an image for a form that follows (brand logo, category image, banner...).
 * Shared by the admin sections like auth/session: the server checks the ability for each purpose.
 */

type Schemas = components["schemas"];
export type UploadedFile = Schemas["UploadedFile"];
export type UploadPurpose = NonNullable<operations["adminUpload"]["requestBody"]>["content"]["multipart/form-data"]["purpose"];

/** The backend's AllowedImage and ImageProcessor::MAX_KILOBYTES: JPEG, PNG or WebP, up to 5 MB. */
export const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;

export function useUploadImage(purpose: UploadPurpose) {
  return useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.append("file", file);
      body.append("purpose", purpose);
      const response = await clientFetch<ItemResponse<UploadedFile>>({ bff: "/api/admin", path: "/uploads", method: "POST", body });
      return response.data;
    },
  });
}
