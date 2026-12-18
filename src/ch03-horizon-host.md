# Chapter 3: The Meta Horizon Host

`scripts/WorldAboveHost.ts` (3,199 lines) connects the core to Meta Horizon. It reads the thumbs, steps the core, and puts every visible thing where the core says it is. Another 48 files in `scripts/host/` (8,994 lines) hold the HUD, the menus, the sound and the effects.

The host contains no game rules. It does contain several patterns that look odd until you know which platform behavior they handle. This chapter explains them. `HORIZON-RULES.md` in the game's repository records what the team measured and what it only guessed.

## 3.1 Models Are Optional

On 3 December the game stopped building after a pull into Horizon Studio. One script named a model file that the build did not know yet. Each script that imported that script failed too, and in the end so did the host.

Studio processes an uploaded file in stages. Until that ends, a script that names the file does not build. So the team set a rule: a missing model may cost the game one look, but never the game.

```mermaid
flowchart TD
  accTitle: How model files stay out of the host
  subgraph looks["scripts/look/"]
    course["CourseLook.ts<br/>Chapter 2's<br/>baked course"]
    vera["VeraLook.ts<br/>Vera's 19<br/>porcelain parts"]
    art["ArtLook.ts<br/>Level 1's art,<br/>boss and props"]
    kite["KiteLook.ts<br/>the Kite drone"]
    wing["WingLook.ts<br/>Chapter 3's rooms"]
    more["WingVistaLook,<br/>MistLook, SoundLook,<br/>VoiceLook"]
    course ~~~ vera ~~~ art ~~~ kite ~~~ wing ~~~ more
  end
  registry["scripts/host/lookRegistry.ts<br/>holds types and one shared object"]
  host["scripts/<br/>WorldAboveHost.ts<br/>names no model file"]
  looks -->|each one stores its<br/>asset list when<br/>it starts| registry
  host -->|waits up to<br/>60 frames for the<br/>course and Vera| registry
```

The nine look components are the only scripts that name model, sound and voice files. If one fails to build, the others still work. The host then draws that part from cubes, spheres and cylinders, or leaves it out: without `SoundLook` the game is silent, and without `VoiceLook` the lines appear as subtitles only.

The gate checks the rule (Chapter 8). It follows every import from the host and fails if it finds a file that Studio has not already accepted. The button icons pass, because Studio already holds them.

## 3.2 Checking How a Model Arrived

Studio's USD import may turn a model 180 degrees about the vertical axis, and may move its origin. The host does not assume either case. It measures.

1. It spawns each baked file with no rotation and turns its collision off, because the core does all collision.
2. It waits up to 30 frames (`BOUNDS_WAIT_FRAMES`) for the mesh bounds to load.
3. It compares the measured center with the center the bake recorded, both as written and turned by 180 degrees:

   ```ts
   const plain = Math.hypot(bx - ax, by - ay, bz - az);
   const turned = Math.hypot(-bx - ax, by - ay, -bz - az);
   const flipped = turned + 1e-4 < plain;
   ```

4. `importFlip()` takes a majority vote over the files of one group, such as the course or Vera. If most files are turned, it turns the whole group back.

The vote exists because some files cannot answer the question. A model centered on its own origin gives the same result both ways. The boss missile is such a file. It flew tail first until the host used the vote from the course and art files for it.

## 3.3 The Frame Loop

The game runs on the player's device only. The host stops at once on the server, and it spawns everything with `NetworkMode.LocalOnly`.

Each frame, `tick()` adds the frame time to an accumulator and calls `stepCore()` once per 1/60 s, at most four times (`MAX_STEPS_PER_FRAME`). If the phone falls further behind, the game slows down. It does not skip.

One call of `stepCore()` does this, in order:

```mermaid
flowchart TD
  accTitle: The order of work in one call of stepCore
  basis["camera basis"] --> input["input"] --> body["body.step()"] --> camera["camera"]
  camera --> pose["pose"] --> magnet["magnet lines"] --> sound["sound events"]
```

