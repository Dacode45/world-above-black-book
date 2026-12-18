# Chapter 12: AI Tools, Shipping, and a First Prototype

Unreal Engine 5.9 adds several AI tools. Most of them are **Experimental**. This chapter says what each tool does, where it could help this game, and what to prove before anyone commits to a rewrite.

An Unreal build would be a separate game release. It would not be a Horizon world, so it does not replace the current version.

## 12.1 Animation: GaiA and Kimodo

**GaiA** is a new experimental plugin that makes animation inside Sequencer. NVIDIA's **Kimodo** is its first pose generator. The input can be a text description, a path to follow, or key poses at set frames [1].

Facts to plan around:

- NVIDIA's stand-alone Kimodo guide says that the model needs about 17 GB of video memory when all of it runs on the GPU. With the text encoder on the CPU, it needs less than 3 GB but runs a little slower [2]. These figures are for NVIDIA's tool. Measure the Unreal plugin separately.
- Most Kimodo models use the NVIDIA Open Model license, but one uses an R&D license [2]. Read the license of the exact model before a release.
- NVIDIA describes body motion. Contact with a ledge, pipe or rail still needs cleanup and the IK from Chapter 11.

Use it first for one clip, such as a vault. Compare the time to make and clean that clip with the time to pose it by hand.

**Markerless Motion Capture** is a second source. It is a free plugin in **Beta**. It turns video from one camera into body animation. It supports one performer, a camera that does not move, and Windows only [1]. It could suit gestures and cutscene poses.

## 12.2 AI Agents in the Editor

**Unreal MCP** (Experimental) lets an AI agent use editor tools. In 5.9 it starts with the editor and keeps sessions through a restart. **Unreal Assistant** can connect Claude Code, Codex, Cursor or OpenCode to the editor [1][3][4].

| Tool in 5.9 | What it does | Possible use here |
|---|---|---|
| PerfToolset (Experimental) | Gives agents CPU and GPU profile data, linked to assets | Find which asset costs the most |
| Unreal Insights MCP (Experimental) | Starts, stops and reads traces | Profile each bot run |
| Doodle (Experimental) | Draws notes over the viewport and saves them as bookmarks | Mark a gap or a wall that needs a change |
| Fab toolset (Experimental) | Searches Fab and downloads free or owned assets | Find grey-box parts |
| Unreal Canvas (Experimental) | Makes images, video and meshes from prompts | Try lighting ideas. You pay your own model provider. |
| Python 3.13.17 | Scripts the editor | Build levels from the existing level data |

**Security.** Epic warns that the MCP server has no login. Any program on the computer can call its tools, and so can a page served from the same computer [4]. Use it only on a trusted machine. Keep the project in version control, and read each change.

The best use of scripts is level import. Chapters 1 and 3 are data files. The Drills chapter is built by code, but all three end up in the same `LevelData` form. The Drills chapter has 19 sections, `S01` to `S18` plus `S03B`. A script can read that data and place Unreal actors. The source stays in one place, and the script can run again after each change.

**Rules for agents.** The current code shows why these matter: `movement.ts` grew to about 10,300 lines.

- Give each agent one mode or one tool, with a test that must pass.
- Set a size at which a file needs a review. This book proposes 500 lines for a movement mode.
- Do not let a mode read another mode's private state.
- Do not accept a feel change without a bot run and a human play test.

Use Git with large-file storage. Epic's open-source **Lore** version control also has an Unreal plugin, but Epic calls that plugin experimental [3]. A first prototype does not need it.

## 12.3 Rendering and Platforms

**Desktop.** Epic says that Nanite culling is faster in 5.9, and needs no content changes [5]. MegaLights became production-ready in 5.8 [6]. Large structures and long views fit these features. Virtual shadow maps could also replace the single 56-metre shadow area that the host sets now (`SHADOW_WORLD_SIZE`). These are expectations. Only a profile of the real level can confirm them.

**Browser.** Unreal 5.9 has an experimental web platform on WebAssembly and WebGPU [1][3]. Its limits matter:

- It needs an engine built from source and a C++ project.
- It does not support Nanite, virtual shadow maps or hardware ray tracing.
- Its default build limits the heap to 4 GB.
- It needs a recent browser. The notes list Chromium 133 and iOS 27 as minimums.

