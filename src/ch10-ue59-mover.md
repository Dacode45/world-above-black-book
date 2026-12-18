# Chapter 10: Movement in Unreal Engine 5.9 with Mover

This chapter proposes how to rebuild the game's movement in Unreal Engine 5.9. Epic released 5.9 on December 10, 2026 [1]. Nobody has built this rewrite. Read it as a design, not as a report.

The proposal uses **Mover**, Epic's plugin for modular character movement. Epic intends it to replace the older `UCharacterMovementComponent` (CMC) in time. Epic also marks Mover as **Experimental**: its API and data formats can change, and Epic advises caution about shipping with it. Epic will support CMC "for the foreseeable future" [2].

Two sets of names appear below. Names from the engine are in the 5.9 API reference. Names that start with `UWA`, `FWA` or `AWA` do not exist. This book proposes them.

## 10.1 What Mover Provides

`BodyController` keeps every verb, timer and level interaction in one file of about 10,300 lines (Chapter 5). Mover splits that work into parts:

```mermaid
flowchart TD
  accTitle: One Mover step, from input to result
  player["player or bot input"]
  produce["ProduceInput()"]
  transitions["transitions"]
  mode["mode + layered moves"]
  tick["mode SimulationTick()"]
  read["animation and camera<br/>read the result"]
  player --> produce
  produce -->|input command for this step| transitions
  transitions -->|choose the one active<br/>movement mode| mode
  mode -->|"proposed move<br/>(mixed by FMovementMixer)"| tick
  tick -->|moves the capsule,<br/>writes the sync state| read
```

| Engine type | Job |
|---|---|
| `UBaseMovementMode` | One way to move. `GenerateMove` proposes a move and `SimulationTick` carries it out. One mode is active at a time. |
| `UBaseMovementModeTransition` | A rule that changes the mode. |
| `FLayeredMoveBase` | A short extra push, with a set life. The active mode carries it out. |
| `FMovementModifierBase` | An indirect change, such as a crouch. |
| `FInstantMovementEffect` | A change in a single tick, such as a teleport or a launch. |
| `FMoverSyncState` | The state that Mover carries from step to step. |
| `IMoverInputProducerInterface` | Turns player or bot input into an input command. |

Mover includes `UWalkingMode` and `UFallingMode`. Its example plugin also has a zipline mode and a spline-follow mode, which are useful models for the rails.

**Chaos Mover** is a second experimental plugin. It runs Mover on Chaos physics. It can also store a predicted path in `FChaosMoverPredictedTrajectoryData`. Basic Mover has path prediction too, through `GetPredictedTrajectory`, so the game does not need Chaos Mover for that.

## 10.2 A Home for Every Verb

`MoveVerb` in `scripts/core/types.ts` has 37 values. The table gives each one a home, once.

| `MoveVerb` values | Count | Proposed home |
|---|---|---|
| `idle`, `walk`, `run`, `sprint`, `crouch` | 5 | `UWAGroundMode`. Crouch is a modifier that changes the capsule. |
| `roll`, `recover` | 2 | `UWAGroundMode`, with a layered move for the roll and a modifier that limits input for the recovery. |
| `jump`, `drop`, `airTuck`, `walljump`, `pipeDismount` | 5 | `UWAFallMode` |
| `slide`, `chute` | 2 | `UWASlideMode` |
| `wallrun`, `cornerL90`, `scramble` | 3 | `UWAWallMode` |
| `mantle`, `vault` | 2 | `UWAMantleMode`, which follows the timed stages |
| `edgeTeeter`, `edgeHang` | 2 | `UWALedgeMode` |
| `pipeCatch`, `pipeClimb`, `pipeTurn`, `pipeWalk`, `pipeDropToHang`, `pipeShimmy`, `pipeSwing` | 7 | `UWAPipeMode`, with the pipe frame in its state |
| `railGrind`, `railHop` | 2 | `UWARailMode` |
| `maglevWall` | 1 | `UWAMaglevMode` |
| `blueAnchor` | 1 | `UWAAnchorMode` |
| `slingshot` | 1 | `UWASlingshotMode`: hold, charge, launch |
| `diveKick` | 1 | `UWADiveKickMode`: a set path to a target or a charged pad |
| `halfPipe`, `halfPipeAir` | 2 | `UWAHalfPipeMode` |
| `scenePose` | 1 | No movement mode. Sequencer drives the cutscene and `UNullMovementMode` holds the capsule. |
| **Total** | **37** | **13 modes, plus the null mode** |

A mantle is a mode and not a layered move. In the core, the mantle sets the body's position directly, stage by stage. A layered move only proposes motion, and the active mode could block it.

## 10.3 Systems That Are Not Verbs

Some large systems do not have a verb of their own. Two of them run before the main verb switch, so the rewrite needs two more modes. That makes 15.

