import { it } from "node:test";
import assert from "node:assert/strict";
import { avatarFileError, isOwnedAvatarUrl, MAX_AVATAR_FILE_BYTES } from "./avatar-image";

it("accepts the three avatar image formats", () => {
  for (const type of ["image/jpeg", "image/png", "image/webp"]) {
    assert.equal(avatarFileError({ type, size: 1000 }), null);
  }
});

it("accepts only the owner's avatar objects on the app's media host", () => {
  const userId = "11111111-1111-1111-1111-111111111111";
  const base = "https://media.example.com";
  assert.equal(
    isOwnedAvatarUrl(
      `${base}/storage/v1/object/public/profile-avatars/${userId}/avatar.webp?v=2`,
      base,
      userId,
    ),
    true,
  );
  assert.equal(
    isOwnedAvatarUrl(
      `${base}/storage/v1/object/public/profile-avatars/22222222-2222-2222-2222-222222222222/avatar.webp`,
      base,
      userId,
    ),
    false,
  );
  assert.equal(isOwnedAvatarUrl(`https://tracker.example.com/avatar.webp`, base, userId), false);
});

it("rejects unsupported or oversized avatar files", () => {
  assert.equal(
    avatarFileError({ type: "image/svg+xml", size: 1000 }),
    "Choose a JPEG, PNG, or WebP image.",
  );
  assert.equal(
    avatarFileError({ type: "image/png", size: MAX_AVATAR_FILE_BYTES + 1 }),
    "Choose an image smaller than 5 MB.",
  );
  assert.equal(avatarFileError({ type: "image/png", size: 0 }), "That image is empty.");
});
