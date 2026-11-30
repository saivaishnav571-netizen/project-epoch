# EPOCH

EPOCH is a vanilla-JavaScript learning adventure for neural networks and practical AI/ML engineering. Explore the Gradient Lab chapters, learn concepts before opening experiments, and progress through the Engineering Guild.

## Run locally

1. Clone this repository.
2. Open `index.html` in a local static web server (for example, `python -m http.server 8000`).
3. Visit `http://localhost:8000`.

No build step or game engine is required. The core learning experience runs in the browser. Lesson scripts are local; lessons do not fetch content from a network service. Optional browser speech uses the Web Speech API when available and falls back to readable captions.

## Learning systems

- Seven interactive Gradient Lab chapters with teach-before-practice checks.
- The Engineering Guild's nine sequential quests, proof notes and one-time rewards.
- NEXUS daily and practice questions with a persistent spaced-revision queue.
- Local progress stored in the browser; existing `epoch.save.v1` saves are retained.

## Accessibility and progression

Keyboard and touch controls are supported. Reduced-motion preferences are respected. There are no lives, forced timers, streak-loss mechanics or negative XP.

## Development checks

```sh
find js tests -type f -name '*.js' -print0 | xargs -0 -n1 node --check
node --test tests/*.test.cjs
```

Browser smoke scripts live in `tests/`. Run the lesson flow at both 1440×900 desktop and 390×844 mobile viewport sizes.

## Learning sources

EPOCH uses public courses and books as curriculum references and writes its own explanations and examples. It is an independent project and is not endorsed by the referenced educators or institutions. See the in-game Credits and Further Learning screen as it is completed.

## Lesson film experience

The narrated tutor pilot uses a continuous scene plan with Dr. Vela on screen, animated concept diagrams, directed camera/focus changes, in-scene dialogue subtitles, prediction pauses and browser speech. It is authored and rendered in vanilla JavaScript/CSS/SVG; it is not a pre-rendered MP4 and does not fetch lesson content from a network. The full curriculum migration is tracked in `ENHANCEMENT_PLAN.md`.

## Current enhancement status

See [ENHANCEMENT_PLAN.md](ENHANCEMENT_PLAN.md) for implemented work, the narrated-player pilot, validation status and remaining production passes.
