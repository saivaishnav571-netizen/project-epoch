# EPOCH — Game Feel & Exam-Ready Learning Upgrade

**Status:** Frontier overworld and Engineering Guild merged into `master` via PR #1. NEXUS spaced-repetition improvements are in progress on `feat/nexus-spaced-repetition`.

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

### 2. Teach-before-test learning system

- New `js/learning-coach.js` adds a chapter-specific animated visual walkthrough for all seven chapters: neuron signal flow, loss landscape, forward/backward gradient flow, train-vs-validation curves, sliding convolution kernel, attention weighting and a multi-layer network.
- Each walkthrough has three guided explanation beats with play/pause, next, previous and replay controls; animations respect reduced-motion preferences.
- Every chapter ends its concept section with a short four-option knowledge check and an explanation for the correct answer.
- A correct answer unlocks the practical workbench. The lab and debrief tabs cannot be opened before the learning check is passed; wrong answers can be retried with an explanation.
- The visual coach is mounted in its own container so existing concept-slide navigation remains intact; playback is stopped when leaving the concept stage and when the lesson closes.

### 3. NEXUS Trials

- New `js/trials.js` adds a 36-question exam bank spanning neurons, optimization, backpropagation, data/generalization, convolution, attention and training/deployment.
- The daily five-question set is deterministic for a player's local calendar date and always mixes three concept checks with two applied case files.
- Each answer immediately reveals the correct choice and a concise explanation.
- A first daily clear awards 4 XP per correct answer (maximum 20 XP). Replays are unlimited practice and cannot farm the daily reward.
- No timer, lives, streak loss or negative XP is used.
- The NEXUS panel is available from the HUD or with the `T` key.

### 4. Persistent mistake review

- Missed concepts are stored in the existing local save.
- Practice rounds can add new mistakes and a later correct answer can clear a concept from the review queue.
- Players can also self-mark a concept as understood after reading its explanation.
- Review records, daily clear records, best score and attempts survive refreshes.
- Existing v1 saves receive default trial fields on load; no reset is required.

### 5. Pixel interaction

- Walk close to Pixel and press `E` to pet her.
- Pixel reacts with a purr, a small visual response and occasional milestone messages.
- Affection count is saved as a cosmetic stat and never grants XP.

### 6. Progression and quality

- Passive daily-login XP is removed. XP is earned by completing experiments and the first daily NEXUS clear.
- The streak flame is removed from the HUD; returning to the lab is welcoming, not a penalty loop.
- `.github/workflows/quality.yml` syntax-checks JavaScript and runs save/progression regression tests.
- `tests/save-trials.test.cjs` covers daily reward idempotency, XP bounds, mistake review, legacy-save defaults and Pixel affection.
- `tests/game-feel.smoke.js` provides browser-console checks for feedback systems, all seven teaching walkthroughs/checkpoints, the 36-question NEXUS bank, eight applied cases, daily 3+2 mix and responsive overlay layout.
- `tests/learning-coach.smoke.js` opens every chapter at desktop and mobile sizes, verifies the visual lesson and quiz, confirms practical stages stay locked until the correct answer, and verifies the workbench unlocks afterward.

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


## 7. The Frontier overworld and AI/ML Engineer guild

- The start flow now opens a dedicated overworld before the Gradient Lab. The player sees five named provinces connected by an animated route, region states, landmarks and overall core-lab progress.
- Five mentor NPCs (Dr. Vela, Ada, Lin, Noor and the Forgekeeper) offer dialogue with directions, explanations and the next recommended learning area.
- The active quest board reads the player's saved progression and shows the next chapter, its next incomplete objective and its XP/badge reward.
- Province unlocks follow the existing chapter sequence. Cleared regions receive a visual completion state; the World shortcut (M) lets players return to the map from the lab.
- The map is responsive and honors reduced-motion preferences.
- The Engineering Guild now contains nine playable quests: Python/math, data engineering, classical ML, evaluation/responsible AI, PyTorch, computer vision, transformers/LLMs, RAG/agents and deployment/MLOps.
- Every guild quest teaches three short concept beats before unlocking its boss encounter. Correct answers unlock a required proof-of-skill note, optional project URL, one-time XP reward and named badge. Quests unlock sequentially; cleared quests can be reviewed without farming XP.
- Guild progress and evidence notes persist locally. The existing full progress reset also clears Guild records. Evidence notes are self-reported; external project links are not automatically verified, and the game does not issue a professional certification.


