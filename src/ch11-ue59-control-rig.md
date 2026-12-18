# Chapter 11: Animation with Control Rig, Physics, and Motion Matching

In the current game, `scripts/core/procAnim.ts` makes Vera's whole pose from code. It has about 5,100 lines. It blends key poses, runs a stride cycle, adds springs, smooths changes between verbs, and solves the arms and legs. The output is a `PoseFrame`: a pelvis offset and 19 joint rotations.

This chapter proposes an Unreal Engine 5.9 version. As in Chapter 10, names that start with `WA` or contain `_WA_` are proposals. The other names belong to the engine.

## 11.1 Three Layers

```text
  Mover state + predicted path + ledge, wall and pipe frames
                            |
                            v
  +------------------------------------------------------+
  | 1. BASE POSE                                         |
  |    ported ProcBody, or Motion Matching, or both      |
  |    Inertialization smooths the change between poses  |
  +------------------------------------------------------+
                            |
                            v
  +------------------------------------------------------+
  | 2. CONTACT (Control Rig)                             |
  |    feet on the ground, hands on ledges and pipes     |
  +------------------------------------------------------+
                            |
                            v
  +------------------------------------------------------+
  | 3. WEIGHT (Control Rig Physics, optional)            |
  |    scarf, chest and arm follow-through               |
  +------------------------------------------------------+
```

Each layer must work when the layer after it is off. This lets a test show which layer caused a bad pose.

| Part | Status |
|---|---|
| Control Rig, Full-Body IK node | Documented engine features. Full-Body IK needs its own plugin [1]. |
| Motion Matching (Pose Search) | Documented engine feature |
| Control Rig Physics | Beta in the 5.8.1 plugin file. In 5.9 it still sits in the engine's `Experimental` folder [2]. |
| Locomotor | Marked Experimental in the 5.8.1 plugin file, and still in that folder in 5.9 [3] |
| Unreal Animation Framework | Experimental in 5.9 [4]. It is a new animation runtime. Do not start on it. |

## 11.2 Layer 1: Where the Base Pose Comes From

This is the main choice. Vera does not run like a normal character. Her walk, run and sprint are a skating cycle, and she also rides half pipes, rails and a small planet.

**Option A: port `ProcBody`.** Move the pose code to C++ in a custom animation node, and drive a skinned mesh with it.

- It keeps the look the game has now, for every verb.
- The team can test it: give both versions the same input and compare the joint angles.
- The cost is high. The source is about 5,100 lines, and its 19 joints must map to a new skeleton.

**Option B: Motion Matching.** Feed clips and the predicted path to the engine, which then picks the best pose.

- Epic's free Game Animation Sample has over 500 clips and includes ground movement, vaults and climbs [5]. Epic's update for 5.8 includes a pawn that uses Mover [6].
- It suits ordinary ground movement, vaults and ledges.
- Epic's descriptions of the sample list no skating, rail or half-pipe clips. Those need new clips or Option A.

**Option C: Locomotor.** This Control Rig node makes footsteps procedurally. It suits legs that step. It does not make a skating push, so it is a poor match here.

**Recommendation:** start with Option A for the skating cycle and the jump, because the result has a reference to check against. Then test Option B on one case, such as the mantle. Use clips only where they look better.

In both options, Unreal's **Inertialization** node can replace the hand-written smoothing between verbs.

## 11.3 Layer 2: Hands and Feet

The current code solves each limb with `solveTwoBoneIK`. In Unreal, one Control Rig (`CR_WA_Vera`) does this job.

1. **Feet.** Trace down from each foot, then set the foot height and angle from the hit. Lower the pelvis so that both feet can reach. Do not trace on the half pipe or the planet. There, take the surface normal from the movement mode, which already knows it exactly.
2. **Hands.** Send the ledge and pipe data from the mode's state to the rig. The core already has these as `LedgeFrame` (edge point, edge direction, inward direction) and `PipeFrame` (axis, radius, angle).
3. **Timing.** During a mantle or a vault, the pose must use the same progress value as the capsule. The core shares one clock for this, `MoveClock.u`. Keep that rule.

