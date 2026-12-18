# Appendix A: Codebase Inventory and Migration Matrix

This appendix lists the TypeScript source by group, as measured on 18 December 2026 (`world-above-horizon` at `c256470`, `world-above-3js` at `0c3d1e0`). Each group has a planned replacement in Unreal Engine 5.9. Lines include comments and blanks. Small files are grouped, and each table adds up to its total.

The Unreal column names kinds of systems, not finished classes. Chapters 10 and 11 give the detail.

## A.1 Shared Core (`scripts/core/`: 72 files, 44,432 lines)

| Files | Count | Lines | What it does today | Unreal 5.9 replacement | Action |
|---|---:|---:|---|---|---|
| `movement.ts` | 1 | 10,268 | Character controller with 37 move verbs, plus the logic for foes, pads, rails and cubes | Mover: walking, falling, sliding, wall, ledge, pipe, rail and maglev modes, with layered moves; real actors for the rest | **Split and rewrite** |
| `procAnim.ts`, `pipePose.ts` | 2 | 5,336 | 19-joint poses, springs, blending, two-bone IK | A C++ port for the base pose, with Control Rig for contacts; Motion Matching where clips look better | **Port, then test clips** |
| `camera.ts` | 1 | 3,082 | Automatic camera, control basis, Kite's flight | Camera component and a control-basis tracker | **Port the rules** |
| `halfPipe.ts` | 1 | 1,195 | Pipe shapes and skating on them | Spline actors and a skating mode | **Port the math** |
| `planet.ts`, `sphere.ts` | 2 | 1,430 | Running on a sphere with its own gravity; boss spheres | Mover with custom gravity; boss actor | **Port the rules** |
| `chase.ts`, `bossBolts.ts`, `boss.ts`, `fieldFence.ts`, `lodestone.ts`, `mineBridge.ts`, `intake.ts` | 7 | 2,290 | Chases, boss missiles and magnetic hazards | Actors with their own components | **Rewrite as actors** |
| `magnetLines.ts` | 1 | 141 | Shape of the magnet's field lines | Niagara ribbons | **Replace** |
| `level.ts`, `b002Data.ts` | 2 | 1,007 | Collision queries, and the B002 test level | Chaos queries and physical materials; a test map | **Delete or replace** |
| `courseLevel.ts` | 1 | 2,153 | Chapter 2 as code | A map with spline pipes, rails and camera volumes | **Rebuild in the editor** |
| `courseArchitecture.ts`, `dressingColliders.ts`, `industrialDetail.ts` | 3 | 1,385 | Chapter 2's buildings and dressing | Modular meshes, PCG and mesh collision | **Rebuild as an art kit** |
| `levelData.ts`, `levels.ts` | 2 | 1,941 | Level format, builder and registry | Maps, plus a data asset per chapter | **Replace** |
| `authored/` | 11 | 2,154 | Chapters 1 and 3 and the test levels as data | Maps; import the data once as a blockout | **Convert, then delete** |
| `art/` | 15 | 3,435 | Level 1's kit parts, placements and wear | Mesh library, placed in the editor or by PCG | **Rebuild as an art kit** |
| `artDirection.ts` | 1 | 415 | Colors, light and fog by surface role | Post-process volume, lights and materials | **Port the values** |
| `scene.ts`, `sceneTypes.ts`, `scenes/`, `lines.ts`, `voiceLengths.ts` | 10 | 941 | Cutscenes and voice lines as data | Level Sequences, dialogue data and subtitles | **Port the data** |
| `teach.ts`, `story.ts` | 2 | 361 | Teaching cards; the old app's subtitles | UMG widgets and a data table | **Port the text** |
| `echo.ts` | 1 | 334 | Records and replays Vera's last seconds | Pose recorder component and a ghost actor | **Port the design** |
| `tuning.ts` | 1 | 842 | The feel numbers | Data asset; meters × 100 = centimeters | **Port the values** |
| `types.ts` | 1 | 1,994 | Shared state, input and level types | Mover input and state structs; gameplay tags | **Translate** |
| `math.ts` | 1 | 560 | Vectors, quaternions and springs | Unreal math library | **Delete** |
| `courseBot.ts`, `level1Bot.ts`, `combatWing.ts`, `goldenRun.ts` | 4 | 2,658 | Bots for each chapter and the first test level | Automation test drivers | **Port the method** |
| `humanInputFilter.ts` | 1 | 395 | Human limits on bot input | Test module in C++ | **Port closely** |
| `probe.ts` | 1 | 115 | Runs a bot through a level with no graphics | Automation tests | **Replace** |

