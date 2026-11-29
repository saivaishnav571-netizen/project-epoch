# EPOCH — Game Feel & Exam-Ready Learning Upgrade

**Status:** Implemented on `feat/epoch-game-feel-upgrade`; draft PR #1 is open against `master`.

## Design goals

EPOCH should feel like a cozy research adventure while helping players retrieve and explain deep-learning concepts. Rewards are tied to learning actions, not time spent, login frequency, or fear of losing a streak.

1. Preserve the original Gradient Lab pixel-art identity and all seven interactive chapters.
2. Make successful actions feel immediate and readable through sound, motion, particles and clear language.
3. Turn mistakes into useful revision data rather than punishments.
4. Keep the game usable with keyboard, touch, reduced-motion preferences and existing local saves.

## Implemented

### 1. Research feedback director

- `js/game-feel.js` coordinates objective confirmations, short research-flow combos, failure recovery and chapter breakthroughs.
- Three closely spaced objective completions progress through CLEAN, FLOW and RESEARCH STREAK callouts.
- Chapter completion uses one coordinated breakthrough and badge reveal rather than stacking multiple large effects.
- `js/audio.js` adds a research milestone cue; `js/vfx.js` adds a dedicated breakthrough particle effect.
- `css/style.css` adds tactile button states, focus rings, responsive polish and reduced-motion behavior.

### 2. NEXUS Trials

- New `js/trials.js` adds a 36-question exam bank spanning neurons, optimization, backpropagation, data/generalization, convolution, attention and training/deployment.
- The daily five-question set is deterministic for a player's local calendar date and always mixes three concept checks with two applied case files.
- Each answer immediately reveals the correct choice and a concise explanation.
- A first daily clear awards 4 XP per correct answer (maximum 20 XP). Replays are unlimited practice and cannot farm the daily reward.
- No timer, lives, streak loss or negative XP is used.
- The NEXUS panel is available from the HUD or with the `T` key.

### 3. Persistent mistake review

- Missed concepts are stored in the existing local save.
- Practice rounds can add new mistakes and a later correct answer can clear a concept from the review queue.
- Players can also self-mark a concept as understood after reading its explanation.
- Review records, daily clear records, best score and attempts survive refreshes.
- Existing v1 saves receive default trial fields on load; no reset is required.

### 4. Pixel interaction

- Walk close to Pixel and press `E` to pet her.
- Pixel reacts with a purr, a small visual response and occasional milestone messages.
- Affection count is saved as a cosmetic stat and never grants XP.

### 5. Progression and quality

- Passive daily-login XP is removed. XP is earned by completing experiments and the first daily NEXUS clear.
- The streak flame is removed from the HUD; returning to the lab is welcoming, not a penalty loop.
- `.github/workflows/quality.yml` syntax-checks JavaScript and runs save/progression regression tests.
- `tests/save-trials.test.cjs` covers daily reward idempotency, XP bounds, mistake review, legacy-save defaults and Pixel affection.
- `tests/game-feel.smoke.js` provides additional browser-console checks for the loaded feedback systems, 36-question NEXUS bank, eight applied cases, daily 3+2 mix and responsive overlay layout.

## Controls

| Action | Control |
|---|---|
| Walk | WASD / arrow keys |
| Use a station | E / Enter / Space while near a station |
| Pet Pixel | E while near Pixel |
| Open notebook | N |
| Open library | L |
| Open NEXUS Trials | T |
| Dismiss active NEXUS panel | Escape |
| Select NEXUS answer | Click or keys 1–4 |
| Advance NEXUS question | Next button / Enter |

## Validation status

- GitHub Actions has passed the JavaScript syntax check and save/progression tests on the feature branch.
- GitHub Actions passed on the latest feature-branch commit (syntax check + all 6 save/progression tests).
- Headless Chromium interaction QA passed at 1440×900 and 390×844: boot, first chapter open/close, NEXUS HUD + `T` shortcut, answer feedback, daily first-clear reward, mistake review, Pixel proximity/first pet with saved affection, and no page/console errors.
- The mobile NEXUS layout was corrected after QA found horizontal overflow; the overlay now stacks its header and content vertically. The browser smoke script asserts this layout contract.
- A human visual playtest on real desktop/mobile devices is still outstanding; headless checks are not a substitute for that final visual pass.

## Next production passes

1. Complete a human visual playtest on real desktop and mobile devices; additionally verify all seven lesson flows and Pixel proximity.
2. Expand NEXUS with scenario-based questions that require calculations and interpreting model behavior, not only definitions.
3. Add true spaced-repetition scheduling (due dates and interval growth) after collecting enough review history to tune it responsibly.
4. Add optional multi-stage chapter trials that combine existing interactive labs into a final mastery encounter.
5. Add more character moments and environmental animation only after the gameplay and accessibility checks remain green.

## Non-goals

- No login-only XP, punitive streaks, paywalls, artificial lives or forced timers.
- No network leaderboard or analytics collection without a separate privacy and security design.
- No replacement of the current vanilla JavaScript architecture with a new engine.
- No claim of production readiness until manual browser testing is completed.
