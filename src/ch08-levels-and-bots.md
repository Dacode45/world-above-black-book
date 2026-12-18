# Chapter 8: Three Chapters, Their Data, and the Bots That Play Them

The game has three playable chapters. Each is a list of boxes, pipes, rails, checkpoints, camera volumes and foes in TypeScript. Bots play them in Node.js before each change lands.

## 8.1 The Level Registry

`core/levels.ts` holds one list, `LEVELS`. The menus, the host, the bots and the checks all read it.

| Id | Title in the game | Kind | Boxes | Pipes | Sections | Checkpoints | Foes | Gold time |
|---|---|---|---:|---:|---:|---:|---:|---:|
| `level1` | Ch 1. Ascent | story | 554 | 11 | 18 | 40 | 17 | 330 s |
| `training` | Ch 2. Drills | practice | 1,459 | 14 | 19 | 27 | 21 | 165 s |
| `combat` | Ch 3. Live Fire | practice | 71 | 0 | 7 | 8 | 21 | 120 s |

Three more entries are for development and stay out of the player's menu: `b002` (the first test level), `chaselab` and `planetlab`.

The medal times come from the bots. Gold is about 1.1 times the bot's own time, silver 1.4 times and bronze twice, rounded up to 15 seconds.

### Chapter 1: Ascent

The story chapter. Each section names an `expectedMove`, which the core reads as a hint when Vera meets a wall. A section that expects a wall run, for example, makes one easier to start. Most of the other values only label the section.

| # | Section | Expected move |
|---:|---|---|
| 1 | Vent break | `sprint` |
| 2 | Sky-gap intake | `halfPipe` |
| 3 | Smokestack gate | `sprint` |
| 4 | Stack climb | `wallRun` |
| 5 | Reflection Terrace | `auto` |
| 6 | The Aqueduct Gallery | `slide` |
| 7 | The Drop Shaft | `auto` |
| 8 | The Faraday Reliquary | `jumpPad` |
| 9 | The Maglev Plaza | `maglev` |
| 10 | The Second Climb | `blueAnchor` |
| 10.5 | The Basin Overlook | `longFall` |
| 11.1 | Round 1, then planet run 1 | `railGrind`, `blueAnchor` |
| 11.2 | Round 2, then planet run 2 | `blueAnchor`, `blueAnchor` |
| 11.3 | Round 3, then planet run 3 | `wallRun`, `blueAnchor` |
| 12 | The Collapse Chase | `halfPipe` |

The table shows 15 rows for 18 sections, because each boss round and its planet run are two sections. A planet run takes place on a curved surface with its own gravity (Chapter 4). Vera starts without the Magnet. She gets it in section 8, and the button appears then.

### Chapter 2: Drills

The old test course, which its source file calls the Sky-Foundry Proving Grounds. Each section drills one or two moves.

| # | Section | Expected move | What it tests |
|---:|---|---|---|
| 1 | Sprint | `sprint` | A straight runway |
| 2 | Profile Sprint | `sprint` | The side-on camera |
| 3 | Half Pipe | `halfPipe` | Skating an 85 m pipe that drops at 9.6° |
| 4 | S-Turn Pipe | `halfPipe` | Skating a pipe that bends |
| 5 | Slide Under Wall | `lowTunnel` | The low ceiling and the first-person blend |
| 6 | Gap Jump | `gapJump` | A 3.4 m gap |
| 7 | Wall-Jump Corner | `wallRun` | Two wall runs around a corner |
| 8 | Pipe Chain | `pipe` | Walking, shimmying and swinging on pipes |
| 9 | Scramble & Back Eject | `scramble` | Running up a wall and jumping off backward |
| 10 | Slot Dive | `slotDive` | Diving through a narrow slot |
| 11 | Long Fall | `longFall` | The landing roll |
| 12 | Vertical Wall-Jump Chain | `wallJumpChain` | Climbing a shaft by wall jumps |
| 13 | Pipe Walk to Shimmy | `pipe` | Dropping from the top of a pipe to hang below it |
| 14 | Maglev Walls | `maglev` | Riding blue walls with Magnet held |
| 15 | Shooting Gallery | `shooting` | Kicking charged cubes into foes |
| 16 | Jump-Pad Chain | `jumpPad` | Several charged pads in a row |
| 17 | Grind Rails | `railGrind` | Grinding and hopping between rails |
| 18 | Blue Anchor | `blueAnchor` | The magnetic pull across a gap |
| 19 | Pipe Swing Climb | `pipeSwingClimb` | Climbing by pipe swings |

The half pipe's bend arrived late and took the id `S03B`. So the ids still run from `S01` to `S18`, and some old comments speak of 18 sections.

