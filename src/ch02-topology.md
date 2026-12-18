# Chapter 2: Two Targets, One Core — The Dual-Engine Topology

*The World Above* is one simulation with several front ends. The simulation is plain TypeScript. It knows nothing about the engine that draws it.

There is one copy of that simulation, in `scripts/core/` of the Horizon repository. Until 5 December the core lived in the Three.js repository, and a sync script copied it across. The copy and the script are gone. The Three.js repository now imports the core from a Horizon checkout beside it.

## 2.1 System Diagram

```text
+==========================================================================+
|  world-above-horizon   (the game)                                        |
|                                                                          |
|  +--------------------------------------------------------------------+  |
|  | SHARED CORE   scripts/core/   72 files, 44,432 lines               |  |
|  | movement, animation, camera, levels, scenes, bots                  |  |
|  +---------------------------------+----------------------------------+  |
|                                    | imported by                         |
|  +---------------------------------v----------------------------------+  |
|  | HORIZON HOST   68 files, 12,817 lines                              |  |
|  | WorldAboveHost.ts, host/ (HUD, sound, effects), look/ (models)     |  |
|  +---------------------------------+----------------------------------+  |
|                                    | calls the 'meta/worlds' API         |
+====================================|=====================================+
               +---------------------+---------------------+
               v                                           v
   +-----------------------+               +-------------------------------+
   | Meta Horizon          |               | BRIDGE   src/bridge/          |
   | on the player's phone |               | the same scripts in a browser |
   +-----------------------+               | or in Node.js                 |
                                           +-------------------------------+

+==========================================================================+
|  world-above-3js   (the shell; reads the checkout above)                 |
|                                                                          |
|  index.html  bridge        runs host + core        12 files   3,407      |
|  old.html    old app       runs core only          16 files  13,153      |
|  sim.html    simulator     runs core only           7 files   3,493      |
|  scripts/    checks, asset bake, videos           173 files  38,703      |
+==========================================================================+
```

## 2.2 The Front Ends

1. **Meta Horizon.** The contest target. `scripts/WorldAboveHost.ts` runs as a component on the player's device. Chapter 3 covers it.
2. **The bridge (`index.html`, `src/bridge/`).** A Three.js implementation of the part of `meta/worlds` that the game uses. It reads the scene from `space.hstf`, the models from `.usda` files and the interface from the same XAML files. Then it runs the Horizon scripts unchanged.
3. **The old app (`old.html`, `src/main.ts` and `src/three/`).** The first Three.js game. It imports the core but not the Horizon host, so it has its own input, sound and rendering. It is now a reference and a tuning tool, and a normal build leaves it out. Its renderer is still in use: the asset bake turns its scene into `.usda` files for Horizon, and the simulator draws with it.
4. **The simulator (`sim.html`, `src/sim/`).** A page for level design. It plays back a recorded bot run of Level 1 with a 2D map and a 3D view.

## 2.3 How the Shell Finds the Core

There is no package and no git submodule. The build resolves two names:

| Import | Resolves to | Set in |
|---|---|---|
| `@horizon/scripts/core/...` | the Horizon checkout beside the shell | `vite.config.ts`, `tsconfig.json` |
| `meta/worlds` | `src/bridge/meta-worlds.ts` | `vite.config.ts`, `tsconfig.json` |

The second line is what lets the host run outside Horizon. The host asks for Meta's module and gets the bridge's version.

A list in `scripts/horizon-scope.mjs` names the Horizon files that the shell may load. The Horizon repository also holds about 250 script files that come with a Studio project (`scripts/Actor/`, `scripts/Camera/`, `scripts/gas/` and others). The game's scripts do not import them, and the web build stops with an error if one gets in.

The bridge also says what it fakes. If a file or setting that the game needs is missing from the Studio project, `src/bridge/standins.ts` supplies a stand-in and the page shows a line about it in red.

## 2.4 Sizes

| Layer | Location | Files | Lines | Largest file |
|---|---|---:|---:|---|
| **Core** | `scripts/core/` (Horizon) | 72 | **44,432** | `movement.ts` (10,268) |
| **Horizon host** | `WorldAboveHost.ts`, `host/`, `look/`, `studio/` | 68 | **12,817** | `WorldAboveHost.ts` (3,199) |
| **Bridge** | `src/bridge/` (shell) | 12 | **3,407** | `world.ts` (1,313) |
| **Old app** | `src/main.ts`, `src/three/` (shell) | 16 | **13,153** | `tuner.ts` (1,757) |
| **Simulator** | `src/sim/` (shell) | 7 | **3,493** | `viewport2d.ts` (1,514) |
| **Tools and checks** | `scripts/*.mjs` (shell) | 173 | **38,703** | `verify-e2e.mjs` (1,008) |

The table counts TypeScript files in the first five rows and leaves out CSS, HTML and XAML.

Two things stand out. Three core files, `movement.ts`, `procAnim.ts` and `camera.ts`, hold about 42% of the core. And the tools are nearly as large as the core itself.

## 2.5 What the Split Bought, and What It Cost

The core imports nothing outside its own folder. It does not touch Three.js, the page or `meta/worlds`. This gives the project three things:

* A bot can play a whole chapter in Node.js, with no graphics.
* The browser and Horizon run the same movement code, not two ports of it.
* The core can serve as a written specification for the Unreal version.

It also has costs:

* **Effects are drawn twice.** The Horizon host and the old app each have their own code for the target marker, jump pads, trails, foes and boss. They can drift apart.
* **The bridge is an approximation.** Its source marks several points as guesses, such as exposure, bloom and text layout. A pass in the bridge is not a pass in Horizon.
* **The two repositories must match.** A change to both must land as a pair, so the project needed its own land script.

For Unreal, keep the first decision and drop the rest. Keep simulation apart from presentation. Do not carry over the bridge, the bake or the second renderer, because one engine will do all three jobs.
