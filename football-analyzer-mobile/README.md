# UZAT mobile — 7 December 2026

The canonical mobile project is this folder inside Football-Analyzer. The sibling folder outside the repository is an older prototype.

## Current scope
- Native UZAT home and Oyna / Ligim / Profilim tabs.
- Native offline Two Clubs practice, player selection and visible incorrect-answer feedback.
- iPhone safe-area layout, keyboard avoidance, Android back confirmation.
- Other games, authentication, leagues and profile still need native implementation. Explicit web fallback buttons are temporary development UI, not release-ready screens.
- Prior analysis UI is archived in legacy/AnalysisApp.tsx and is not the entry point.

## Development
Use Node 22.13 or newer in the Node 22 line (the installed Expo/RN packages require it), then npm ci and npm start.

Validation: npm exec -- tsc --noEmit. iOS JS bundling: npx expo export --platform ios --output-dir .expo/ios-export-check.

Exporting an iOS JS bundle is NOT an IPA build, simulator test or physical iPhone test. Those checks remain outstanding. Apple Developer account, bundle identifier and signing ownership are not selected yet; no store submission or EAS project has been created.

## Next
1. Native persistent authentication against the existing Supabase account.
2. Profile + league list/combined board using existing protected RPCs.
3. Native remaining solo games and multiplayer session flow, reusing the existing server rules.
4. Physical iPhone testing, icons, deep links, account deletion and store preparation.