Try two-bone IK first. Use Full-Body IK only where a reach must also move the spine or pelvis, since more solver iterations cost more CPU time [1].

**Motion Warping** can bend a clip's root motion so that it ends at a target [7]. Use it only with Option B clips. The 5.8.1 source has an adapter that joins it to Mover. Test that adapter in 5.9 before the plan depends on it.

## 11.4 Layer 3: Physical Weight

`ProcBody` has ten springs, for lean, bank, landing dip, chest, arm drag, arm lift, hang swing, pelvis drop and head turn and tilt. They are simple, cheap and tuned. Port them first.

Control Rig Physics can then add motion that the springs cannot make. It has four main parts [2]:

| Part | Job |
|---|---|
| Solver | Runs the bodies, in world space, component space or the space of one bone |
| Body | Gives a bone a collision shape and mass |
| Joint | Links two bodies, with limits and a drive toward a target pose |
| Control | Pulls a body toward a target with a set strength and damping |

Start with a scarf. The browser version has one only in an optional look, as a rigid mesh on the chest. It is a safe test, because a bad scarf cannot break the controls.

Proposed rules:

- Run the physics after the IK, so that it follows the final target pose.
- Keep hands and feet out of the simulation while they hold a contact.
- Use few bodies and simple shapes. Do not simulate fingers.
- Reset the solver on respawn and teleport. Then check for a jump in the pose.
- Keep a setting that turns the layer off. Physics must never move the capsule.

## 11.5 The Death Echo

After a death, a red ghost of Vera repeats her last four seconds. `scripts/core/echo.ts` records 30 samples per second, so it keeps 120 samples. Each sample has 83 numbers: position, yaw, pelvis offset and 19 rotations.

An Unreal version can stay this simple:

- Keep a fixed ring buffer of 120 samples in a component (`UWAEchoRecorder`).
- Store the root transform and the final local rotation of each bone.
- On death, freeze the buffer and play it on a second skeletal mesh with a red, see-through material.

Change one thing. The current sample stores yaw only, and the host turns the ghost about the world's up axis. On a small planet, the ghost therefore loses Vera's true tilt. Store a full root rotation instead.

## 11.6 Risks

- **The mesh is new work.** Current Vera is made of separate rigid parts on 19 joints. A skinned character needs a mesh, skin weights and a matching skeleton. Unreal 5.9 can keep quads on import with **Retain Polygons** [4]. This helps editing, but does not do the skinning.
- **Two systems can fight.** If clips, IK and physics all move one hand, the result shakes. Give each bone one owner in each verb.
- **The look can change.** Realistic clips and soft physics can make sharp movement feel slow. Compare input-to-motion time with the current game, not only screenshots.

## Sources

1. Epic, [Control Rig Full-Body IK](https://dev.epicgames.com/documentation/unreal-engine/control-rig-full-body-ik-in-unreal-engine)
2. Epic, [Control Rig Physics API reference](https://dev.epicgames.com/documentation/unreal-engine/API/Plugins/ControlRigPhysics?lang=en-US) (5.9), and the plugin file and headers in the 5.8.1 source
3. Epic, [`FRigUnit_Locomotor`](https://dev.epicgames.com/documentation/unreal-engine/API/Plugins/Locomotor/FRigUnit_Locomotor?lang=en-US) (5.9), and the plugin file in the 5.8.1 source
4. Epic, [Unreal Engine 5.9 Release Notes](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-9-release-notes)
5. Epic, [Game Animation Sample on Fab](https://www.fab.com/listings/880e319a-a59e-4ed2-b268-b32dac7fa016) and [its documentation](https://dev.epicgames.com/documentation/en-us/unreal-engine/game-animation-sample-project-in-unreal-engine)
6. Epic, [Game Animation Sample update for 5.8](https://www.unrealengine.com/tech-blog/download-the-latest-game-animation-sample-project-now-updated-for-ue-5-8)
7. Epic, [Motion Warping](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-warping-in-unreal-engine)