### Chapter 3: Live Fire

Seven combat rooms: Kick Plates, Recoil Hop, Induce & Launch, Field Fence, Mine Bridge, Lodestone Ring and Skate the Sphere. The finish stays locked until the sphere in the last room is down.

## 8.2 Two Ways to Write a Level

Chapters 1 and 3 are data. Chapter 2 is mostly code. The difference shows why the project changed its method on 8 December.

**As data.** A level is a `LevelDef`: a start point, a fall limit and a list of pieces. `buildLevel()` in `core/levelData.ts` turns it into the `LevelData` that the core plays. There are 30 kinds of piece, from a plain box to a camera shot, a rail or a foe. Pieces can form a group, and a group can move as a whole. If a level has mistakes, the builder reports them all in one error. The files are TypeScript modules and not JSON, because a Horizon script cannot read a data file while the game runs.

**As code.** `core/courseLevel.ts` (2,153 lines) adds Chapter 2's shapes one call at a time, at world positions. When one section grew, everything after it had to move. The code still carries the shifts:

```ts
export const COURSE_S14_DX = 38.0;
export const COURSE_S14_DY = 5.2;
export const COURSE_STURN_DZ = -160.0;
```

The bot that plays the chapter has to know the same shifts. This is a plain flaw. The first three sections also exist as data, and a check proves the two versions equal, but the game still plays the code version.

Chapter 2 has a second flaw. Large decks hang below the route, and they look as if they would catch a fall. Of 22 such decks, 21 have no collision, so Vera falls through them until she reaches the fall limit and respawns.

The registry did not remove every special case either. `movement.ts` and `camera.ts` still test for the id `b002`, and that level's ending is written into `movement.ts`.

## 8.3 Bots with Human Limits

Each chapter has a driver: `Level1Bot`, `CourseBotDriver` and `WingBot`. A driver reads the game state and asks for stick and button input. It does not move Vera directly.

Its requests then pass through `HumanInputFilter` (`core/humanInputFilter.ts`), which applies the limits of a person with two thumbs:

| Limit | Value |
|---|---|
| Fastest stick turn | 360° per second |
| Time from no tilt to full tilt | at least 0.15 s |
| Reaction delay | at least 0.15 s |
| Shortest button press | 0.08 s |
| Random timing error on a press | up to 0.10 s |
| Gap between two button changes | 0.04 s |

The timing error comes from a seeded generator, so a run can be repeated exactly. The filter also turns the stick into a direction through the same control basis that a player gets (Chapter 7). So the bot lives with the same camera and the same heading rules.

With the default seed, the Chapter 2 bot clears all 19 sections in 148.42 seconds of game time (8,905 ticks) with no deaths. The run takes about a second on a desktop PC.

The bots have a limit of their own. They know each route in advance. They prove that a chapter can be finished, not that it is clear or fun. Two other tests cover part of the gap: `SloppyCourseBot` makes typical mistakes on purpose, and a browser check plays Chapter 1's opening in five ways, including a player who dies, one who is slow and one who hops all the time.

## 8.4 The Gate

`scripts/gate.mjs` in the shell repository runs before each land. It has five steps:

1. **`check-horizon.mjs`** checks the Horizon scripts:
   * Types, against Meta's own type file and against the bridge.
   * Import loops and model files that the host must not name (Chapter 3).
   * About 30 checks of the core, for levels, combat, camera, planets, landing and more.
   * A smoke test in the bridge with all looks, no looks, broken looks and turned models.
   * The frame rate test: 60 fps, 30 fps and an uneven rate must finish on the same tick.
2. **The probe** plays Chapter 2 from start to finish. One death fails it.
3. **The checkpoint sweep** plays Chapters 1 and 2 from each checkpoint to the next, with four timing seeds: 59 segments, 236 runs. The last committed report shows no failures.
4. **The guard's self-check** tests the tool that keeps the branches in order.
5. **The page build** makes the web version and checks that it contains none of Meta's own code and no source maps.

`scripts/land.mjs` then does the landing. It refuses uncommitted work, allows one land at a time, rebases both repositories, runs the gate, and pushes the game before the shell. It also lists any graphics or sounds that someone must upload by hand.

## 8.5 What the Gate Cannot See

The smoke tests run in the bridge (`src/bridge/`, 3,407 lines), not in Horizon. A pass says nothing firm about frame rate, light, text layout or memory on a phone. Those need a person with a device. So does the question of whether a move feels right.

For Unreal, keep the filter, the drivers' method and the checkpoint sweep, and rebuild them on Unreal's automation tests. Build the levels in the editor. There a designer can move a room without a constant in the code.