## A.2 Horizon Host (`scripts/`: 68 files, 12,817 lines)

| Files | Count | Lines | What it does today | Unreal 5.9 replacement |
|---|---:|---:|---|---|
| `WorldAboveHost.ts` | 1 | 3,199 | Input, frame loop, spawning, world settings, menu flow | Game mode, player controller, Enhanced Input |
| `host/fx/` | 31 | 5,554 | Effects, foes, boss and death echo, made from pooled shapes | Niagara and the actors' own meshes |
| `host/` shapes: `courseShapes.ts`, `surfaceDetail.ts`, `coplanar.ts`, `objectProps.ts`, `place.ts`, `shapeSpec.ts` | 6 | 1,240 | Draws a level from basic shapes; adds detail and props | Not needed |
| `host/` interface: `hudPanel.ts`, `menu.ts`, `actionButtons.ts` | 3 | 1,027 | HUD, menus and touch buttons | UMG and CommonUI |
| `host/` sound: `foley.ts`, `music.ts`, `volume.ts` | 3 | 835 | Effects, music, volume and session settings | MetaSounds, sound classes and a save game |
| `host/leaderboard.ts` | 1 | 129 | Global best times | An online service |
| `host/lookRegistry.ts` | 1 | 105 | Keeps model files out of the host | Not needed |
| `host/veraParts.ts`, `host/veraTint.ts` | 2 | 71 | Places and colors Vera's 19 parts | Skeletal mesh and one material |
| `host/haptics.ts` | 1 | 33 | Phone vibration | Force feedback assets |
| `look/` | 18 | 557 | Nine look components and their asset tables | Not needed |
| `studio/` | 1 | 67 | Turns on sun shadows for spawned meshes | Not needed |

The panel files `UI/WorldAboveHud.xaml` (1,091 lines) and `UI/ActionButtons.xaml` (72 lines) become UMG widgets.

## A.3 Browser Shell (`world-above-3js/src/`: 35 files, 20,053 lines)

| Files | Count | Lines | What it does today | Unreal 5.9 replacement |
|---|---:|---:|---|---|
| `main.ts` | 1 | 1,555 | The old app's start, loop and HUD | Not needed |
| `three/tuner.ts` | 1 | 1,757 | Live tuning drawer | Data asset editing while the game runs |
| `three/scene.ts` | 1 | 1,723 | Renderer, sky, shadows and materials | Unreal's renderer |
| `three/courseActors.ts`, `chaseActors.ts`, `bossMillWheel.ts` | 3 | 2,224 | Models for foes, cubes, pads, rails and the boss | Meshes on the actors |
| `three/lookDressing.ts`, `lookConfig.ts`, `artV3.ts`, `panelTexture.ts`, `pipeMesh.ts` | 5 | 2,289 | Set dressing, art presets and surface textures | Environment art and materials |
| `three/rig.ts`, `porcelainVera.ts` | 2 | 1,289 | Vera's model, scarf, Kite and the echo | Skeletal meshes; cloth or rig physics |
| `three/input.ts` | 1 | 1,110 | Keyboard, gamepad and touch | Enhanced Input |
| `three/cc0Assets.ts` | 1 | 644 | Loads public-domain assets | Content Browser import |
| `three/audio.ts` | 1 | 562 | Sound in the browser | MetaSounds |
| `bridge/` | 12 | 3,407 | Runs the Horizon scripts in a browser | Not needed: use Play In Editor |
| `sim/` | 7 | 3,493 | Level simulator and boss model sheet | Unreal Editor and Rewind Debugger |

## A.4 Tools (`world-above-3js/scripts/`: 173 files, 38,703 lines)

| Group | Unreal 5.9 replacement |
|---|---|
| Asset bake (`bake-horizon.mjs`, `bake-art.mjs`) | Not needed: one asset pipeline |
| Gate, probe, checkpoint sweep and core checks | Automation tests, run on each change |
| Screenshot and video recorders | Automated screenshots and Movie Render Queue |
| Land and guard scripts | One repository with a normal merge queue |

Keep the checks in mind when you plan the work. They are a large part of this project, and Unreal does not supply them. Someone has to write them again.
