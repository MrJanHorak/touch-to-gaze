# Privacy, consent and data sovereignty

Voice and face data are biometric data under Illinois BIPA and GDPR Article 9; synthetic audio has transparency duties under EU AI Act Article 50. This app is designed so that, by default, **no personal data ever leaves the device**.

## Rules for contributors

1. **Camera:** frames and face landmarks are processed in the browser only. Never upload, log, persist or transmit video, images, landmarks or blendshapes. Camera use is always visibly indicated and stops when the mode changes. **One exception, for the user's ease (D-013):** the fitted gaze calibration (about 60 numbers and a drift offset, no images, landmarks or samples) is stored in the local `calibration` store so the user does not repeat the dots every session. It is covered by camera consent, deleted when consent is turned off, and included in the privacy wipe. It is never transmitted or exported.
2. **MediaPipe input:** pass the raw, unmirrored `<video>` element to `detectForVideo()`. Mirror only the on-screen preview with CSS `scaleX(-1)`, so `eyeLookInLeft/Right` blendshapes are never inverted.
3. **No telemetry.** No analytics, crash reporting or third-party scripts/fonts/CDNs. All assets (including MediaPipe WASM and models) are self-hosted and precached. The Content-Security-Policy in `index.html` (`connect-src 'self'` plus the radio directory, rule 13) enforces this in the browser: MediaPipe's built-in usage logging to Google is blocked by it (D-011). Never loosen it without a consent screen.
4. **Cloud is opt-in.** A cloud TTS or LLM request happens only after the user has (a) supplied their own key and (b) agreed to a plain-language consent screen naming the provider, what is sent (text only), and how to revoke. Record `consentedAt` with the key.
5. **Keys:** stored only in the local `secrets` IndexedDB store. Never hardcoded, never in URLs, never logged, never exported in board files.
6. **Recordings:** message-bank clips live in the local `clips` store; progress (skipped prompts, counts per day) in `bank`. The microphone is used only while *Record* is active, with a visible red indicator. *Export all recordings* builds a zip on the device and downloads it; nothing is uploaded. Exporting in an `.obz` is likewise an explicit user action.
7. **Offline voice (D-020):** the voice model and runtime are served from this app's own origin only. The person's voice is made **on the device** from a short sample of their speech (message-bank recordings, or a file a helper chooses); the sample (WAV, ≤ 20 s) is biometric: stored only in the local `voices` store, never transmitted, exported only inside a backup the person or helper chooses to save (rule 11), and deleted by the wipe and by *Remove my voice*. Phrases prepared ahead of time in that voice (D-022) are stored the same way (local `prepared` store, never exported or shown as real recordings) and are deleted with it. Kyutai's model terms forbid cloning a voice without explicit, lawful consent: make the voice only with the person's agreement (or, if they can no longer give it, according to wishes they expressed earlier).
8. **What the person has said:** messages spoken with the app are kept in the local `usage` store, with counts, to improve suggestions; words kept from auto-correct are in `settings.myWords`; audio may be prepared for those messages in `prepared`. Never transmitted; in a backup only if *Include what I’ve said* is turned on (off by default). *Settings → Privacy → Forget what I’ve said* erases all three (D-025).
9. **Errors** are logged to this device's console only.
10. **Wipe:** *Settings → Privacy → Delete all personal data* clears `clips`, `voices`, `prepared`, `usage`, `myWords`, `secrets`, `calibration` and `bank` after a confirm, and removes recordings from board buttons. Keep it working and keep it one confirm away.
11. **Backups (D-026)** are made and read on the device and saved as a download; nothing is uploaded. They hold recordings, the voice sample with its consent record, boards, settings and the wishes note. They never hold API keys, gaze calibration or camera consent (asked again on every device). The file is **not encrypted**, and the app and the file both say so. The wipe cannot reach backup files saved elsewhere; the Privacy screen says that too.
12. **Shared boards (D-027):** an `.obz` holds words and layout; recordings only if the person chooses *With my recordings*. Sounds received with a board are marked `shared` and never treated as the person's voice.
13. **Radio (D-028)** is off until the person agrees. Then the Radio Browser directory sees searches, and a station sees that someone is listening; both see the device's internet address. No cookies, no referrer, no play reports. Messages are never sent; *Find by name* sends only the typed name. Own music stays on the device.

## Legacy / post-mortem preference (D-023)

Right after a voice is kept, and at any time in *Settings → Privacy → My voice, later*, the person records what should happen to their voice after their death: *delete my voice and my recordings*, *keep my real recordings for my family; delete the made voice*, *keep my voice and my recordings for my family*, or *I will decide later* (setting `legacyVoiceWish`, with the date in `legacyVoiceWishAt`). It is a statement of wishes for caregivers, changeable at any time, included as a text file in the message-bank export, and never acted on automatically. Apple, for comparison, excludes Personal Voice from Legacy Contact access.

## Consent record

Making a voice starts with "Who is choosing this?": the person, a helper with their permission given today, or a helper following wishes the person gave earlier. The answer and the date are stored with the voice sample (`VoiceFile.consent`) and removed with it. Nothing is kept unless someone chooses *Keep it* after listening.

## Informed refusal

Some people deliberately choose not to bank or clone their voice. The app must work fully with a device voice and never nag.
