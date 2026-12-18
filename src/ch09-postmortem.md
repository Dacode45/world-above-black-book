# Chapter 9: What Worked and What Did Not

This chapter lists what to keep and what to leave behind in a rewrite. Each success below has support in the code or in an automated check. A check proves one rule. It does not prove that the game is fun; only people can judge that.

## 9.1 What Worked

### 1. One core with no engine in it
The game rules in `scripts/core` import neither three.js nor Horizon. Node.js, the browser shell and the Horizon host all run the same files. Most of the items below depend on this.

### 2. A fixed step, checked at uneven frame rates
Movement runs at 120 Hz, and the Horizon host feeds it fixed 1/60 s ticks. `frame-rate-check.mjs` runs the full training course in the host code at 60 fps, 30 fps and an uneven rate. It requires the same finish tick and end position each time.

### 3. A bot with human limits
`humanInputFilter.ts` gives the bot a 0.15 s reaction delay, a 0.08 s minimum press, timing errors and a 360°/s stick limit. The gate requires the bot to reach all 19 sections of the training run with no deaths. `checkpoint-check.mjs` also tries each stretch of Level 1 and the training course from a respawn, with four seeds. Its list of accepted failures is empty, and the report in the repository shows no failure. A bot shows that a route is possible. It does not show that a new player can read it.

### 4. Feel values kept as data
`tuning.ts` names the jump, timing, camera and pose values in one place. The browser's tuning panel changes many of them while the game runs, and `LevelData` can change them for one level. Port the numbers with their units and formulas. Chapter 4 shows which ones to scale.

### 5. A heading rule for a phone camera
The default `ControlBasis` rule keeps the player's line while the stick is held. A new push, or a 42° turn on the ground, takes the new camera heading. `sidelock-check.mjs` plays a full ring through the live camera and the human input filter. Keep the rule, but test it with people.

### 6. Small, exact building blocks
The springs use closed-form solutions, so a long step does not make them explode. Inertialization fades only the difference between two poses. The death echo fits in two fixed buffers of about 40 KB each. Each of these can move to another engine with little change.

### 7. One record for picture and collider
`dressingColliders.ts` turns reachable solid dressing into collision from the same boxes that the bake draws. A visible wall and its collider then cannot drift apart. It does not cover every case; see item 4 below.

---

## 9.2 What Did Not

### 1. Two very large files
`movement.ts` has about 10,300 lines and `procAnim.ts` about 5,100. The controller runs 37 verbs, two movement systems outside the verb switch, and the course actors. It has more than 120 private fields that can change. Some moves have their own files, but the state and the order of events stay in one class. Split by owner first: movement, combat, course actors and cutscenes.

### 2. Level names inside general code
`movement.ts` and `camera.ts` test for the level id `b002`. The camera names two volumes of the training course, and the warp code tests a section number. A renamed or copied level can lose these rules without an error. Newer rules use data in `LevelData`; the old ones should follow.

### 3. Training geometry built from raw coordinates
`courseLevel.ts` places boxes by number. The constants `COURSE_S14_DX` and `COURSE_S14_DY` shift Sections 14 to 18, and the bot uses them too. To move one part, you must change both the route and the bot. Level 1 uses a newer data format, in which a `group` can move a whole section. Start with that kind of data, or with an editor.

### 4. Collision that depends on its limits
Each query scans every box, and the body has no swept test. The training course has about 1,460 boxes. Speed caps stop Vera from passing through walls. Moves that set their own position skip the body test. In the training course, 21 of the 22 low catch decks have no collision. A larger world needs a spatial index and swept queries.

### 5. A body made of 19 parts
The Horizon host moves 19 rigid parts and creates a new position and rotation object for each one on every frame. It also votes across the imported files to find out whether they arrived turned by 180°. The parts cannot bend. A skinned mesh removes the first and last problems.

### 6. Two hosts to keep equal
The core is shared, but each host still has its own drawing and effects. `WorldAboveHost.ts` alone has about 3,200 lines. The Horizon host now has sound, music, a HUD and the death echo. Even so, a visible feature can need work and a check on both sides. `HANDOFF.md` also says that the gate does not prove that the game runs in the Horizon editor.

### 7. Comments that no longer match
Some comments describe older code. The verb list says `halfPipeAir` is not built, but it is. A comment on the ray test says movement never uses it, but thrown foes do. The camera header speaks of a single obstruction ray, but the code casts several. Read the code before you port a rule, and let a test hold the facts that matter.

## 9.3 The Order to Port

1. Build a small grey test level.
2. Port the jump, the timing help and the heading rule. Compare the measured arcs, not only the constants.
3. Add one movement family at a time, with a bot run for each.
4. Add foes, pads and gates as separate actors.
5. Move the poses to a skinned mesh once the basic moves match. Chapter 12 puts this before the pipes, rails and bosses.

Chapters 10 and 11 cover the movement and animation parts of that work in Unreal.