| System | What the core does now | Proposed home |
|---|---|---|
| Small planet (`planet.ts`) | Gravity points at the centre of a sphere. The code reuses verbs such as `run`, `jump`, `vault` and `diveKick`. | `UWAPlanetMode`. Mover has `SetGravityOverride` and `SetUpDirectionOverride`, but the "up" override is a fixed direction. The mode must update it at each step. |
| Boss chase (`chase.ts`) | Three lanes on a slope that repeats. Her place is `(s, x, h)`. | `UWAChaseMode`, with the same coordinates |
| Half pipe (`halfPipe.ts`) | Closed-form surface in pipe coordinates `(s, u)`. It needs no mesh raycast. | `UWAHalfPipeMode`. Keep the formula and do not ride a mesh. |
| Boss sphere (`sphere.ts`) | A turning ring of 24 rail segments that she rides with `railGrind` | An actor with a moving rail, and `UWARailMode` |
| Lodestone (`lodestone.ts`) | Pulls her in, or holds her in an orbit | An actor that queues a layered move |
| Boss missiles, enemies, pads, lasso, gate | The core steps them beside the body, mostly from `movement.ts` | Actors and components. Movement code receives only events, such as "launch" or "kill". |

The planet is the hardest case. Pole crossings, camera "up" and capsule rotation all need tests before the plan depends on it.

## 10.4 Keep the Feel

**Convert units once.** The core uses metres, with Y up. Unreal uses centimetres, with Z up. Put the conversion in one function: world `(x, y, z)` becomes `(z, -x, y) * 100`, and yaw changes sign. Multiply distances, speeds and accelerations by 100. Do not scale times, angles or ratios.

These are the values of the `tight` jump preset, the default in `scripts/core/tuning.ts`:

| Value | Core | Unreal |
|---|---|---|
| Jump height | 1.32 m | 132 cm |
| Time to the top | 0.34 s | 0.34 s |
| Rise gravity | 22.84 m/s² | 2,284 cm/s² |
| Fall gravity | 38.0 m/s² | 3,800 cm/s² |
| Speed kept on early release | 0.52 | 0.52 |
| Extra rise gravity after release | 2.4 | 2.4 |
| Apex band (vertical speed) | 1.55 m/s | 155 cm/s |
| Gravity in the apex band | 0.5 | 0.5 |
| Fall speed limit | -20 m/s | -2,000 cm/s |

The launch speed is `2 * height / time`, which is about 7.76 m/s or 776 cm/s. The apex band makes a full held jump a little higher and longer than the first two rows: about 1.37 m in 0.41 s (Chapter 5).

**Keep tuning as data.** Put the values in a data asset (`UWATuning`) with the six jump presets. Generate it from `tuning.ts` so that no one copies numbers by hand.

**Keep the forgiveness timers in the sync state.** Examples are coyote time (0.12 s), the jump buffer (0.14 s) and the ban on a second jump from the same wall (0.26 s). State hidden inside a mode object can break a replay.

**Port the heading lock.** `ControlBasis` keeps the old "forward" while the player holds the stick, even when the camera turns. It unlocks when the stick falls below 0.18, or when the stick turns 42° on the ground. The input producer must use this basis. Otherwise each automatic camera turn bends the player's run.

**Keep a fixed step.** The core steps at 120 Hz. Mover can run at the world's frame rate or at a fixed rate. Use a fixed rate, because the feel and the bot checks depend on it. Fixed steps also need visual smoothing.

## 10.5 Risks

- **The API moves.** The mixer is a class named `UMovementMixer` in the 5.8.1 source. The 5.9 reference has `FMovementMixer` instead. Expect work like this at each upgrade, and pin one engine version.
- **Replay is not free.** Mover has rollback networking. That does not prove that two runs give the same result. Record inputs, play them twice, and compare the positions.
- **The collision differs.** The core has its own collision world (Chapter 4). Unreal sweeps will give different contacts at edges and corners. The tuning may not carry over.
- **Fifteen modes can also become a tangle.** Verbs share rules now, such as "jump out of anything". Put shared rules in global transitions, and write a test for each one.
- **CMC is the fallback.** If Mover fails the first prototype in Chapter 12, port the same modes to CMC custom modes.

## Sources

1. Epic, [Unreal Engine 5.9 Released](https://forums.unrealengine.com/t/unreal-engine-5-9-released/2880274) (December 10, 2026)
2. Epic, [Mover in Unreal Engine](https://dev.epicgames.com/documentation/unreal-engine/mover-in-unreal-engine) (5.9 documentation, marked Experimental)
3. Epic, [Mover API reference](https://dev.epicgames.com/documentation/unreal-engine/API/Plugins/Mover) with [`UBaseMovementMode`](https://dev.epicgames.com/documentation/unreal-engine/API/Plugins/Mover/UBaseMovementMode?lang=en-US), [`UMoverComponent`](https://dev.epicgames.com/documentation/unreal-engine/API/Plugins/Mover/UMoverComponent?lang=en-US) and [`FMovementMixer`](https://dev.epicgames.com/documentation/unreal-engine/API/Plugins/Mover/FMovementMixer?lang=en-US) (5.9)
4. Epic, [Chaos Mover API reference](https://dev.epicgames.com/documentation/unreal-engine/API/Plugins/ChaosMover?lang=en-US) (5.9)
5. The Mover README and headers in the Unreal Engine 5.8.1 source, for the concepts, the example modes and the tick options