The desktop look and the browser look would therefore differ. Do not retire the three.js version on the strength of this feature.

**Audio.** MetaSounds can drive wind, footsteps and rail sounds from speed and surface. Keep the current rule that limits how many effects play at once. It stops small sounds from hiding a threat.

## 12.4 What the First Prototype Must Prove

The current game works on its own platforms, and a rewrite adds nothing for the player at first. So the first prototype must be small, and it must be able to fail.

Build one grey room with `UWAGroundMode` and `UWAFallMode`. Add a flat run, a gap and a ledge, with the heading lock and a simple camera. Use a capsule with no character. The prototype must answer four questions:

1. **Does the jump match?** Play the same recorded input in the core and in Unreal. Compare height, distance and time.
2. **Does it repeat?** Play the recording twice, and at two frame rates. Compare the end positions.
3. **Does it feel right?** Let a person play both versions without being told which is which.
4. **How hard is Mover?** Count the hours lost to missing features, crashes and API gaps.

If the answer to 1 or 2 is no and a week of work does not fix it, test CMC. If both fail, stop the rewrite.

## 12.5 An Unproven Plan

This order is a proposal. It has no dates, because no one has measured the work. The check for each step must pass before the next step starts.

| Step | Build | Check |
|---|---|---|
| 1 | The prototype in 12.4 | All four questions have answers |
| 2 | Level import, and the sections `S01` to `S09` without the half pipes (`S03`, `S03B`) and the pipe chain (`S07`). Slide, wall, ledge and mantle modes. | A bot clears each section through the human input filter |
| 3 | Vera's mesh, the `ProcBody` port, hand and foot IK | Side-by-side video with the current game for each verb |
| 4 | Pipes, rails, maglev walls, anchor, slingshot and dive kick | A bot clears the whole Drills chapter |
| 5 | Half pipe and small planet | No camera flip at a pole. The bot lands tricks and planet kicks. |
| 6 | Chase, boss sphere, enemies and missiles as actors | Movement code has no enemy logic. Bots clear the other two chapters. |
| 7 | Art, sound, physics layer and profiling | Frame time holds on the chosen target machine |

Port `HumanInputFilter` early, in step 2. It limits a bot to human input: the stick turns at most 360° per second, reactions take at least 0.15 s, and button timing has an error of up to 0.10 s. A bot without these limits can pass a level that a person cannot.

Bots do not judge feel. A person must play each step too.

## 12.6 Risks

- **Many experimental parts.** The plan touches Mover, GaiA, MCP and the web platform. Only Mover is on the main path. The others must stay easy to remove.
- **Double upkeep.** During the rewrite, two versions of the game exist. Freeze the features of one, or the target keeps moving.
- **Hidden behaviour.** Thousands of lines hold small fixes from play tests. Some have no test. Read the old code for each verb before you replace it.
- **License terms.** Check the current Unreal license, and the terms of each Fab asset and AI model, before a release.

## Sources

1. Epic, [Unreal Engine 5.9 Release Notes](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-9-release-notes) (GaiA, Markerless Motion Capture, the MCP toolsets, Doodle, Unreal Canvas, Web Platform, Python)
2. NVIDIA, [Kimodo quick start](https://research.nvidia.com/labs/sil/projects/kimodo/docs/getting_started/quick_start.html). See also NVIDIA's [note on the Unreal integration](https://developer.nvidia.com/blog/whats-new-for-game-developers-ai-animation-and-rtx-tools-2/) (November 24, 2026).
3. Epic, [Unreal Engine 5.9 Released](https://forums.unrealengine.com/t/unreal-engine-5-9-released/2880274) (December 10, 2026)
4. Epic, [Run External AI Agents in the Unreal Assistant Panel](https://dev.epicgames.com/documentation/unreal-engine/run-external-ai-agents-in-the-unreal-assistant-panel-in-unreal-engine?lang=en-US)
5. Epic, [Unreal Engine 5.9 is here](https://www.unrealengine.com/news/unreal-engine-5-9-is-now-available)
6. Epic, [Unreal Engine 5.8 Released](https://forums.unrealengine.com/t/unreal-engine-5-8-released/2729274)
