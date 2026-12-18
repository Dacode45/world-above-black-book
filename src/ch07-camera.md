# Chapter 7: AutoCamera, ControlBasis, and the Kite Drone

A phone player steers with one thumb. If the camera turns while the stick is held, the same thumb position can suddenly mean a new direction. `scripts/core/camera.ts`, about 3,100 lines, frames the route and protects the player's line.

## 7.1 Follow the Body, Not the Bones

The file header states the main rule:

> *Follows capsule only (feet + 1.0m hip height, -0.3m in slide/chute); never reads bones.*

The pelvis moves with each stride, landing and mantle. A camera that read it would shake. `AutoCamera` follows `body.pos` with critically damped springs: 18 rad/s across the ground, 8 rad/s in height and 2.4 rad/s in yaw. One extra spring dips the view when Vera lands faster than 7 m/s. The comfort setting turns that dip off.

## 7.2 ControlBasis: Keep the Player's Heading

The core reads the stick against a `ControlBasis`, not always against the live camera. The default rule has four parts:

1. A new push of the stick stores the camera's flat heading at that moment.
2. While the player holds the stick, that heading stays, whatever the camera does.
3. When the stick drops below 0.18, the heading unlocks at once.
4. On the ground, a stick turn of 42° or more takes the camera's new heading. This does not happen in the air or during a committed move.

```mermaid
flowchart TD
  accTitle: When Vera keeps her line and when the camera's heading applies
  hold["hold the stick"] --> corner["the camera<br/>turns a corner"] --> keep["Vera keeps<br/>her line"]
  release["let go, or turn the<br/>stick 42 degrees"] --> applies["the camera's<br/>heading applies"]
```

Ring lanes and curved half pipes are exceptions. The path itself turns there, so they always use the live heading.

`camera.ts` also holds an older rule: lock after a 45° swing, wait 0.6 s, then turn back at 60°/s. It runs only when `stickHeadingLockEnabled` is off. The default is on, so do not port the old rule by mistake.

Port the default rule to Unreal in the code that produces movement input. The usual pattern of adding input along the camera's forward vector does not include it.

## 7.3 Camera Volumes and Rigs

A level places camera volumes. `selectVolume()` picks the volume with the highest priority that contains Vera's hip point. During many air and wall moves, the camera waits before it changes volume. The level data can ask for 12 kinds of rig:

| Rig | What it does |
|---|---|
| `follow` | Follows from behind |
| `profile` | Films from the side |
| `track` | Moves along with her and can look at a fixed target |
| `reveal` | Frames a landmark |
| `vista` | Holds a fixed position and target |
| `pipe` | Rides down the axis of a half pipe |
| `watch` | Stays in one spot and looks at her |
| `shoulder` | Looks over her shoulder |
| `closeup` | Stays near her face |
| `orbit` | Circles her |
| `rail` | Moves on a line between two points |
| `chase` | Stays ahead of her and looks back |

The default `follow` rig sits 3.95 m behind her, pitched 13.5° down, with a 58° field of view. Its automatic turn is limited to 55°/s. It ignores small height changes, and it waits 1.6 s before it turns around for a player who runs toward it. Planet runs, cutscene shots and arc flights have their own framing code on top of these rigs.

### Special Cases

* **Low tunnels:** the view blends to first person in 0.40 s when she crouches in a tunnel, or slides there below 5.5 m/s. The hosts hide her body when the blend passes 0.65.
* **Big drops:** when she falls more than 2 m below her last ground, the vertical spring gets faster and the view gets flatter, at most 11° down. The code also keeps her chest near the middle of the screen.
* **Walls in the way:** rays pull the camera in fast (rate 25) and let it out slowly (rate 4). The camera stays at least 0.8 m away. A level can also let the camera rise over an obstacle, which Level 1 does. `vista` and `profile` shots skip this test.
* **Manual camera:** the camera stick takes full control until the next checkpoint or respawn.

### Known Limits

The rays use the linear scan from Chapter 4, and the camera can cast several per frame. Only boxes that are solid or marked `blocksSight` can stop a ray, so a mesh with no such box is invisible to the camera. Some rules still name one volume: `cam_s13_maglev` and `cam_s11_shaft` appear in the code. Those choices belong in the volume data.

## 7.4 The Kite Drone

`AutoCamera` also moves **Kite**, the small drone that flies with Vera. A 7 rad/s spring pulls it to a spot beside her. It tilts 18° when it clicks, and it waits at eye level while she climbs a cable.

The camera code already knows what is on screen, so this is convenient. It also ties a character to the camera, and a change to one can break the other. In Unreal, make Kite its own actor. Let it read the camera's position, but do not let the camera own it.