### Frontier browser validation (2026-11-29)
- All JavaScript syntax checks passed after the overworld addition.
- All 10 Node regression tests passed: the original six save/progression tests plus four world/curriculum checks.
- Headless Chromium passed at 1440×900 and 390×844: world entry, five provinces, five mentor NPCs, nine curriculum cards, NPC dialogue, return-to-world shortcut, entry to the Gradient Lab, and all seven existing teach-before-test chapter flows.
- No browser page errors or console errors were observed in those tested flows; the world and page widths matched the viewport at both sizes.
- The nine Guild stages are now playable teach-before-boss quests with sequential unlocks, one-time XP/badges and saved proof notes. The next major milestone is deeper, executable coding labs and automatic evaluation of submitted project artifacts.

- Full guild browser simulation passed on desktop and mobile: all nine quests completed in order, boss challenges stayed locked until all three teaching beats were completed, 1,080 XP was awarded exactly once, the next quest unlocked, proof notes persisted, and full progress reset cleared guild records.


## 8. NEXUS spaced-repetition scheduling (next production pass)

- Review mistakes now carry due dates, recall repetitions and interval lengths rather than disappearing permanently after one correct answer.
- Correct recall grows intervals through 1, 3, 7, 14 and 30 days. A missed review resets the interval and schedules another attempt for the next day.
- The review queue only presents concepts that are due; the landing screen reports the next scheduled review when nothing is due.
- Correct answers in daily and practice rounds advance an existing review item's interval; incorrect answers return it to the due queue immediately.
- Existing saved mistakes without scheduling metadata remain due immediately and migrate naturally when reviewed.
- Automated tests cover due filtering, interval growth, retry resets and persistence-compatible legacy defaults.


## 9. Narrated tutor player — pilot in progress

- Added `js/lesson-player.js`, a data-driven lesson player layered over the existing `LearningCoach.mount` contract. Existing chapter players remain the fallback while the pilot is reviewed.
- The pilot adds ten-beat scripts for backpropagation and learning rate, including intuition, visual focus actions, worked values, formula/code mapping, prediction pauses, glossary terms and alternate analogies.
- Dr. Vela's player supports play/pause, previous/next, replay, 0.75×/1×/1.25× rate, captions, transcript, voice selection and mute. When Web Speech is unavailable, the player remains usable in captions-only mode.
- The backpropagation chapter now requires both pilot knowledge checks before the existing practical workbench unlocks. No save schema or XP behavior was changed.
- Added schema/timeline/speed/narration fallback tests and expanded the browser smoke test for the two-part pilot.
- This is a deliberately limited pilot. The remaining five chapter scripts, all nine Guild quest conversions, NEXUS calculation expansion, credits screen and final README/plan polish are not yet complete.
- Review and verify the pilot at 1440×900 and 390×844 before migrating the remaining lessons. Headless browser and human device checks are still required; do not infer that they passed from the Node tests alone.


## 10. Continuous tutor-film direction — pilot

- Reviewed the public Lemo-Opuscar agent, director and technique guides. Adapted its transferable film-direction concepts: a clear narrative arc, shot/camera grammar, scene action, narrated dialogue, subtitle placement, held prediction pauses and sound cue direction. No Lemo-Opuscar renderer, third-party engine, TTS stack, media assets or source scripts were copied into EPOCH.
- Added original scene direction for both narrated pilot lessons: scene ranges, camera language, focus targets, Dr. Vela dialogue, stage action and cue intent.
- Dr. Vela now appears inside the SVG lesson frame as a lightweight CSS/SVG-style illustrated mentor; scene subtitles and scene identifiers appear over the continuous visual. Speech includes directed tutor lines plus the beat explanation.
- The scene plan covers all ten beats for backpropagation and learning rate. This is an in-browser continuously directed animation experience, not a pre-rendered MP4. It continues to use browser speech and local lesson data only.
- Automated schema, timeline, narration fallback and film-scene coverage checks were extended. Manual visual QA on desktop/mobile and assistive technologies is still required.
- Do not migrate the rest of the curriculum until this pilot has been visually reviewed for tutor scale, legibility, scene continuity and mobile framing.

### Lemo-Opuscar technique reference

- https://github.com/lemomo-ai/lemo-opuscar
- https://github.com/lemomo-ai/lemo-opuscar/blob/main/AGENTS.md
- https://github.com/lemomo-ai/lemo-opuscar/blob/main/DIRECTOR.md
- https://github.com/lemomo-ai/lemo-opuscar/blob/main/TECHNIQUE.md

The reference project's code and assets remain separate; EPOCH uses original lesson scripts, characters and animations.
