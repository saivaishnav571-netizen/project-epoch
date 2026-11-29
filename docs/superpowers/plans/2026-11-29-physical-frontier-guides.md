# Physical Frontier Guides Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add five physical, progression-aware mentors and a subtle NOVA companion to the EPOCH Frontier.

**Architecture:** Author guide data in FrontierWorld, render guides and minimap pins in FrontierRenderer, and handle interactions/dialogue/follow behavior in Hub using existing game state and Dialogue. Keep the existing world, quest, save, and UI systems.

**Tech Stack:** Vanilla JavaScript, Canvas 2D, Node.js built-in test runner, existing Dialogue/Save/Guild APIs.

**Spec:** docs/superpowers/specs/2026-11-29-physical-frontier-guides-design.md

## Global Constraints

- No new engine, dependencies, or external asset requirement.
- Preserve existing quest progression, XP rewards, save data, gate behavior, and world-map mentor cards.
- Guides use the existing E interaction and Dialogue.play flow.
- Contextual guidance reads existing Save, Guild, and CHAPTER state; do not add a second progression store.
- Companion movement must not collide with or block the player.

## Review Focus

- A player near both a guide and a quest beacon must interact with the nearest valid target; existing gate interaction remains highest priority when in range.
- Guides and the companion remain within world bounds and never cause a runtime exception if optional progression APIs are unavailable.
- Completed chapters and guild quests must not be recommended again as the next task.
- Minimap guide pins must remain distinguishable from quest, player, and gate markers at mobile canvas scale.
- NOVA must not pop up dialogue repeatedly or interrupt lesson/dialogue overlays.

---

### Task 1: Authored guide data and tests

**Files:**
- Modify: `js/frontier-world.js`
- Create: `tests/frontier-guides.test.cjs`

**Interfaces:**
- Produce `FrontierWorld.GUIDES`, an array of five records with stable `id`, `name`, `role`, `region`, `x`, `y`, and `accent` fields.
- Produce `FrontierWorld.createCompanion()`, returning independent NOVA state with position, target, and hint cooldown fields.

- [ ] **Step 1: Write failing tests** for the five named guides, correct region membership, in-bounds positions, distinct stable IDs, and fresh companion state.
- [ ] **Step 2: Run** `node --test tests/frontier-guides.test.cjs`; confirm the new API assertions fail.
- [ ] **Step 3: Implement** guide records near each existing biome/quest cluster while keeping clear of the main trail and quest interaction radii. Export GUIDES and createCompanion from FrontierWorld.
- [ ] **Step 4: Run** `node --test tests/frontier-guides.test.cjs`; expect PASS.

### Task 2: Guide and companion world rendering

**Files:**
- Modify: `js/frontier-renderer.js`
- Modify: `tests/frontier-guides.test.cjs`

**Interfaces:**
- Extend `FrontierRenderer.draw(c,t,player,camera,layout,save,drawPlayer,companion,nearGuideId)` with optional guide/companion arguments.
- Extend `FrontierRenderer.drawMinimap(c,player,camera,save)` to render GUIDE pins from FrontierWorld.GUIDES.

- [ ] **Step 1: Add failing source-level tests** for guide draw calls, depth sorting, NOVA rendering, and minimap guide pins.
- [ ] **Step 2: Run** `node --test tests/frontier-guides.test.cjs`; confirm renderer assertions fail.
- [ ] **Step 3: Implement** small original pixel-art silhouettes using Canvas primitives (distinct accents/accessories per mentor), nameplates and a subtle nearby interaction marker. Add NOVA as a small glowing sprite. Include guides/companion in the y-sorted world actor list; include guide pins in the minimap.
- [ ] **Step 4: Run** `node --test tests/frontier-guides.test.cjs`; expect PASS.

### Task 3: Contextual guide interactions and NOVA behavior

**Files:**
- Modify: `js/hub.js`
- Modify: `tests/frontier-guides.test.cjs`

**Interfaces:**
- Add nearest-guide selection with a 46-world-unit interaction radius.
- Add a contextual dialogue builder that reads current CHAPTER, Save, and Guild state and sends lines to `Dialogue.play(lines)`.
- Add companion update state in the world frame loop; pass it to FrontierRenderer.

- [ ] **Step 1: Add failing tests** for E-to-talk, nearest guide selection, contextual next chapter/next guild quest copy, gate priority, companion follow bounds, and hint cooldown/overlay blocking.
- [ ] **Step 2: Run** `node --test tests/frontier-guides.test.cjs`; confirm Hub integration assertions fail.
- [ ] **Step 3: Implement** guide interaction after the return-gate check and before quest activation. Use the existing dialogue system; use existing chapter/guild progression only. Update NOVA with damped follow movement, keep it behind/near the player, and allow at most a brief contextual hint after entering the Frontier or reaching a new region, with a conservative cooldown.
- [ ] **Step 4: Run** `node --test tests/frontier-guides.test.cjs`; expect PASS.

### Task 4: UI prompts, regression coverage, and verification

**Files:**
- Modify: `js/hub.js`
- Modify: `css/style.css` only if a DOM hint style is needed
- Modify: `tests/world-map.test.cjs`
- Modify: `tests/frontier-guides.test.cjs`

- [ ] **Step 1: Add failing regression assertions** that existing gate/quest controls remain wired and the new guide prompt and minimap legend are present.
- [ ] **Step 2: Run** `node --test tests/world-map.test.cjs tests/frontier-guides.test.cjs`; confirm only new assertions fail.
- [ ] **Step 3: Implement** concise contextual prompt text (for example, TALK · DR. VELA) and update the minimap legend. Ensure prompts are responsive and do not obscure the map or existing HUD.
- [ ] **Step 4: Run** `node --test tests/*.test.cjs` and any repository-provided checks discovered in README/workflow files. Inspect changed files and verify the branch diff.
- [ ] **Step 5: Commit** the implementation in focused commits with descriptive feat/test messages.
