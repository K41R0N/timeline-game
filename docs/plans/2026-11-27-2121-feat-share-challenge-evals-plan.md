---
title: Share, Challenge Links and Evals - Plan
type: feat
date: 2026-11-27
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Share, Challenge Links and Evals - Plan

## Goal Capsule

- **Objective:** A player who finishes any History Links round can send it to someone else, and that person plays the same puzzle against the sender's score. The game's quality in play, on phones and on a 720p stream is measured by evals that run from one command.
- **Means:** challenge links that carry the puzzle itself (KTD1), share text built per style (KTD4), preview cards from one image route (KTD3), and a gameplay eval plus a browser UX eval with a committed baseline (KTD7, KTD8, KTD9).
- **Authority:** this plan, under `STRATEGY.md`. Round rules stay as in `docs/plans/2026-11-05-2214-feat-core-loop-v2-round-plan.md` and `docs/plans/2026-11-09-0000-feat-three-play-styles-plan.md`. Published daily puzzles never change (`CLAUDE.md`, Conventions).
- **Execution profile:** one pull request from branch `ccr-eb562100-0cl3wr`. The agent implements, verifies, and opens the PR. Merging stays with the user.
- **Stop conditions:** stop if a challenge cannot reproduce a free-play puzzle from the committed roster, or if a preview card could expose an unpublished daily puzzle and the date gate cannot prevent it.

---

## Product Contract

### Summary

Every end screen gets a Share action. It sends a spoiler-free result and a link: the daily URL for a daily, or a challenge URL for free play. Both carry the sharer's score. Opening the link plays the same puzzle, shows the score to beat, and compares the two scores at the end. Pasted links show a preview card. A gameplay eval and a browser UX eval score puzzle quality, completion, readability on phones and at 720p, and the share and challenge flows. Their scorecard drives the fixes in this round, starting with How to play on first visit (#65) and stream readability (#66).

### Problem Frame

A result cannot leave the browser. A streamer who says "I got it in 3, par 4" gives chat nothing to click, and free-play puzzles are lost once dealt. Two of the three strategy metrics (share rate, viewer-to-player conversion) have nothing to count until sharing exists. Quality has been judged by hand in one-off browser runs (`docs/audits/2026-11-11-milestone-audit.md`, section 4), so nothing catches a regression in readability or puzzle quality. Physical-phone and stream readability are still unverified (audit, section 5).

### Key Decisions

