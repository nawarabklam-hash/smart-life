"use client";

import { useIsMutating, useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import { compressImage } from "@/lib/image-compress";
import type { ItemResponse } from "@/lib/api/types";
import type { components, operations } from "@/lib/api/schema";

/*
 * POST /admin/uploads: an image for a form that follows (brand logo, category image, banner...).
 * Shared by the admin sections like auth/session: the server checks the ability for each purpose.
 */

type Schemas = components["schemas"];
export type UploadedFile = Schemas["UploadedFile"];
/** "testimonial" is TEMPORARY here: BACKEND_REQUESTS.md, item 4, until openapi.yaml has it. */
export type UploadPurpose = NonNullable<operations["adminUpload"]["requestBody"]>["content"]["multipart/form-data"]["purpose"] | "testimonial";

/** The backend's AllowedImage and ImageProcessor::MAX_KILOBYTES: JPEG, PNG or WebP, up to 5 MB. */
export const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;

const uploadKey = ["admin", "upload"];

/** The picture is over the limit even after it was made smaller. */
export class FileTooLargeError extends Error {}

/** True while a picture of a form is on its way: saving now would leave it out (SaveBar waits for it). */
export const useUploading = () => useIsMutating({ mutationKey: uploadKey }) > 0;

/** Makes the picture smaller, uploads it, and returns its path with the file that was sent. */
export function useUploadImage(purpose: UploadPurpose) {
  return useMutation({
    mutationKey: uploadKey,
    mutationFn: async (original: File) => {
      const file = await compressImage(original);
      if (file.size > UPLOAD_MAX_BYTES) throw new FileTooLargeError();
      const body = new FormData();
      body.append("file", file);
      body.append("purpose", purpose);
      const response = await clientFetch<ItemResponse<UploadedFile>>({ bff: "/api/admin", path: "/uploads", method: "POST", body });
      return { ...response.data, file };
    },
  });
}
