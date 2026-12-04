# EPOCH — Frontier art direction

## Experience target
A cozy, hand-crafted pixel-art adventure world that feels like a small indie RPG. The player explores one continuous landscape on foot; the five provinces are places in the world, not buttons in a map menu. Keep the Gradient Lab as the safe home and the Frontier Gate as the physical transition.

## Visual locks
- Camera: fixed-scale top-down / three-quarter 2D view, 640×360 logical canvas, pixelated nearest-neighbour sprite sampling.
- Palette: deep forest greens and blue-greens for the world base; warm amber light on the village and Foundry; luminous teal in the Vision Wilds; indigo stone and cyan water in the Token Archives; muted slate with a furnace-orange focal point at the Model Citadel.
- Silhouette: all trees use a bottom-centre ground anchor; plants, rocks and animals sit on the same ground plane; the player's feet and quest beacons remain readable against the background.
- Lighting: dusk ambience with subtle fireflies, glowing water, warm windows, and low-contrast atmospheric patches. Avoid full-screen flashing and strong blur.
- Texture: layered terrain, worn earth trail, river banks, stone stepping pads, cottages, gears, shrine ruins and citadel rocks. The main route uses a wide, high-contrast three-layer path.

## World layout
1. Origin Village — meadow, cottages, berry bushes, oaks, ferns and small wildlife.
2. Gradient Foundry — copper outcrops, timber-and-copper machinery, warm windows and autumn trees.
3. Vision Wilds — deep forest, moonwillow, pond, mushrooms, fireflies and the old shrine.
4. Token Archives — blue river, bridge, stone columns, ancient arch and luminous shallows.
5. Model Citadel — slate ridges, stone keep, snow-toned pines and a warm forge core.

The authored lantern trail passes near every quest beacon and the return gate. Procedural decoration is seeded, independent of rendering and collision, and is rejected near the trail, quest clearings and spawn. Only tree trunks receive small collision circles; canopy artwork does not imply a wall.

## Asset atlas
`assets/world/nature-atlas.svg` is a transparent 4×4 atlas, 512×512 total, with 128×128 cells. Its crisp-edge vector sprites are anchored bottom-centre and sampled by the Canvas renderer as one texture. Frame IDs and coordinates are recorded in `assets/world/nature-atlas.json`.

## Interaction and readability
- Quest beacons show the existing Save state: available, locked or cleared. They remain attached to the existing lesson IDs and unlock logic.
- The minimap shows the whole trail, all quest markers, frontier folk, the return gate, the player's position and the camera viewport.
- Locked quests remain interactable only to display the existing locked explanation; they never bypass Save checks.
- The return gate and first quest route are kept clear. Decorative objects must not create false collision edges.

## Frontier folk
Three inhabitants keep the route from feeling empty:

- **Pip** — a courier drone by the arrival gate. First meeting explains the lantern trail, the gate and the internship framing.
- **Mira** — a field botanist in the Origin Village meadow. Her conversation is a plain-language gradient and learning-rate lesson.
- **Lumen** — an archivist at the Token Archives. Her conversation explains embeddings and attention through the library metaphor.

Each has a 24×24 portrait in the existing portrait palette and a speaker entry in
`js/dialogue.js`. Conversations are remembered through `Save.hasSeen('npc:<id>')`;
repeat visits are shorter and close with the next unfinished chapter from
`Save.nextUp()`. Positions are authored in `js/npcs.js` and tested clear of the
gate, spawn, quest beacons and solid tree colliders. The world renderer draws
them in the same y-sorted pass as wildlife and the player, with a name, an unread
marker, a soft personal light pool and a nearby ring. The minimap distinguishes
FOLK (teal) from QUEST (amber) and GATE (orange).

## Technical budgets
- One atlas texture for all 16 sprite types.
- The world background and architecture are baked once to an offscreen canvas; only local visible decorations, wildlife and a few ambience effects are drawn each frame.
- Seeded generator validation runs 200 seeds; every quest must sit on the authored connected trail and tree colliders must stay clear of it.
- Camera smoothing uses frame-rate-independent exponential follow and clamps the viewport to world bounds.
- Wildlife uses a small FSM (idle/wander → flee → return); it does not pathfind or chase the player.

## Provenance
The 16-sprite sheet is original SVG artwork hand-authored for EPOCH on 2026-11-29. Sprite proportions, silhouettes and palette were informed by an internally generated concept sheet; the shipped atlas is transparent vector geometry in a crisp-edge pixel-art style. No third-party game assets or artist names are used. This records asset provenance, not a claim of exclusive copyright protection.
