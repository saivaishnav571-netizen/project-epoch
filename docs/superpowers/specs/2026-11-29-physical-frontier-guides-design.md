# Physical Frontier Guides — Design

## Intent
Make the explorable EPOCH Frontier easier to understand by placing its existing mentors inside the world as approachable, visible NPCs. Add NOVA as a small companion that reinforces direction without interrupting exploration.

## Goals
- Place Dr. Vela, Ada, Lin, Noor, and The Forgekeeper in their corresponding regions.
- Render each guide as a readable pixel-art character with a name/guide marker and minimap pin.
- Let the player approach a guide and press E to open contextual dialogue.
- Dialogue should point to the active chapter or next available quest, reflect completed progress, and avoid suggesting locked quests as available.
- Add NOVA as a subtle follower that stays near the player and gives occasional, non-blocking hints.
- Keep controls, quests, XP, save data, and current world map intact.

## Non-goals
- No new game engine, dependency, or external asset requirement.
- No replacement of the existing world-map mentor cards or quest progression.
- No automatic teleporting, forced tutorials, or frequent interruptive popups.

## Architecture and decisions
- Extend the existing FrontierWorld data module with authored guide locations and guidance metadata.
- Extend FrontierRenderer to depth-sort guides with terrain, animals, quest beacons, and the player; draw guide pins on the minimap.
- Extend Hub interaction to select the nearest guide, handle E, and play dialogue through the existing Dialogue.play system.
- Use the existing Save, Guild, and chapter state as the source of truth for contextual next steps; do not create a parallel progression store.
- Implement NOVA as a lightweight world-space companion with damped follow movement and a restrained hint cooldown.
- Preserve existing movement, collision, gate, and quest interactions. When targets overlap, prioritize the nearest valid interaction and show a clear prompt.

## Acceptance criteria
- All five named guides appear in their intended biomes and can be approached/interacted with.
- Dialogue identifies the active next step accurately as chapters and guild quests are completed.
- Guide locations are visible on the minimap and do not obscure quest/gate markers.
- NOVA follows without blocking movement or triggering dialogue overlays.
- Existing world, lesson, gate, and save behavior remains unchanged.
- Automated tests cover guide data, rendering/minimap wiring, interactions, contextual progression, and companion behavior.