- **Share results and challenge links ship together.** (session-settled: user-directed — chosen over shipping share results first and challenge links in a later round: the user wants all of #59 now.) Governs R1–R11.
- **A challenge is a link to the puzzle the player just finished, sent from the end screen.** (session-settled: user-directed — chosen over a make-a-challenge screen where the streamer picks both people: it is the smallest version a streamer would actually post.) Governs R4, R7, R8.
- **Evals define the bar, and their failures choose the fixes.** The metric set stays small and tied to the strategy: completion, sharing, phone play and stream readability. Governs R12–R20.
- **Deploy and analytics are not this round's work.** #47 is met in practice (main deploys to production; branches get previews). #43 waits on the user's PostHog key. Sharing comes next on the critical path in `ROADMAP.md`.

### Requirements

**Share a result**

- R1. Every end screen has a Share action: Easy, Medium and Hard, in daily, free play and challenge rounds, and on a reopened daily result.
- R2. Shared text names the game, the puzzle (daily number and style, or the two targets in free play), the score in that style's terms, and one symbol per step. It never names or dates a hidden person.
- R3. Where the device has a native share sheet, Share opens it. Otherwise Share copies the text and says it was copied. If both fail, the text is shown so it can be copied by hand.
- R4. The shared link opens the same puzzle and carries the sharer's score: the daily's URL for a daily, a challenge URL for free play and for challenge rounds.
- R5. A daily or challenge link pasted into Discord or X shows a preview card with the game name, the puzzle label, the two targets and the sharer's score when present. A card never shows an unpublished daily.
- R6. Share fires `share_clicked` with style, mode, puzzle, channel (`native`, `copy` or `manual`) and score.

**Play a challenge**

- R7. A challenge link starts the exact puzzle it was made from: the same targets in Hard, and the same targets, chain and decoys in Easy and Medium.
- R8. With a sharer's score in the link, the round shows the score to beat, and the end screen shows both scores with a won, tied or lost line.
- R9. A malformed challenge link, or one naming people the roster no longer has, shows a short message and a way into free play.
- R10. A challenge round never overwrites the viewer's saved free-play Hard round or daily records. A daily link with a score keeps daily rules: it is the viewer's own scored attempt, or practice once that attempt is used.
- R11. Opening a link with a score, or any challenge link, fires `challenge_link_opened` once with kind (`daily` or `free`), style, and whether a score was attached. A `?ref=` code keeps being recorded as today.

**Measure quality**

- R12. A gameplay eval scores puzzle quality, against stated thresholds, over the committed roster, all three daily schedules and seeded free-play draws in each style.
- R13. A UX eval plays every style to completion on a production build, as daily, free play and challenge, at a phone viewport and at 1280×720, with no live network calls.
- R14. The UX eval measures completion, console errors, horizontal overflow, tap-target size, smallest text, text contrast, whether the rule is visible on the first screen, taps to finish against the minimum, share text, challenge fidelity and preview-card responses.
- R15. One command runs both evals, writes a dated scorecard and compares it with a committed baseline. It fails on any missed threshold or regression.
- R16. The gameplay eval runs in CI.
- R17. `CLAUDE.md` documents the loop: run the evals, fix the worst failing metric, run them again, and update the baseline when a metric improves.

**Fixes the evals drive**

- R18. How to play opens by itself on a browser's first visit to the menu or any round, and a "?" in every round's header reopens it with that round's style first.
- R19. At 1280×720 every round passes the UX eval's stream checks: no overflow, the smallest-text floor met, and the primary action visible without scrolling.
- R20. Other failing metrics are fixed in order of severity. Each fix is recorded in the scorecard with its before and after values.

### Acceptance Examples

- AE1. **Covers R2, R4.** Given a finished Easy daily #21 solved in 2 Checks with squares first, later, first, the shared text reads like `History Links #21 · Easy`, then the three squares and `2 Checks`, then `<origin>/daily/21/easy?vs=2`. No chain names appear.
- AE2. **Covers R4, R7.** Given a free-play Medium puzzle from Cleopatra to Napoleon with three blanks, the challenge URL rebuilds the same targets and the same three people in the same order, with the same letter patterns.
- AE3. **Covers R8.** Given a Hard challenge with `vs=4`, the header shows "Beat 4". A viewer who links in 3 strokes sees "You 3 · Them 4 · You won".
- AE4. **Covers R10.** Given a viewer with an unfinished free-play Hard round saved, opening a Hard challenge and finishing it leaves the saved round in place for `/play`.
- AE5. **Covers R5.** Given puzzle #40 whose UTC date has not arrived, the preview image for `/daily/40` shows no targets, the same as the page.
- AE6. **Covers R9.** Given `/c/garbage`, the page shows that the challenge could not be read and links to free play.

### Success Criteria

- From any end screen, sending a result takes one tap, and the recipient plays the same puzzle in one tap.
- The first scorecard shows every gating metric passing in all three styles at both viewports, with its baseline committed.
- A future change that makes text smaller than the floor, adds overflow, breaks a challenge or degrades puzzle quality fails `npm run eval`, and in CI the gameplay part fails as well.

### Scope Boundaries

- A make-a-challenge screen where a streamer picks both people. The user chose the end-screen link for this round.
- Leaderboards or collected challenge results. There is no backend (`STRATEGY.md`, Boundaries).
- Showing a creator's handle on a challenge. A handle is free text from a URL and would need moderation, so `?ref=` stays analytics only. Revisit if streamers ask to be credited on screen.
- A separate stream-mode toggle. It is considered but not built unless the default layout cannot meet the R19 checks.
- Portraits in preview cards. They would need Wikimedia calls at render time, and Wikimedia rate-limits shared IPs. Revisit with a cached image source.
- #60, #81 and the Hard daily wild-card rule. They stay the user's decisions and are unchanged here.

#### Deferred to Follow-Up Work

- Running the UX eval in CI, which needs a Chromium install in the workflow.
- Turning on PostHog (#43) once the user creates the project key. The share and challenge events are verified by unit tests until then.

### Dependencies / Assumptions

- Emoji squares render in Discord, X and Twitch chat, so the grid stays emoji.
- Anyone who decodes a challenge URL can learn its answer. This is accepted, as daily answers already sit in page data.
- Preview cards render only from public URLs. Vercel previews of this branch sit behind Vercel login, so cards are checkable on production only. The image route is tested directly.
- The viewer's Hard challenge looks up the two targets on Wikipedia for descriptions and portraits, and starts without them after 4 seconds, as the Hard daily does.

### Sources

- `STRATEGY.md`: users, boundaries, key metrics.
- `docs/research/2026-11-02-streamer-guessing-games.md`, section 3, points 4 and 6: shared puzzles and creator challenges.
- `docs/audits/2026-11-11-milestone-audit.md`, sections 5 and 7: known gaps and the next milestone.
- GitHub issues #59, #65, #66.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Challenge links carry the puzzle, not a seed.** `/c/<code>`: the code is a style letter followed by base-36 Wikidata numbers. Hard carries the two targets. Easy carries targets, chain and decoys. Medium carries targets and chain. The server rebuilds the puzzle from the committed roster by id. A seed would be shorter, but any change to the generator or the roster would silently turn old links into different puzzles. Governs R4, R7, R9.
- KTD2. **The sharer's score is a `vs` query parameter** on daily and challenge URLs, such as `/daily/21/easy?vs=2` or `/c/<code>?vs=4`. Pages read it on the server and hand it to the round. The preview-card image URL carries it too. Governs R4, R8, R11.
- KTD3. **One image route renders every preview card.** `src/app/og/route.tsx` uses `next/og` `ImageResponse` and returns a 1200×630 PNG in Deck colours: the puzzle label, the two gold target names with their years, and the score to beat. Daily images go through the same `server/daily.ts` date gate as the pages. Pages set the card through `generateMetadata`. Next.js sets `metadataBase` from Vercel's system URL variables, and `NEXT_PUBLIC_SITE_URL` overrides it when set. Governs R5.
- KTD4. **Share text comes from pure functions in `src/lib/utils/share.ts`.** Easy uses one square per slot (right first time, right after a miss). Medium uses one square per blank (first time, after a miss, revealed). Hard uses one symbol per link of the final chain (ordinary, Clutch, Long bridge), one per wild card, and strokes against par. The link origin is `window.location.origin` when the action runs. Governs R2, R4.
- KTD5. **Share prefers the Web Share API on touch devices, then the clipboard, then shown text.** The component reports which channel worked. Governs R3, R6.
- KTD6. **Challenge rounds reuse the free-play components and save nothing.** An Easy or Medium challenge mounts `EasyRound` or `MediumRound` without saving, as free play does today. A Hard challenge mounts `GameRound` without the free-play save hook, so `timeline-game-state-v2` is untouched. Governs R10.
- KTD7. **The gameplay eval is pure TypeScript run by Vitest.** Metric functions live in `src/lib/evals/gameplay.ts`, and `src/lib/evals/gameplay.test.ts` asserts the gating thresholds, so `npm test` runs it in CI. The same functions feed the scorecard. Free-play draws use `seededRandom` so every run sees the same puzzles. Governs R12, R16.
- KTD8. **The UX eval is a Node script that drives the preinstalled Playwright against `next start`.** It stubs Wikimedia at the network layer with answers built from the roster, so Hard lookups are offline and deterministic. It knows each answer because it builds its own challenge links from seeded puzzles and reads daily answers from the schedule files on the Node side. Governs R13, R14.
- KTD9. **Scorecard and baseline.** `npm run eval` runs both evals and writes `docs/evals/<date>-scorecard.md`. It compares results with `evals/baseline.json`, where each metric records its value, its direction and a tolerance. Gating metrics have absolute thresholds. Quality metrics fail only on regression past tolerance. The command exits non-zero on any failure. Governs R15, R20.
- KTD10. **How to play becomes a controlled dialog.** Its trigger and dialog split apart, so the menu button, a round's "?" and the first-visit opening share one dialog. Whether the rules have been seen is a per-browser convenience in `localStorage` (`history-links-rules-seen-v1`), and a failed read just shows the rules again. Governs R18.

### Gating thresholds

These numbers are owned here. The scorecard reports them and the tests assert them.

| Metric | Scope | Gate |
|---|---|---|
| Valid puzzles | Every daily entry; 200 seeded free-play draws per style | 100% |
| Hard par within the weekday band | Every Hard daily | 100% |
| Easy decoys that overlap at least one chain person | Every Easy daily; 200 draws | Baseline, no regression |
| Median fame of targets and of chain people (language editions) | Per style | Baseline, no regression |
| Most appearances of one person in any 30 days | Each style's schedule | 2 or fewer |
| Free-play deal time, 95th percentile | 200 draws per style | Under 500 ms |
| Scripted rounds completed | Every style, mode and viewport | 100% |
| Console errors | Every run | 0 |
| Horizontal overflow | Every screen | 0 px |
| Interactive elements under 24×24 px, links inside running text excepted | Every screen | 0, with the share of elements at 44 px or more reported |
| Smallest visible text | Phone / 1280×720 | 12 px / 14 px |
| Text contrast | All visible text | WCAG AA: 4.5:1, or 3:1 for large text |
| Rule or goal text in the first viewport | Every round at load | Yes |
| Primary action visible without scrolling at 1280×720 | Every round | Yes |
| Taps to finish over the minimum | Easy and Medium | Reported |
| Share text equals `shareText` output | Every style and mode | Yes |
| Challenge rebuilds the source puzzle | Every style | Yes |
| Preview image response | Daily and challenge | 200, `image/png`, 1200×630 |

### High-Level Technical Design

Share and challenge flow:

```mermaid
flowchart TB
  End[End screen: result] --> Text[shareText per style]
  End --> Link{Puzzle kind}
  Link -->|daily| DL["/daily/n/style?vs=score"]
  Link -->|free or challenge| CL["/c/code?vs=score"]
  Text --> Send[Share sheet, clipboard or shown text]
  DL --> Send
  CL --> Send
  Send --> Open[Viewer opens link]
  Open --> Meta[generateMetadata: og image from /og]
  Open --> Page{Page on server}
  Page -->|daily| Gate[Date gate, daily round with score to beat]
  Page -->|challenge| Decode[Decode code, rebuild from roster]
  Decode -->|unknown ids| Bad[Could not read challenge]
  Decode --> Round[Round without saving, score to beat]
  Gate --> Compare[End screen: you vs them]
  Round --> Compare
```

Eval loop:

```mermaid
flowchart TB
  Run[npm run eval] --> G[Gameplay eval: roster, schedules, seeded draws]
  Run --> B[next build and next start]
  B --> U[UX eval: Playwright players, Wikimedia stubbed from roster]
  G --> S[Scorecard docs/evals/date-scorecard.md]
  U --> S
  S --> C{Compare with evals/baseline.json}
  C -->|gate missed or regression| F[Fix the worst metric]
  F --> Run
  C -->|all pass| Up[Update the baseline where metrics improved]
```

### Assumptions

- The preinstalled Playwright (1.63, Chromium at `/opt/pw-browsers`) is what the UX eval uses locally. It is not added to `package.json`.
- The Deck display font (Big Shoulders) is used in preview cards when a TTF can be committed under its open font licence. Otherwise the card falls back to `next/og`'s bundled font.
- Challenge codes stay short enough to paste: Easy, with two targets, up to six chain people and two decoys, comes to about 60 characters.

---

## Implementation Units

### U1. Share text and challenge codes

- **Goal:** pure functions for shared text, challenge codes and score comparison.
- **Requirements:** R2, R4, R7, R8, R9; KTD1, KTD2, KTD4.
- **Dependencies:** none.
- **Files:** `src/lib/utils/share.ts`, `src/lib/utils/share.test.ts`, `src/lib/utils/challenge.ts`, `src/lib/utils/challenge.test.ts`, `src/lib/index.ts`.
- **Approach:**
  1. `shareText(result)` takes a style, a puzzle label (daily number, or targets for free play), the score parts and a URL, and returns the text.
  2. `encodeChallenge` and `decodeChallenge` map between a puzzle's ids and a code. Decoding validates the style letter, the counts per style, duplicate ids and the characters.
  3. `puzzleFromCode(roster, code)` rebuilds a `StylePuzzle`, or the two Hard targets, from roster rows. It returns a typed failure for unknown ids.
  4. `parseScore` reads `vs`: a whole number from 0 to 99, otherwise none. `compareScores` gives won, tied or lost (lower is better in every style).
- **Patterns to follow:** `src/lib/utils/chainPuzzle.ts` (pure rules, roster rows), `src/lib/data/dailySchedule.ts` (URL parsing).
- **Test scenarios:**
  - Covers AE1. An Easy daily result with squares first, later, first and 2 Checks gives the expected lines and URL.
  - A Medium result with a revealed blank uses the revealed square and counts misses plus reveals.
  - A Hard result with one Clutch link and one wild card shows those symbols and "3 strokes · par 4".
  - Free-play text names both targets and no chain person.
  - Covers AE2. Encoding then decoding an Easy and a Medium puzzle from the roster returns the same ids in order.
  - Decoding a code with an unknown style letter, too many people, a duplicate id or illegal characters fails.
  - Covers AE6. A code naming an id the roster lacks returns the unknown-person failure.
  - `parseScore` rejects `-1`, `3.5`, `abc` and `1000`.
- **Verification:** the unit tests pass, and a round trip over 50 seeded free-play puzzles per style reproduces each one.

### U5. Gameplay eval

- **Goal:** measure puzzle quality and gate it in CI.
- **Requirements:** R12, R16; KTD7; Gating thresholds.
- **Dependencies:** none.
- **Files:** `src/lib/evals/gameplay.ts`, `src/lib/evals/gameplay.test.ts`.
- **Approach:**
  1. Compute validity, band fit, decoy overlap, target and chain fame, repeat density, era spread (share of puzzles starting before 1500) and deal time from the roster, the schedule files (read in Node) and 200 seeded draws per style.
  2. Return one record per metric (name, value, gate or baseline direction), which U6's scorecard prints.
  3. The test asserts the gates. Baseline comparison runs in U6's command, not in `npm test`.
- **Patterns to follow:** `src/lib/data/styleSchedule.test.ts` and `src/lib/data/dailySchedule.test.ts` (schedule checks in Vitest).
- **Test scenarios:**
  - Every published and upcoming entry in all three schedules is valid.
  - 200 seeded draws per style all succeed and pass the style's validity checks.
  - Every Hard daily's par fits its weekday band.
  - No person appears more than twice in any 30 days of one style's schedule.
  - The 95th-percentile deal time is under 500 ms.
  - The metric function returns the decoy-overlap and fame values as numbers between their bounds (no gate in the test).
- **Verification:** `npm test` runs the eval in under 20 seconds and passes.

### U2. Challenge page and score to beat

- **Goal:** `/c/<code>` plays the shared puzzle, and daily pages accept a score to beat.
- **Requirements:** R7, R8, R9, R10, R11; KTD1, KTD2, KTD6.
- **Dependencies:** U1.
- **Files:**
  - Create: `src/app/c/[code]/page.tsx`, `src/lib/components/ChallengeRound.tsx`.
  - Modify: `src/app/daily/[n]/page.tsx`, `src/app/daily/[n]/StylePage.tsx`, `src/lib/components/DailyRound.tsx`, `src/lib/components/DailyStyleRound.tsx`, `src/lib/components/GameRound.tsx`, `src/lib/components/EasyRound.tsx`, `src/lib/components/MediumRound.tsx`, `src/lib/components/ui/ChainTable.tsx`, `src/lib/components/ui/WinModal.tsx`, `src/lib/components/ui/StyleResult.tsx`, `src/lib/utils/roundEvents.ts`.
  - Test: `src/lib/utils/roundEvents.test.ts`.
- **Approach:**
  1. The server page decodes the code against the roster. It passes plain puzzle data, or a failure, to `ChallengeRound`.
  2. `ChallengeRound` mounts the style's round with no save. Hard reuses the target lookup with the 4-second fallback from `DailyRound`.
  3. An optional `toBeat` score reaches each round's header plate ("Beat 4") and end screen ("You 3 · Them 4 · You won").
  4. Daily pages read `vs` and pass it through. Daily rules are unchanged.
  5. A client effect fires `challenge_link_opened` once per page load.
- **Patterns to follow:** `src/app/daily/[n]/page.tsx` (server page with `connection()`), `src/lib/components/DailyRound.tsx` (target loading).
- **Test scenarios:**
  - The `challenge_link_opened` properties carry kind, style and `has_score` for a daily link with `vs` and for a challenge link without it.
  - The round-context helper marks challenge rounds with `mode: 'challenge'`, so completion events can be told apart.
  - Covers AE3 and AE4 in the UX eval (U6) and the browser check: header plate, end comparison, saved free-play round untouched.
- **Verification:** opening an Easy, a Medium and a Hard challenge plays the source puzzle. `/c/garbage` shows the message. A daily with `vs` shows the plate and keeps its scored attempt.

### U3. Share action on every end screen

- **Goal:** one Share button that sends the result and link.
- **Requirements:** R1, R3, R6; KTD4, KTD5.
- **Dependencies:** U1, U2.
- **Files:** create `src/lib/components/ui/ShareButton.tsx`. Modify `src/lib/components/ui/WinModal.tsx`, `src/lib/components/ui/StyleResult.tsx`, `src/lib/components/DailyRound.tsx`, `src/lib/components/DailyStyleRound.tsx`, `src/app/play/page.tsx`, `src/lib/components/ChallengeRound.tsx`.
- **Approach:**
  1. The button takes a ready share payload: text, URL, and the analytics properties.
  2. It tries `navigator.share` on touch devices, then `navigator.clipboard.writeText`, then shows the text in a selectable box.
  3. It labels itself "Copied" for two seconds after a copy and fires `share_clicked` with the channel that worked.
  4. Each caller builds the payload: dailies from the puzzle number, style and result; free play and challenges from `encodeChallenge`.
- **Patterns to follow:** the foil primary button style on `WinModal` and `StyleResult`. Share sits beside the existing action, which stays.
- **Test scenarios:**
  - Test expectation: the channel choice is covered in the UX eval (clipboard read in Playwright) and the browser check. The payload builders are unit-tested in U1.
- **Verification:** every end screen in the six combinations of style and mode shows Share. Clicking it on desktop puts the expected text on the clipboard.

### U4. Preview cards

- **Goal:** pasted daily and challenge links unfurl as a Deck card.
- **Requirements:** R5; KTD3.
- **Dependencies:** U1.
- **Files:**
  - Create: `src/app/og/route.tsx`, `src/lib/utils/previewCard.ts`, `src/lib/utils/previewCard.test.ts`.
  - Modify: `src/app/daily/[n]/page.tsx`, `src/app/daily/[n]/easy/page.tsx`, `src/app/daily/[n]/medium/page.tsx`, `src/app/c/[code]/page.tsx`, `src/app/layout.tsx`.
- **Approach:**
  1. `previewCard.ts` turns a request into card content (label, two targets with years, score to beat), applying the daily date gate and challenge decoding. A gated or unreadable request gets a generic card.
  2. The route renders that content with `ImageResponse`.
  3. Each page's `generateMetadata` sets title, description and `openGraph`/`twitter` image URLs with the same parameters.
- **Patterns to follow:** `src/lib/server/daily.ts` (the only schedule reader). The card content helper takes its puzzle as input, so it never imports the schedule itself.
- **Test scenarios:**
  - A published Easy daily gives its number, style and both targets.
  - Covers AE5. An unpublished daily gives the generic card with no names.
  - A challenge code with `vs=4` gives both targets and "Beat 4".
  - An unreadable code gives the generic card.
- **Verification:** `/og?...` returns a 1200×630 PNG for a daily, a challenge and a gated daily, and the daily page HTML carries `og:image` and `twitter:card` tags.

### U6. UX eval and the eval command

- **Goal:** scripted players at phone and stream sizes, one command, scorecard and baseline.
- **Requirements:** R13, R14, R15, R17; KTD8, KTD9; Gating thresholds.
- **Dependencies:** U2, U3, U4, U5.
- **Files:**
  - Create: `evals/ux.mjs`, `evals/wikimediaStub.mjs`, `evals/run.mjs`, `evals/baseline.json`, `docs/evals/` (first scorecard).
  - Modify: `package.json` (scripts `eval`, `eval:gameplay`, `eval:ux`), `CLAUDE.md`.
- **Approach:**
  1. `run.mjs` runs the gameplay eval through Vitest, which writes U5's metric records to a JSON file when the command sets an output path. It then builds, starts `next start` on a free port, runs `ux.mjs`, merges the results and writes the scorecard. It compares with the baseline and exits non-zero on failure.
  2. Players exist for Easy (place each card in its slot, then Check), Medium (type each answer, then one wrong name to exercise a miss) and Hard (type the par chain).
  3. Each plays today's daily and a challenge it builds from a seeded puzzle, at iPhone 13 and at 1280×720.
  4. Page checks run at load and on the end screen: overflow, tap targets, text size, contrast (each element's colour against its nearest opaque background), rule in the first viewport, primary action in view, console errors.
  5. The share check reads the clipboard. The challenge check compares the rendered targets and chain with the source puzzle. The preview check fetches `/og`.
- **Patterns to follow:** the earlier Playwright runs in the milestone audit (section 4), and `src/lib/services/__fixtures__/wikimedia-responses.json` for the response shapes the stub must imitate.
- **Test scenarios:**
  - Test expectation: the eval is itself the test harness. Its stub is checked by one Hard run that must reach the end screen. A run with a deliberately unknown name must show the not-found message.
- **Verification:** `npm run eval` completes offline, writes the first scorecard, and lists every gating metric with its value and pass or fail.

### U7. How to play on first visit and from every round

- **Goal:** a first-time viewer meets the rules without looking for them (#65).
- **Requirements:** R18; KTD10.
- **Dependencies:** none.
- **Files:**
  - Modify: `src/lib/components/ui/HowToPlay.tsx`, `src/lib/components/ui/DailyHome.tsx`, `src/lib/components/GameRound.tsx`, `src/lib/components/ui/ChainTable.tsx`.
  - Create: `src/lib/hooks/useRulesSeen.ts`, `src/lib/hooks/useRulesSeen.test.ts`.
- **Approach:**
  1. Split `HowToPlay` into a dialog that takes `open`, `onClose` and a leading style, and a trigger.
  2. `useRulesSeen` reads and writes the seen flag with try/catch.
  3. The menu and every round open the dialog once when the flag is unset. A round's "?" opens it with that round's style first.
- **Patterns to follow:** `src/lib/hooks/useDialogFocus.ts` (focus trap, restore).
- **Test scenarios:**
  - `useRulesSeen` reports unseen when storage is empty, seen after marking, and unseen when storage throws.
  - Opening from a Medium round lists Medium first.
- **Verification:** a fresh browser sees How to play on its first round and not on its second, and "?" reopens it in every round.

### U8. Fixes the scorecard drives

- **Goal:** pass the UX gates at phone size and 1280×720 (#66), then the next-worst metrics.
- **Requirements:** R19, R20.
- **Dependencies:** U6, U7.
- **Files:** determined by the first scorecard. Expected areas are `src/lib/components/ui/ChainTable.tsx`, `src/lib/components/Board.tsx`, `src/lib/components/GameRound.tsx`, `src/lib/components/ui/DailyHome.tsx` and `src/app/globals.css`.
- **Approach:**
  1. Work the failing gates from most to least severe: completion, console errors, overflow, primary action, text floor, contrast, tap targets.
  2. Rerun `npm run eval` after each fix.
  3. Record before and after values in the scorecard.
  4. Update `evals/baseline.json` only when a metric improves.
- **Execution note:** each fix is proven by the eval run that follows it, not by unit tests.
- **Test scenarios:**
  - Test expectation: none beyond the eval. Each fix is a layout or style change verified by the gate it closes.
- **Verification:** the final scorecard passes every gate.

### U9. Documentation

- **Goal:** the as-built game and its loop are documented.
- **Requirements:** R6, R11, R17.
- **Dependencies:** U1–U8.
- **Files:** `CLAUDE.md`, `DEPLOYMENT.md`, `ROADMAP.md`.
- **Approach:**
  1. `CLAUDE.md` gains the share and challenge data flow, the `/c` and `/og` routes, the eval commands and the loop.
  2. `DEPLOYMENT.md` gains the two events, `NEXT_PUBLIC_SITE_URL`, and a note that preview cards need a public URL.
  3. `ROADMAP.md` marks #59 and #65 as done in this PR and #66 as partly done, with what remains.
- **Test scenarios:**
  - Test expectation: none -- documentation.
- **Verification:** every new route, command, event and variable is named in the docs.

---

## Verification Contract

| Check | Command or method | Applies to |
|---|---|---|
| Lint | `npm run lint` (0 errors) | All units |
| Types | `npx tsc --noEmit` | All units |
| Unit tests and gameplay eval | `npm test` | U1, U2, U4, U5, U7 |
| Build | `npm run build` | All units |
| Full evals | `npm run eval` (local, needs the preinstalled Chromium) | U6, U8, and the final state |
| Browser check | Playwright on the production build: share, challenge, How to play, score to beat | U2, U3, U4, U7 |
| Published puzzles unchanged | `git diff` shows no change to the three schedule files | All units |

---

## Definition of Done

- R1–R20 hold, each shown by a passing test, an eval metric, or the browser check.
- `npm run lint`, `npx tsc --noEmit`, `npm test` and `npm run build` pass. `npm run eval` passes and its scorecard and baseline are committed.
- The three daily schedule files are byte-identical to `main`.
- No experimental or abandoned code is left in the diff, and no debug logging beyond the project's emoji log style.
- `CLAUDE.md`, `DEPLOYMENT.md` and `ROADMAP.md` describe the shipped behavior.
