# Chapter 6: ProcBody and Procedural Animation

Vera's moves use no recorded animation clips. `scripts/core/procAnim.ts`, about 5,100 lines, builds her pose on each tick from the state of the body. `echo.ts` replays her last seconds after a fall. The pose responds at once to the controls, but every pose lives in code.

## 6.1 The 19-Joint Skeleton

`ProcBody` poses a fixed tree of 19 joints in character space: +X right, +Y up, -Z forward. The values below are `JOINT_REST_POS` in metres. The drawing shows x and y only.

```mermaid
flowchart TD
  accTitle: The 19 joints and their rest positions, x and y in metres
  head["6 Head<br/>x 0<br/>y 1.625"]
  neck["5 Neck<br/>x 0<br/>y 1.551"]
  chest["4 Chest<br/>x 0<br/>y 1.380"]
  shldL["7 ShldL<br/>x -0.126<br/>y 1.492"]
  elbowL["9 ElbowL<br/>x -0.392<br/>y 1.492"]
  wristL["11 WristL<br/>x -0.621<br/>y 1.492"]
  upper["3 SpineUpper<br/>x 0<br/>y 1.295"]
  middle["2 SpineMiddle<br/>x 0<br/>y 1.209"]
  lower["1 SpineLower<br/>x 0<br/>y 1.124"]
  shldR["8 ShldR<br/>x +0.126<br/>y 1.492"]
  elbowR["10 ElbowR<br/>x +0.392<br/>y 1.492"]
  wristR["12 WristR<br/>x +0.621<br/>y 1.492"]
  pelvis["0 Pelvis<br/>x 0<br/>y 1.098"]
  hipL["13 HipL<br/>x -0.096<br/>y 1.076"]
  kneeL["15 KneeL<br/>x -0.096<br/>y 0.622"]
  ankleL["17 AnkleL<br/>x -0.096<br/>y 0.135"]
  hipR["14 HipR<br/>x +0.096<br/>y 1.076"]
  kneeR["16 KneeR<br/>x +0.096<br/>y 0.622"]
  ankleR["18 AnkleR<br/>x +0.096<br/>y 0.135"]
  head --- neck --- chest
  chest --- shldL --- elbowL --- wristL
  chest --- upper --- middle --- lower --- pelvis
  chest --- shldR --- elbowR --- wristR
  pelvis --- hipL --- kneeL --- ankleL
  pelvis --- hipR --- kneeR --- ankleR
```

The arm joints sit 0.022 m behind the spine, and the leg joints sit 0.015 m in front of it. The code derives the limb lengths from this table:

| Limb | Upper | Lower | Full reach |
|---|---:|---:|---:|
| Leg | 0.454 m | 0.487 m | 0.941 m |
| Arm | 0.266 m | 0.229 m | 0.495 m |

`mirrorKeyPose()` makes a left pose from a right pose. It swaps the joints, keeps the X angle, and changes the sign of the Y angle, the Z angle and the sideways pelvis offset.

## 6.2 The Pose Pipeline

`ProcBody.update` turns the body state into a `PoseFrame`: a pelvis offset, 19 quaternions and four IK targets.

1. **Read the motion.** The code filters the acceleration, tracks the rise and fall of a jump, and advances the stride by the distance covered. A jump or a landing pushes the springs. A harder landing bends the knees more, up to a default of 38°.
2. **Build the verb's pose.** Walk, run and sprint use a **skating cycle** (`updateSkate`, `buildSkatePose`) with its own brake pose. Wall runs and maglev rides share one wall-skating pose. The half pipe has a tuck in `pipePose.ts`. Other moves blend named key poses, such as `POSE_RISE` and `POSE_CROUCH`. Only `pipeWalk` still uses the older four-pose gait with a Catmull-Rom curve.
3. **Add springs.** Six critically damped springs smooth the lean, bank, arm lift, pelvis drop and head. Four bouncing springs add the landing dip, chest motion, arm drag and hang swing.
4. **Fade out the old pose.** When the verb or stage changes, the code stores the rotation from the new pose to the one on screen:

   ```text
   offset = qLog(shown * inverse(target))    at the change
   shown  = qExp(offset) * target            while offset decays to 0
   ```

   This is inertialization. The new pose plays at once, and only the difference fades. The code also keeps the speed of the old motion, up to 10 rad/s, but drops it when it leads away from the new pose. The named half-life is 0.03 to 0.12 s, depending on the change. The fade stops after six half-lives, when about 0.2% is left.
5. **Place the hands and feet.** `computeFK` finds the joint positions, then `solveTwoBoneIK` bends each limb toward its target. Near full reach it eases off over 0.06 m for legs and 0.04 m for arms, so a knee or elbow does not snap straight. A foot can lock to a world position, but a skating foot never does.

The order matters. The fade works on the pose **before** IK. Contacts are solved after it, so a fade does not drag a planted hand off its ledge.

## 6.3 The Death Echo (`echo.ts`)

`EchoRecorder` keeps the last 4 seconds of Vera's motion. It has about 330 lines.

* It records 30 samples a second in a ring of 120 samples. Each sample has 83 floats: position (3), yaw (1), pelvis offset (3) and joint quaternions (76).
* Two fixed `Float32Array` buffers hold the live and frozen samples. Each one takes 39,840 bytes, so the pair takes about 80 KB.
* On a death, it copies the ring in time order. It then loops the copy, with `lerp` for positions and `qSlerp` for joints.

Both hosts draw the echo. The Horizon host draws a figure of blocks and a trail (`scripts/host/fx/deathEcho.ts`). It hides the figure where it would cover Vera.

The format has a gap: it stores yaw but not a full root rotation. The echo of a planet run therefore stands upright in the world, not on the sphere's surface. Store a root quaternion in a new version.

## 6.4 The Limits of This Approach

* **Poses are numbers in code.** A key pose is a table of angles. To judge a change, a person must look at the result, and `HANDOFF.md` asks for a video of each visible change. Node scripts catch some errors. `landing-check.mjs`, for example, fails if a leg joint turns more than 50° in one tick at a landing.
* **Vera is 19 rigid parts.** The hosts place one part per joint and bend no mesh. The parts must overlap at the joints, and no part can bend. A skinned mesh would bend.
* **Contact is calculated, not physical.** Hands and feet aim at points from a ledge, pipe, wall or floor. They feel no force. If the surface data is wrong, the hand goes to the wrong place.
* **Special cases add up.** Grips, ankles, rails, walls and landings each have their own rules and constants. A small change to one move needs checks on the others.

Keep the timing, springs and contact targets as a specification. Chapter 11 shows how to rebuild the pose in Unreal's animation tools, on a skinned mesh that an animator can see while editing.
