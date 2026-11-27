# Eval scorecard, 2026-11-27

Commit `ca34806`. 48 metrics, 6 failing. Produced by `npm run eval`; gates and directions are defined in `src/lib/evals/gameplay.ts` and `evals/ux.eval.ts`, tolerances in `evals/baseline.json`.

| Metric | Value | Gate or direction | Status |
|---|---|---|---|
| Problems the daily health checks find (`daily.problems`) | 0 | == 0 | pass |
| Hard dailies whose par and narrowest step fit their band (`hard.daily_band_fit`) | 1 | == 1 | pass |
| Hard free-play pairs that fit their band (`hard.deals_fit_band`) | 1 | == 1 | pass |
| Hard free-play pair choice, 95th percentile (ms) (`hard.deal_ms_p95`) | 13 | <= 500 | pass |
| Hard targets: median language editions (`hard.target_fame_median`) | 177 | higher is better | pass, new |
| Hard dailies whose first target was born before 1500 (`hard.early_share`) | 0.676 | higher is better | pass, new |
| Easy free-play deals that are valid puzzles (`easy.deals_valid`) | 1 | == 1 | pass |
| Easy free-play deals that found no puzzle (`easy.deals_failed`) | 0 | == 0 | pass |
| Easy free-play deal time, 95th percentile (ms) (`easy.deal_ms_p95`) | 6 | <= 500 | pass |
| Easy dailies: most chain appearances of one person in 30 days (`easy.max_chain_repeats_30_days`) | 2 | <= 2 | pass |
| Easy dailies: most appearances of one person in 30 days, as target, chain or decoy (`easy.max_any_repeats_30_days`) | 5 | lower is better | pass, new |
| Easy targets: median language editions (`easy.target_fame_median`) | 182 | higher is better | pass, new |
| Easy chain people: median language editions (`easy.chain_fame_median`) | 169 | higher is better | pass, new |
| Easy puzzles whose first target was born before 1500 (`easy.early_share`) | 0.175 | higher is better | pass, new |
| Easy decoys that overlap someone in the chain (`easy.decoys_blend_in`) | 0.704 | higher is better | pass, new |
| Medium free-play deals that are valid puzzles (`medium.deals_valid`) | 1 | == 1 | pass |
| Medium free-play deals that found no puzzle (`medium.deals_failed`) | 0 | == 0 | pass |
| Medium free-play deal time, 95th percentile (ms) (`medium.deal_ms_p95`) | 32 | <= 500 | pass |
| Medium dailies: most chain appearances of one person in 30 days (`medium.max_chain_repeats_30_days`) | 2 | <= 2 | pass |
| Medium dailies: most appearances of one person in 30 days, as target, chain or decoy (`medium.max_any_repeats_30_days`) | 3 | lower is better | pass, new |
| Medium targets: median language editions (`medium.target_fame_median`) | 179 | higher is better | pass, new |
| Medium chain people: median language editions (`medium.chain_fame_median`) | 105 | higher is better | pass, new |
| Medium puzzles whose first target was born before 1500 (`medium.early_share`) | 0.286 | higher is better | pass, new |
| Scripted rounds played to the end screen (`ux.rounds_completed`) | 1 | == 1 | pass |
| Console errors across every run (`ux.console_errors`) | 0 | == 0 | pass |
| Shared text equal to the expected result and link (`ux.share_text_correct`) | 1 | == 1 | pass |
| Rounds that dealt exactly the puzzle their link names (`ux.challenge_fidelity`) | 1 | == 1 | pass |
| Preview images served as 1200×630 PNG (`ux.preview_cards`) | 1 | == 1 | pass |
| Phone: widest horizontal overflow (px) (`ux.phone.overflow_px`) | 0 | == 0 | pass |
| Phone: controls smaller than 24×24 px (`ux.phone.small_targets`) | 3 | == 0 | FAIL |
| Phone: controls at least 44 px both ways (`ux.phone.targets_44_share`) | 0.746 | higher is better | pass, new |
| Phone: smallest visible text (px) (`ux.phone.min_text_px`) | 9 | >= 12 | FAIL |
| Phone: text below WCAG AA contrast (`ux.phone.contrast_failures`) | 16 | == 0 | FAIL |
| Phone: rounds showing their rule on the first screen (`ux.phone.rule_visible`) | 1 | == 1 | pass |
| Phone: rounds with the primary action in view at the start (`ux.phone.primary_visible`) | 1 | == 1 | pass |
| 1280×720: widest horizontal overflow (px) (`ux.stream.overflow_px`) | 0 | == 0 | pass |
| 1280×720: controls smaller than 24×24 px (`ux.stream.small_targets`) | 3 | == 0 | FAIL |
| 1280×720: controls at least 44 px both ways (`ux.stream.targets_44_share`) | 0.871 | higher is better | pass, new |
| 1280×720: smallest visible text (px) (`ux.stream.min_text_px`) | 10 | >= 14 | FAIL |
| 1280×720: text below WCAG AA contrast (`ux.stream.contrast_failures`) | 11 | == 0 | FAIL |
| 1280×720: rounds showing their rule on the first screen (`ux.stream.rule_visible`) | 1 | == 1 | pass |
| 1280×720: rounds with the primary action in view at the start (`ux.stream.primary_visible`) | 1 | == 1 | pass |
| Easy: taps or names a perfect player needs (`ux.easy.taps_to_finish`) | 7 | lower is better | pass, new |
| Easy: scripted player's time to the end screen (s) (`ux.easy.seconds_to_finish`) | 2.5 | lower is better | pass, new |
| Medium: taps or names a perfect player needs (`ux.medium.taps_to_finish`) | 5 | lower is better | pass, new |
| Medium: scripted player's time to the end screen (s) (`ux.medium.seconds_to_finish`) | 2.4 | lower is better | pass, new |
| Hard: taps or names a perfect player needs (`ux.hard.taps_to_finish`) | 3.5 | lower is better | pass, new |
| Hard: scripted player's time to the end screen (s) (`ux.hard.seconds_to_finish`) | 2.1 | lower is better | pass, new |

