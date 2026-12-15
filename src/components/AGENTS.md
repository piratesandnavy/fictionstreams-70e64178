# Component rules
- Stripe checkout and billing portal use same-tab location navigation after their server response, never delayed popups, so mobile popup blockers cannot silently stop payment navigation.
- Creation co-author autocomplete searches only public handles with the browser client and existing row access rules; invitations are sent on launch, so searching never grants access or exposes private profile data.
- Opening-drop cliffhangers use a dedicated dialog and retain the original draft while switching suggestions, so choices never stack endings or overflow the drop limit.

- Producer Studio uses authenticated story/branch targets and stars only (no Pro gate); deck portraits remain private and are reused by co-producers through the chosen cast deck, never supplied by clients; deck DTOs expose owner handles only.
- Story and branch composers share OpeningCliffhangerDialog for cliffhanger suggestions; never reintroduce inline endings or drop-type pills in the composer.
- Story text uses `font-book` (Newsreader); `font-serif` is display-only (illegible at mobile reading sizes).
