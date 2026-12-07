# UZAT mobile — 7 December 2026

The canonical mobile project is this folder inside Football-Analyzer. The sibling folder outside the repository is an older prototype.

## Current scope
- Native UZAT home and Oyna / Ligim / Profilim tabs.
- Native offline Two Clubs practice, player selection and visible incorrect-answer feedback.
- iPhone safe-area layout, keyboard avoidance, Android back confirmation.
- Native email/password login with persisted Supabase session and foreground refresh. Profile is read-only; logout affects this device only.
- Native league list and current/previous weekly combined rankings use the existing protected RPCs, with foreground refresh every 30 seconds.
- Remaining games, room flow, profile editing, sign-up and password reset still need native implementation. Web fallback is explicit temporary development UI.
- Prior analysis UI is archived in legacy/AnalysisApp.tsx and is not the entry point.

## Development
Use Node 22.13 or newer in the Node 22 line (the installed Expo/RN packages require it), then npm ci and npm start.

Validation: npm exec -- tsc --noEmit. iOS JS bundling: npx expo export --platform ios --output-dir .expo/ios-export-check.

Exporting an iOS JS bundle is NOT an IPA build, simulator test or physical iPhone test. Those checks remain outstanding. Apple Developer account, bundle identifier and signing ownership are not selected yet; no store submission or EAS project has been created.

## Next
1. Physical iPhone test: existing login, close/reopen persistence, incorrect password, offline/retry, logout and second-account isolation.
2. Profile editing, native sign-up/recovery, league membership and rooms.
3. Native remaining solo games and multiplayer session flow, reusing the existing server rules.
4. Physical iPhone testing, icons, deep links, account deletion and store preparation.

## Connection settings
Copy .env.example to .env.local and use the existing project public URL/anon key. Never put a service-role key in the app. Local settings are ignored by Git. Email verification and password-reset links currently finish on the web; return to the app and sign in afterward.
