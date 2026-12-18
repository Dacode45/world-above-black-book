# Chapter 5: BodyController and the Verb State Machine

`scripts/core/movement.ts` has about 10,300 lines and is the largest file in the core. One class, `BodyController`, runs nearly every move in the game. Its numbers are worth copying. Its structure is the best argument for a modular movement system in a rewrite.

## 5.1 The Fixed 120 Hz Loop

`BodyController.step(frameDt, input)` limits the frame time to 0.05 s. It then runs steps of **`FIXED_DT = 1/120` s**, with at most 6 steps per call. It drops any time left over at that cap. A button press counts only in the first step of a frame, so one press cannot fire twice. Two things change the pace: kicking back a boss bolt freezes a few steps, and a slow-motion zone passes a smaller time step.

```mermaid
flowchart TD
  accTitle: The ten steps of stepFixed
  start(["stepFixed(dt)"])
  s1["1. Step the cutscene; it can replace<br/>the input or take the tick"]
  s2["2. Do a pending respawn"]
  s3["3. Count down the timers"]
  s4["4. Read Crouch, and split Magnet<br/>into a tap or a hold"]
  s5["5. Step the course actors:<br/>foes, cubes, pads, gate,<br/>boss bolts"]
  s6["6. Run the attack or land a punch,<br/>then buffer Jump"]
  s7{{"7. Dispatch to ONE<br/>movement system"}}
  chase["stepChase"]
  planet["stepPlanet"]
  verb["switch (verb)"]
  s8["8. Run what can catch any verb:<br/>lasso, pads, planet capture"]
  s9["9. Derive pipeMode, yawRate,<br/>ground distance and crouchRatio"]
  s10["10. Update checkpoints, the finish<br/>and the fall plane"]
  start --> s1 --> s2 --> s3 --> s4 --> s5 --> s6 --> s7
  s7 -->|boss chase| chase --> s8
  s7 -->|planet run| planet --> s8
  s7 -->|otherwise| verb --> s8
  s8 --> s9 --> s10
```

## 5.2 The Verb Table

`MoveVerb` in `types.ts` is one flat union. Each verb appears once below.

| Family | Verbs | Count |
|---|---|---:|
| **Ground and air** | `idle`, `walk`, `run`, `sprint`, `jump`, `drop`, `crouch`, `slide`, `airTuck`, `roll`, `recover` | 11 |
| **Walls and ledges** | `wallrun`, `cornerL90`, `scramble`, `walljump`, `mantle`, `vault`, `edgeTeeter`, `edgeHang` | 8 |
| **Chute and rails** | `chute`, `railGrind`, `railHop` | 3 |
| **Pipes** | `pipeCatch`, `pipeClimb`, `pipeTurn`, `pipeDismount`, `pipeWalk`, `pipeDropToHang`, `pipeShimmy`, `pipeSwing` | 8 |
| **Half pipe** | `halfPipe`, `halfPipeAir` | 2 |
| **Magnet and attack** | `maglevWall`, `blueAnchor`, `diveKick`, `slingshot` | 4 |
| **Cutscene** | `scenePose` | 1 |
| **Total** | | **37** |

The verb does not tell the whole story. The planet run and the boss chase run outside the `switch` and reuse verbs such as `jump` and `diveKick`. The sphere band reuses `railGrind`. You must also read the planet and chase state to know what Vera is doing.

Mantles and vaults have a second state, `MantleStage`: `none`, `plant`, `scramble`, `catch`, `pull`, `step` or `vault`. The body and the pose share a progress value, **`MoveClock.u`**, from 0 to 1. The hands therefore stay in time with the move.

## 5.3 The Numbers Behind the Feel

`tuning.ts` holds six jump presets: `tight`, `crisp`, `horizon`, `previs`, `high-crisp` and `floaty`. **`tight` is the default.**

| `tight` value | Setting |
|---|---:|
| Jump height / time to top | 1.32 m / 0.34 s |
| Gravity going up | 22.84 m/s² |
| Gravity coming down | 38.0 m/s² (1.66 times heavier) |
| Fall speed cap | 20 m/s |
| Early release of Jump | Upward speed x 0.52, then gravity x 2.4 |
| Hang at the top | Gravity x 0.5 while vertical speed is within 1.55 m/s |

The first row is the input to the formula, not the final arc. The hang at the top cuts gravity in half, so a full held jump works out to about 1.37 m in about 0.41 s. Measure the real arc when you port it.

**Timing help.** One block in `stepFixed` counts down 27 private timers. These matter most:

| Help | Window |
|---|---:|
| Jump after leaving a ledge (`coyoteTime`) | 0.12 s |
| Jump pressed before landing (`jumpBuffer`) | 0.14 s |
| Wall jump pressed early / late | 0.22 s / 0.16 s |
| Jump after a wall run ends | 0.35 s |
| No second jump from the same wall face | 0.26 s |
| Crouch pressed before a landing roll or an air tuck | 0.28 s |

**Choosing the right move.** The player has one movement stick and three buttons, so the code must infer the move. A box can carry a `surfaceIntent` hint for a wall run, scramble, wall jump, maglev ride or mantle. The code combines the hint with the approach angle. A tap on Magnet attacks: a punch on the ground or a kick in the air. A hold starts the blue magnet moves.

**Landing.** Vera rolls out of a drop of 3 m or more if the player holds or buffers Crouch. Above 6 m without it, she lands flat and needs a recovery.

**Side-scroll lanes.** In some camera volumes, `applySideLane` keeps her on a line or a ring. It applies only to free running and jumping. Moves that need depth, such as wall runs and rails, still run free.

## 5.4 Where the Design Breaks Down

1. **One class owns too much.** `BodyController` runs Vera's moves. It also updates foes, cubes, jump pads, the gate, fences, mines, spheres, boss bolts and cutscene state. Some of that work now has its own file, such as `halfPipe.ts`, `chase.ts`, `sphere.ts` and `scene.ts`. The class still holds the state and decides the order.
2. **The state is hard to follow.** The class has more than 120 private fields that can change. A verb has no exit step of its own. `stepFixed` therefore clears `jumpCutArmed` and `slotDiveRollPending` outside the `switch` when another verb takes over.
3. **Level rules sit in core code.** The pipe moves and the finish check test for the level id `b002`. The warp code tests for a section index of 15 or less. Other rules have moved to data: slot-dive zones, low tunnels and per-level tuning now come from `LevelData`.
4. **There is no saved-state format.** The fixed step makes a run repeatable. But the private fields have no struct that a game could save, send or restore. Network rollback would need one.

Chapter 10 shows how to split these verbs into separate movement modes in Unreal, and how to give foes, pads and gates their own actors.
