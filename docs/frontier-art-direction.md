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
`assets/world/nature-atlas.png` is a 4×4 atlas, 512×512 total, 128×128 cells. Each cell contains a 64×64 transparent source sprite centered in its 128×128 cell and anchored bottom-centre. Sampling is nearest-neighbour. Frame coordinates are recorded in `assets/world/nature-atlas.json`.

## Interaction and readability
- Quest beacons show the existing Save state: available, locked or cleared. They remain attached to the existing lesson IDs and unlock logic.
- The minimap shows the whole trail, all quest markers, the return gate, the player's position and the camera viewport.
- Locked quests remain interactable only to display the existing locked explanation; they never bypass Save checks.
- The return gate and first quest route are kept clear. Decorative objects must not create false collision edges.

## Technical budgets
- One atlas texture for all 16 sprite types.
- The world background and architecture are baked once to an offscreen canvas; only local visible decorations, wildlife and a few ambience effects are drawn each frame.
- Seeded generator validation runs 200 seeds; every quest must sit on the authored connected trail and tree colliders must stay clear of it.
- Camera smoothing uses frame-rate-independent exponential follow and clamps the viewport to world bounds.
- Wildlife uses a small FSM (idle/wander → flee → return); it does not pathfind or chase the player.

## Provenance
The 16-sprite sheet was generated on 2026-11-29 with OpenAI image generation from an original prompt describing fantasy pixel-art flora and fauna, without naming or imitating a specific game or living artist. The atlas was sliced, normalized to a shared bottom-centre anchor and packed into a single texture. OpenAI's Terms of Use effective 2026-01-01 state that, as between the user and OpenAI and to the extent permitted by law, the user owns Output; they also note that outputs may not be unique. See https://openai.com/policies/terms-of-use/. This record is not a guarantee of copyright exclusivity or clearance in every jurisdiction.
