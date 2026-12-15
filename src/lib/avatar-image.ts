const ACCEPTED_AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export const MAX_AVATAR_FILE_BYTES = 5 * 1024 * 1024;

export function isOwnedAvatarUrl(value: string, supabaseUrl: string, userId: string): boolean {
  try {
    const url = new URL(value);
    const base = new URL(supabaseUrl);
    const basePath = base.pathname.replace(/\/$/, "");
    const prefix = `${basePath}/storage/v1/object/public/profile-avatars/${userId}/avatar.`;
    return (
      url.origin === base.origin &&
      (url.pathname === `${prefix}webp` || url.pathname === `${prefix}jpg`)
    );
  } catch {
    return false;
  }
}

export function avatarFileError(file: Pick<File, "type" | "size">): string | null {
  if (!ACCEPTED_AVATAR_TYPES.has(file.type)) return "Choose a JPEG, PNG, or WebP image.";
  if (file.size > MAX_AVATAR_FILE_BYTES) return "Choose an image smaller than 5 MB.";
  if (file.size === 0) return "That image is empty.";
  return null;
}

/** Center-crop and compress avatars in the browser before they reach storage. */
export async function optimizeAvatarFile(
  file: File,
): Promise<{ blob: Blob; contentType: "image/webp" | "image/jpeg" }> {
  const validationError = avatarFileError(file);
  if (validationError) throw new Error(validationError);

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Couldn't read that image."));
      element.src = objectUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image editing is unavailable in this browser.");

    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const sx = (image.naturalWidth - side) / 2;
    const sy = (image.naturalHeight - side) / 2;
    context.drawImage(image, sx, sy, side, side, 0, 0, 512, 512);

    const encode = (type: string, quality: number) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
    let blob = await encode("image/webp", 0.86);
    let contentType: "image/webp" | "image/jpeg" = "image/webp";
    if (!blob || blob.type !== "image/webp") {
      blob = await encode("image/jpeg", 0.88);
      contentType = "image/jpeg";
    }
    if (!blob) throw new Error("Couldn't prepare that image.");
    return { blob, contentType };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
