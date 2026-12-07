# UZAT mobile — 7 December 2026

Canonical Expo application: this directory inside Football-Analyzer. The sibling directory outside the repository is an old prototype.

## Implemented
- Inter typography, neutral black surfaces, neon green/red feedback, vector 90+ logo and four game icons.
- Solo/friends selector; all four native practice games use the existing web catalogs and pure rules. Random pairs, difficulty deadlines, career hints (100 down to 0), comparison results and per-device persistent records.
- Native daily competition for all four games, explicit one-answer confirmation, daily/current-week/previous-week rankings and sharing.
- Native four-game friend rooms: secret clubs, shared clock, three-round club series, career target score, answer selection, round continuation, rematch and mutual game-switch proposals. Room actions include expected match/round identifiers; server remains authoritative.
- League create/join/share, league room list/create/join, combined weekly points and per-game details. Normal friend rooms remain separate.
- Login/signup, username onboarding, profile name/bio/avatar editing, local sign-out, account statistics, levels, rivals, leaderboard and match history.
- Incoming room/group/daily links and custom scheme handler. Invitations include both the web URL and an app URL (Expo Go uses its development URL).

## Important boundaries
- An iOS JS export is NOT a signed IPA, TestFlight deployment or physical-device end-to-end test.
- Email confirmation and password recovery links currently complete on the existing web site; return to the app to log in. Native callback handling is present but no new Supabase redirect has been registered.
- HTTPS Universal Links require the eventual Apple app/team identity and website association file. Until then use the invitation code or explicit app link. Expo Go app links require access to the development server.
- No Apple Developer account, bundle identifier, signing ownership or EAS project has been selected. Store icons/splash, account deletion and store submission remain release work.
- Physical iPhone multiplayer, photo picker permission, background/resume and small-screen keyboard checks remain necessary. The blue Expo Go overlay is development tooling, not part of UZAT.
- Practice records are local to the device, matching web practice's local-storage behavior. Daily/league/account results use the shared Supabase account.

## Development and checks
Use Node 22.13+ in the Node 22 line, then `npm ci` and `npm start`.

- `npm run typecheck`
- `npm run test:screens` (uses the parent repository's esbuild dependency; mocked native platform and RPC boundaries, real screen components)
- `npx expo export --platform ios --output-dir .expo/ios-parity-check`
- From repository root: `node --import tsx scripts/test-game-db.mjs`, plus test-solo-game.ts, test-career.ts, test-room-clock.ts and test-game-state.ts.

Screen tests exercise comparison outcomes, career wrong-answer feedback and 0/100 points, local records, anagram expiry, daily pass confirmation and room match/round parameters. They do not replace a real two-phone network test.

## Phone smoke test
1. Existing login; close/reopen; sign out; verify another user's private data never remains.
2. Four practice games: wrong answer, correct answer, pass, next round, restart and records. Anagram 5/10/20 seconds; career all-open yields 0.
3. Daily game: select then confirm, completed result cannot award twice, day/week/previous tables.
4. Two accounts: room invite, secret teams, simultaneous reveal, three rounds, rematch, game switching, background/resume.
5. League: create/join, league room, normal room exclusion, 100/50/0 and combined weekly score.
6. Profile: username/name/bio, photo selection/crop/remove, persist across reload; invalid/large photo handling.

## Connection settings
Copy .env.example to .env.local with only the public project URL and anon key. Never include a service-role key in the application. Local settings and .expo output are ignored by Git.
