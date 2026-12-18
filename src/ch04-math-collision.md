# Chapter 4: Coordinate Systems, Math, and the Custom Collision World

The game uses two frames that face opposite ways, and a mix-up between them gives a sign error. Learn both before you move the game to Unreal Engine, which is **left-handed and Z-up**.

## 4.1 Two Coordinate Frames

The header of `scripts/core/types.ts` defines both frames. They are right-handed, Y-up, and in metres.

```text
  WORLD SPACE (right-handed, Y-up)      CHARACTER SPACE (right-handed, Y-up)
  yaw = 0 faces +Z                      origin = midpoint between the feet
                                        forward = -Z, right = +X

           +Y (up)                                 +Y (up)
            |                                       |
            |   +Z (forward, yaw 0)                 |   -Z (forward)
            |  /                                    |  /
            | /                                     | /
  +X -------+------- -X                   -X -------+------- +X
  (left)   /         (right)              (left)   /         (right)
          /                                       /
        -Z (behind)                             +Z (behind)

  The slanted axis points away from you at its upper end.

  forward(yaw) = ( sin(yaw), 0,  cos(yaw))
  left(yaw)    = ( cos(yaw), 0, -sin(yaw))
  right(yaw)   = (-cos(yaw), 0,  sin(yaw))

  character -> world: rotate about +Y by (yaw + PI), then add the position
```

A cross product confirms the handedness. In a right-handed Y-up frame, `forward x up = right`. In world space at yaw 0, `(+Z) x (+Y) = -X`, which is right. In character space, `(-Z) x (+Y) = +X`, which is also right.

Three rules follow:

* World forward at yaw 0 is **+Z**, but character forward is **-Z**. Each host therefore turns the character root by `yaw + PI`. On a planet, the host uses the planet's own root rotation instead.
* Positive yaw turns Vera to her **left**. Yaw +90° faces +X.
* `procAnim.ts` writes joint angles as `[x, y, z]` degrees and composes them as **`Q = Qx * Qy * Qz`**. The joint quaternions in `PoseFrame.joints` are stored with **`w >= 0`**.

### Moving to Unreal's Frame

| Property | Core | Unreal Engine |
|---|---|---|
| Handedness | Right-handed | **Left-handed** |
| Up axis | `+Y` | **`+Z`** |
| Character forward | `-Z` (world `+Z` at yaw 0) | **`+X`** |
| Character right | `+X` (world `-X` at yaw 0) | **`+Y`** |
| Positive yaw | Turns left | **Turns right** |
| Unit | 1 metre | **1 centimetre** |

Each frame has its own mapping:

| Quantity | From world space | From character space |
|---|---|---|
| Position, in cm | `100 * (z, -x, y)` | `100 * (-z, x, y)` |
| Quaternion `(x, y, z, w)` | `(-z, x, -y, w)` | `(z, -x, -y, w)` |
| Yaw | `-yaw` | does not apply |

Both mappings change the handedness:

* **Rotations:** convert the quaternions, not the Euler triples. The vector part of a quaternion goes through the axis map and then changes sign.
* **Cross products:** swap the two operands.
* **Meshes:** reverse the triangle winding, unless the importer does it.

Multiply only values that contain a length by 100: distances, speeds and accelerations. The fall gravity of 38.0 m/s² becomes 3,800 cm/s². Do not scale times, angles, ratios, frequencies or spring rates.

## 4.2 The Math Kernel (`math.ts`)

`math.ts` has about 560 lines. Most helpers write into an object that the caller passes in, so they create no garbage.

* **Springs:** `springCrit` solves a critically damped spring. `springBounce` takes a frequency in Hz and a damping ratio. Both use the exact solution for a goal that stays constant during the step. One step of 0.12 s and 100 steps of 1.2 ms therefore give the same result, and a long step cannot make the spring blow up.
* **The half-life is only a name:** `springCrit` sets its rate to about `2 * ln(2) / halfLife`. From rest, about 60% of the offset still remains after one named half-life. Half remains after about 1.21 of them. `damp` is a simpler filter, and its half-life is exact. Copy the formula, not only the number, or the port will feel different.
* **Rotation vectors:** `qLog` turns a quaternion into a rotation vector, and `qExp` turns it back. Chapter 6 uses them to fade between poses.

The camera's own spring, `stepCritW`, takes a rate in rad/s instead. Check the damping definition of any Unreal spring before you reuse a constant.

## 4.3 The Collision World (`level.ts`)

The core must run the same way in Node.js, in a browser and in Horizon, so it carries its own collision code. It asks the host's physics engine nothing. `level.ts` has about 950 lines. The primitives are in `types.ts`:

1. **`BoxPrim`** is an oriented box. It has yaw and pitch, but no roll. It also holds gameplay data, such as `collidable`, `climbable`, `noMantle`, `blueWall`, `lowCeiling`, `surfaceIntent` and `blocksSight`.
2. **`PipePrim`** is a line segment with a radius. Its flags say how Vera can use it. The body does not collide with pipes; she grabs them.
3. **`ShellPrim`** is a cylinder wall. Only the internal B002 level uses one.

Two systems use formulas in place of boxes. `halfPipe.ts` (about 1,200 lines) describes a half pipe by the distance along its axis and across its curve. `planet.ts` (about 850 lines) pulls Vera toward the centre of a sphere and turns her up axis with the surface.

### How the Queries Work

* **`closestPointOnBox`** moves a point into the box's frame, clamps it to the box and moves it back. `pointInBox` is a separate, axis-aligned test for triggers and camera volumes.
* **`raycastLevel`** checks every box in a **linear scan**. There is no BVH, octree or grid. A ray that starts inside a box does not hit that box.
* **`BodyController.integrateAndCollide`** moves the body, then pushes it out of the boxes. It scans every box up to twice in each 1/120 s step. A contact normal with `y > 0.65` counts as ground.

| Level | Boxes | Solid boxes | Pipes |
|---|---:|---:|---:|
| Ascent (Level 1) | 554 | 433 | 11 |
| Drills (the training course) | 1,459 | 312 | 14 |
| Live Fire (the combat level) | 71 | 56 | 0 |

### Known Limits

* **No sweep:** the body tests only where it lands, not the path it took. At the fall cap of 20 m/s, one step covers 16.7 cm, and the body radius is 30 cm. A sphere's centre could pass a face in one step only above 36 m/s. The method is safe only because the speeds are capped.
* **Not a true capsule:** the body is three spheres at the bottom, middle and top. A thin edge that fits between two spheres can sink about 15 cm into a standing Vera.
* **Many special moves skip this test:** wall runs, mantles, pipe moves, rails and planet runs set the position by their own rules.
* **Some dressing has no collider:** `dressingColliders.ts` gives a collider to solid dressing that Vera can reach from a floor. The rule skips a box whose top is below the nearby floors. In the training course, 21 of the 22 low catch decks have no collision, so Vera falls through them.

An engine with swept capsule queries and a spatial index replaces most of this chapter. Keep the gameplay data and attach it to the level actors.