There are two clocks. Inside `body.step()`, `movement.ts` runs its own accumulator at 1/120 s, so it normally takes two physics steps per call. The camera and the pose run once. This works, but two accumulators in a row are harder to reason about than one.

The host can also hold the core still. It does so behind a menu or a teaching card, for a few frames after a kick lands, and while the screen goes dark after a fall. The core then sees the same steps with the same inputs, only later.

## 3.4 Other Platform Patterns

* **Hiding by scale.** To hide something, the host shrinks it to `1e-4` of its size. Spare effect pieces also wait at `y = -1000`. The game spawns a level's effects while the level loads, and from then on only moves, scales and tints them.
* **Vera is 19 entities.** The core gives a pose as joint angles. Each frame the host works out 19 positions and 19 rotations and writes each to its own entity. Horizon's `Vec3` and `Quaternion` cannot be changed in place, so this creates 38 new objects per frame for Vera alone.
* **World settings are applied twice.** The host sets the sun, shadows, fog and exposure at the start. It reads them again 60 frames later (`SETTINGS_CHECK_FRAMES`), writes any field that has changed, and logs the old value.
* **The camera stick is built by hand.** A touch on the right half of the screen becomes a stick with a radius of 9% of the screen height. If no raw touch event ever arrives, the host uses Horizon's right axis instead, with its vertical direction reversed.
* **The action buttons are the game's own.** Crouch, Jump and Magnet sit on a diagonal, which the standard button slots cannot do. The host hides the standard buttons, draws its own panel (`UI/ActionButtons.xaml`), asks where each button landed on the screen, and tests touches against those rectangles. If the panel is missing, the standard buttons stay.

## 3.5 What the Host Does Today

The first host drew shapes and moved Vera. It now carries a full game:

| Area | Where | What it does |
|---|---|---|
| **Sound effects** | `host/foley.ts` | Turns core events into 61 sound clips |
| **Music** | `host/music.ts` | Nine run songs, a boss loop, a finish cue and a score loop; drops 6 dB under voice lines |
| **Voice and cutscenes** | `core/scene.ts`, `core/lines.ts` | Ten scenes, stored as data in the core; the host plays their sound and subtitles |
| **HUD** | `host/hudPanel.ts`, `UI/WorldAboveHud.xaml` | Section name, timer, hints, boss bar, score card |
| **Menus** | `host/menu.ts` | Title, pause, settings, level select, checkpoint list, credits, How to play |
| **Teaching cards** | `core/teach.ts` | Stops the game once per session for each new move and shows one line |
| **Leaderboards** | `host/leaderboard.ts` | One per chapter, fastest time first; a server component records the score |
| **Haptics** | `host/haptics.ts` | Seven moments, such as a landing, a kick and a checkpoint |
| **Effects** | `host/fx/` (31 files) | Foes, boss, missiles, dust, trails, cloud sea, death echo |

A run that used the checkpoint list to skip ahead does not post a time to the leaderboard.

## 3.6 Known Gaps

* **Progress lasts one session.** `SessionStore` in `host/volume.ts` keeps settings and best times in memory. They reset when the player leaves. The leaderboard is the only lasting record.
* **The old app still has things Horizon lacks.** Vera's orange scarf and the live tuning drawer exist only in the Three.js version.
* **Some rules leaked into the host.** The boss bar looks for section 15 by number, and Level 1's fog, sun and one camera jolt are tied to the id `level1`. A new level with a boss needs a change in the host.
* **Some behavior is still a guess.** Comments marked `GUESS` cover points such as how Studio applies light settings to imported materials.

## 3.7 What Unreal Replaces

Most of this chapter is not needed in Unreal. A skeletal mesh replaces the 19 entities. A visibility flag replaces the tiny scale. Cooked packages replace the look registry and the import vote. UMG, MetaSounds and Niagara replace the panel, the sound tables and the cube effects.

Keep three ideas. The host holds no game rules. Effects read the simulation and never change it. And hit pauses hold the simulation from outside, so a replay of the same inputs gives the same run.
