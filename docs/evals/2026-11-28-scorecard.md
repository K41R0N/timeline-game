# Eval scorecard, 2026-11-28

Commit `0698c09`. 51 metrics, 0 failing. Produced by `npm run eval`; gates and directions are defined in `src/lib/evals/gameplay.ts` and `evals/ux.eval.ts`, tolerances in `evals/baseline.json`.

| Metric | Value | Gate or direction | Status |
|---|---|---|---|
| Problems the daily health checks find (`daily.problems`) | 0 | == 0 | pass |
| Hard dailies whose par and narrowest step fit their band (`hard.daily_band_fit`) | 1 | == 1 | pass |
| Hard free-play pairs that fit their band (`hard.deals_fit_band`) | 1 | == 1 | pass |
| Hard free-play pair choice, 95th percentile (ms) (`hard.deal_ms_p95`) | 13 | <= 500 | pass |
| Hard targets: median language editions (`hard.target_fame_median`) | 177 | higher is better | pass |
| Hard dailies whose first target was born before 1500 (`hard.early_share`) | 0.676 | higher is better | pass |
| Easy free-play deals that are valid puzzles (`easy.deals_valid`) | 1 | == 1 | pass |
| Easy free-play deals that found no puzzle (`easy.deals_failed`) | 0 | == 0 | pass |
| Easy free-play deal time, 95th percentile (ms) (`easy.deal_ms_p95`) | 4 | <= 500 | pass |
| Easy dailies: most chain appearances of one person in 30 days (`easy.max_chain_repeats_30_days`) | 2 | <= 2 | pass |
| Easy dailies: most appearances of one person in 30 days, as target, chain or decoy (`easy.max_any_repeats_30_days`) | 5 | lower is better | pass |
| Easy targets: median language editions (`easy.target_fame_median`) | 182 | higher is better | pass |
| Easy chain people: median language editions (`easy.chain_fame_median`) | 169 | higher is better | pass |
| Easy puzzles whose first target was born before 1500 (`easy.early_share`) | 0.175 | higher is better | pass |
| Medium free-play deals that are valid puzzles (`medium.deals_valid`) | 1 | == 1 | pass |
| Medium free-play deals that found no puzzle (`medium.deals_failed`) | 0 | == 0 | pass |
| Medium free-play deal time, 95th percentile (ms) (`medium.deal_ms_p95`) | 29 | <= 500 | pass |
| Medium dailies: most chain appearances of one person in 30 days (`medium.max_chain_repeats_30_days`) | 2 | <= 2 | pass |
| Medium dailies: most appearances of one person in 30 days, as target, chain or decoy (`medium.max_any_repeats_30_days`) | 3 | lower is better | pass |
| Medium targets: median language editions (`medium.target_fame_median`) | 179 | higher is better | pass |
| Medium chain people: median language editions (`medium.chain_fame_median`) | 105 | higher is better | pass |
| Medium puzzles whose first target was born before 1500 (`medium.early_share`) | 0.286 | higher is better | pass |
| Scripted rounds played to the end screen (`ux.rounds_completed`) | 1 | == 1 | pass |
| Audited screens (menu, archive, free play) that loaded (`ux.screens_loaded`) | 1 | == 1 | pass |
| Console errors across every run (`ux.console_errors`) | 0 | == 0 | pass |
| Shared text equal to the expected result and link (`ux.share_text_correct`) | 1 | == 1 | pass |
| Rounds that dealt exactly the puzzle their link names (`ux.challenge_fidelity`) | 1 | == 1 | pass |
| Preview images served as 1200×630 PNG (`ux.preview_cards`) | 1 | == 1 | pass |
| Broken challenge links that show the not-found page (`ux.unreadable_links`) | 1 | == 1 | pass |
| Phone: widest horizontal overflow (px) (`ux.phone.overflow_px`) | 0 | == 0 | pass |
| Phone: controls smaller than 24×24 px (`ux.phone.small_targets`) | 0 | == 0 | pass |
| Phone: controls at least 44 px both ways (`ux.phone.targets_44_share`) | 0.868 | higher is better | pass, improved from 0.864 |
| Phone: smallest visible text (px) (`ux.phone.min_text_px`) | 12 | >= 12 | pass |
| Phone: text below WCAG AA contrast (`ux.phone.contrast_failures`) | 0 | == 0 | pass |
| Phone: rounds showing their rule on the first screen (`ux.phone.rule_visible`) | 1 | == 1 | pass |
| Phone: text cut off with an ellipsis (`ux.phone.truncated_text`) | 3 | lower is better | pass |
| Phone: rounds with the primary action in view at the start (`ux.phone.primary_visible`) | 1 | == 1 | pass |
| 1280×720: widest horizontal overflow (px) (`ux.stream.overflow_px`) | 0 | == 0 | pass |
| 1280×720: controls smaller than 24×24 px (`ux.stream.small_targets`) | 0 | == 0 | pass |
| 1280×720: controls at least 44 px both ways (`ux.stream.targets_44_share`) | 0.94 | higher is better | pass, improved from 0.938 |
| 1280×720: smallest visible text (px) (`ux.stream.min_text_px`) | 14 | >= 14 | pass |
| 1280×720: text below WCAG AA contrast (`ux.stream.contrast_failures`) | 0 | == 0 | pass |
| 1280×720: rounds showing their rule on the first screen (`ux.stream.rule_visible`) | 1 | == 1 | pass |
| 1280×720: text cut off with an ellipsis (`ux.stream.truncated_text`) | 0 | lower is better | pass |
| 1280×720: rounds with the primary action in view at the start (`ux.stream.primary_visible`) | 1 | == 1 | pass |
| Easy: taps or names a perfect player needs (`ux.easy.taps_to_finish`) | 8 | reported | pass |
| Easy: scripted player's time to the end screen (s) (`ux.easy.seconds_to_finish`) | 2.5 | reported | pass |
| Medium: taps or names a perfect player needs (`ux.medium.taps_to_finish`) | 5 | reported | pass |
| Medium: scripted player's time to the end screen (s) (`ux.medium.seconds_to_finish`) | 2.3 | reported | pass |
| Hard: taps or names a perfect player needs (`ux.hard.taps_to_finish`) | 4.5 | reported | pass |
| Hard: scripted player's time to the end screen (s) (`ux.hard.seconds_to_finish`) | 2.1 | reported | pass |

## Findings

### Text cut off

- phone, medium free play: start: div "medium · Free play" shows 86%
- phone, Hard challenge: start: div "hard · Challenge" shows 69%
- phone, Hard challenge: result: div "hard · Challenge" shows 69%