## Findings

### Controls under 24×24 px

- phone, Easy challenge: result: a "Play a new Easy puzzle" 153×18
- phone, Medium challenge: result: a "Play a new Medium puzzle" 172×18
- phone, Hard challenge: result: a "Play a new Hard puzzle" 153×18
- stream, Easy challenge: result: a "Play a new Easy puzzle" 153×18
- stream, Medium challenge: result: a "Play a new Medium puzzle" 172×18
- stream, Hard challenge: result: a "Play a new Hard puzzle" 153×18

### Text under the size floor

- phone, easy free play: start: 9px at dt "Checks"
- phone, medium free play: start: 9px at dt "Misses"
- phone, hard free play: start: 9px at dt "Strokes"
- phone, Easy daily: start: 9px at dt "Checks"
- phone, Easy daily: result: 9px at dt "Check"
- phone, Easy challenge: start: 9px at dt "Checks"
- phone, Easy challenge: result: 9px at dt "Check"
- phone, Medium daily: start: 9px at dt "Misses"
- phone, Medium daily: result: 9px at dt "Miss"
- phone, Medium challenge: start: 9px at dt "Misses"
- phone, Medium challenge: result: 9px at dt "Miss"
- phone, Hard daily: start: 9px at dt "Strokes"
- phone, Hard daily: result: 9px at dt "Strokes"
- phone, Hard challenge: start: 9px at dt "Strokes"
- phone, Hard challenge: result: 9px at dt "Strokes"
- stream, easy free play: start: 11px at dt "Checks"
- stream, medium free play: start: 11px at dt "Misses"
- stream, hard free play: start: 11px at dt "Strokes"
- stream, Easy daily: start: 11px at dt "Checks"
- stream, Easy daily: result: 11px at dt "Check"
- stream, Easy challenge: start: 11px at dt "Checks"
- stream, Easy challenge: result: 11px at dt "Check"
- stream, Medium daily: start: 11px at dt "Misses"
- stream, Medium daily: result: 11px at dt "Miss"
- stream, Medium challenge: start: 11px at dt "Misses"
- and 5 more

### Text below WCAG AA contrast

- phone, Menu: span "|" 1.42:1
- phone, easy free play: start: span "HL" 3.39:1
- phone, easy free play: start: span "MK" 3.39:1
- phone, easy free play: start: span "MG" 3.39:1
- phone, easy free play: start: span "MA" 3.39:1
- phone, medium free play: start: span "AS" 3.39:1
- phone, hard free play: start: span "RM" 3.39:1
- phone, Easy challenge: start: span "FL" 3.39:1
- phone, Easy challenge: start: span "IB" 3.39:1
- phone, Easy challenge: result: span "FL" 3.39:1
- phone, Easy challenge: result: span "IB" 3.39:1
- phone, Medium challenge: start: span "MG" 3.39:1
- phone, Medium challenge: result: span "MG" 3.39:1
- stream, Menu: span "|" 1.42:1
- stream, medium free play: start: span "JS" 3.39:1
- stream, Easy challenge: start: span "FL" 3.39:1
- stream, Easy challenge: start: span "IB" 3.39:1
- stream, Easy challenge: result: span "FL" 3.39:1
- stream, Easy challenge: result: span "IB" 3.39:1
- stream, Medium challenge: start: span "MG" 3.39:1
- stream, Medium challenge: result: span "MG" 3.39:1

