import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PRIMARY_ORIGIN, canEditStoryCast, invitationBelongsTo, safeReturnOrigin } from "./security-guards.ts";

describe("safeReturnOrigin", () => {
  it("keeps the app's own sites and previews", () => {
    assert.equal(safeReturnOrigin("https://fictionstreams.com"), "https://fictionstreams.com");
    assert.equal(safeReturnOrigin("https://id-preview--ed6c3840-63ab-48a9-9830-e38c16d2756a.lovable.app"), "https://id-preview--ed6c3840-63ab-48a9-9830-e38c16d2756a.lovable.app");
  });
  it("sends other sites back to the primary site", () => {
    assert.equal(safeReturnOrigin("https://evil.example"), PRIMARY_ORIGIN);
    assert.equal(safeReturnOrigin("https://fictionstreams.com.evil.example"), PRIMARY_ORIGIN);
    assert.equal(safeReturnOrigin("https://ed6c3840-63ab-48a9-9830-e38c16d2756a.lovable.app.evil.example"), PRIMARY_ORIGIN);
    assert.equal(safeReturnOrigin(undefined), PRIMARY_ORIGIN);
  });
});

describe("invitationBelongsTo", () => {
  const viewer = { userId: "u1", handle: "@maya", email: "maya@example.com" };
  const open = { invitee_user_id: null, invitee_handle: null, invitee_email: null };
  it("lets anyone use an open invite link", () => assert.equal(invitationBelongsTo(open, viewer), true));
  it("rejects an invite addressed to another account", () => assert.equal(invitationBelongsTo({ ...open, invitee_user_id: "u2", invitee_handle: "@maya" }, viewer), false));
  it("matches handle and email invites to their owner only", () => {
    assert.equal(invitationBelongsTo({ ...open, invitee_handle: "@Maya" }, viewer), true);
    assert.equal(invitationBelongsTo({ ...open, invitee_handle: "@julian" }, viewer), false);
    assert.equal(invitationBelongsTo({ ...open, invitee_email: "other@example.com" }, viewer), false);
    assert.equal(invitationBelongsTo({ ...open, invitee_email: "maya@example.com" }, { ...viewer, email: null }), false);
  });
});

describe("canEditStoryCast", () => {
  it("lets the creator and invited writers change the cast", () => {
    assert.equal(canEditStoryCast("u1", "u1", null), true);
    assert.equal(canEditStoryCast("u2", "u1", "co_author"), true);
    assert.equal(canEditStoryCast("u2", "u1", "editor"), true);
  });
  it("refuses other readers and view-only collaborators", () => {
    assert.equal(canEditStoryCast("u2", "u1", null), false);
    assert.equal(canEditStoryCast("u2", "u1", "viewer"), false);
    assert.equal(canEditStoryCast("", "", null), false);
  });
});
