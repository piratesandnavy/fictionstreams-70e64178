# Notifications — priority pass

Goal: every state change a user cares about (collab invites, accepted, replies, reactions, follows, stake settled, branch canonized, season opens, publish, votes resolved) lands as **one notification record** that delivers through three channels: in-app bell, web push (now), and Expo push (iOS/Android via Expo Go later). One DB row → many transports.

## 1. Data model (migration)

Extend `public.notifications` (already exists) and add a device-token table.

- `notifications`: add `payload jsonb default '{}'`, `deeplink text`, `priority text default 'normal'` (`low|normal|high`), `delivered_push bool default false`, `actor_user_id uuid null`. Backfill existing rows.
- `notification_kind` enum: add `invite_pending`, `season_opened`, `vote_opened`, `vote_resolved`, `publish_live`, `mention`. Keep existing values (`collab_invite`, `collab_accepted`, `reply`, etc.).
- New `public.user_devices`:
  - `user_id uuid` (fk auth.users), `platform text check in ('ios','android','web')`, `expo_push_token text` (nullable, used on native), `web_push_subscription jsonb` (nullable, used on web), `device_id text`, `last_seen_at timestamptz`, `enabled bool default true`. Unique on (`user_id`, `device_id`).
  - GRANTs + RLS: user can read/insert/update/delete only their own rows. service_role full.
- New `public.notification_preferences` (one row per user): boolean per kind (`collab_invite`, `reply`, `reaction`, `follow`, `stake_settled`, `season_opened`, `vote_*`, `mention`, `publish_live`), plus `quiet_hours_start/end` (local time text), `push_enabled bool`. Default-on for high-signal kinds, default-off for low-signal.

## 2. Server functions (`src/lib/notifications.functions.ts`)

- `registerDeviceFn({ platform, expoPushToken?, webPushSubscription?, deviceId })` — upserts a row in `user_devices`. Called after permission grant from both web (service-worker subscribe) and Expo (`Notifications.getExpoPushTokenAsync`).
- `unregisterDeviceFn({ deviceId })`.
- `getPreferencesFn` / `updatePreferencesFn`.
- `markAllReadFn`, `markReadFn({ id })`, `listNotificationsFn({ cursor })` (replaces ad-hoc fetch in `social.functions.ts`).
- Internal helper `emitNotification({ userId, kind, text, payload, deeplink, priority, actorUserId })` — single insert point. After insert, calls `dispatchPush(userId, notification)`.

`dispatchPush` (server-only):
- Reads `notification_preferences` + `user_devices`.
- For `platform in ('ios','android')`: POST batch to `https://exp.host/--/api/v2/push/send` with `to: expoPushToken`, `title`, `body`, `data: { deeplink, kind, payload }`, `sound: 'default'`, `priority`, `channelId: kind`. Honor Expo's response: invalid tokens → soft-delete that device row.
- For `platform = 'web'`: send via Web Push (VAPID) using stored subscription. Skip if browser unsupported.
- Honors quiet hours and per-kind toggles.

Refactor all existing notification inserts (`collaborators.functions.ts`, `social.functions.ts`, future story publish/branch canonize hooks) to go through `emitNotification`.

## 3. Push channels

### Web (now, in browser)
- New `public/notif-sw.js` (separate scope from any future PWA shell worker; messaging-only, registered with `scope: '/notif/'`).
- `src/lib/web-push.ts`: `subscribeWebPush()` → asks `Notification.requestPermission`, registers `notif-sw.js`, subscribes with VAPID public key, calls `registerDeviceFn`.
- Generate VAPID keypair; store private key as secret `WEB_PUSH_VAPID_PRIVATE_KEY`, public as `VITE_WEB_PUSH_VAPID_PUBLIC_KEY`.
- Server uses `web-push` npm package (Worker-compatible build) to POST to subscription endpoints.

### Expo (iOS/Android, when wrapped in Expo Go / EAS later)
- No code in the React web app changes for Expo specifically; instead document a thin Expo bridge plan:
  - In the Expo wrapper, on app start: `Notifications.requestPermissionsAsync()` → `getExpoPushTokenAsync({ projectId })` → call `registerDeviceFn` via the same TanStack server-fn over HTTPS with the user's bearer token.
  - Configure Android channels matching `kind`s so priority/sound work.
  - iOS APNs config and Android FCM config flow through Expo's push service — no per-device certs needed; this is the reason we use Expo Push, not raw APNs/FCM, so the same `emitNotification` works in both the web app and the future native shell.
- Add `docs/notifications-expo.md` with the exact wrapper snippet so Expo work later is mechanical.

## 4. In-app UX

- `NotificationsBell.tsx`: extend `dotColor` + label map to include the new kinds; render `deeplink` (not just `storyId`) so collab invites route to `/invite/$token` and vote notifications to the season vote screen.
- New `NotificationsSettings` panel (small section inside profile/settings): toggle per kind + "enable push on this device" button that calls `subscribeWebPush()`. First-run inline prompt after first meaningful action (not on page load — avoids Safari/iOS rejection).
- After a user **accepts** a collab invite, emit `collab_accepted` to the story owner; after **publish**, emit `publish_live` to followers; after **invite send**, emit `invite_pending` to invitee (already partially wired — route through `emitNotification`).

## 5. Out of scope this turn

- Email digests (we have the email phase B plan separately).
- Actual Expo wrapper repo (web app only; we just produce the contract + docs).
- Rich notification images on iOS (needs Notification Service Extension; later).

## Files

- New migration (notifications columns, new enum values, `user_devices`, `notification_preferences`, GRANTs, RLS).
- New: `src/lib/notifications.functions.ts`, `src/lib/web-push.ts`, `public/notif-sw.js`, `src/components/fs/NotificationsSettings.tsx`, `docs/notifications-expo.md`.
- Edit: `src/lib/mock-notifications.ts` (extend `NotificationType`), `src/lib/collaborators.functions.ts` and `src/lib/social.functions.ts` (route through `emitNotification`), `src/components/fs/NotificationsBell.tsx` (deeplinks + new kinds), `src/routes/__root.tsx` (one-time device registration after sign-in if permission already granted).
- Secrets to add when you approve: `WEB_PUSH_VAPID_PRIVATE_KEY`, `VITE_WEB_PUSH_VAPID_PUBLIC_KEY`, `WEB_PUSH_CONTACT_EMAIL`.

Approve and I'll build it in this order: migration → `emitNotification` + refactor existing senders → bell UI for new kinds → web push subscribe flow → settings panel → Expo bridge doc.
