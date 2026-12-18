# Chapter 1: The Genesis — Vibecoding Under a Contest Deadline

Three facts shaped this engine. AI agents wrote most of it. The contest fixed the date. And the target platform was new to the project, so its rules had to be found by testing.

## 1.1 The Contest

The game is an entry in the Meta Horizon Creator Competition, in the 3D Platformer genre. The project's notes on the rules (`Docs/CONTEST-RULES.md`) list the points that shaped the code:

* **Platform:** the game must be published in Meta Horizon and must be playable on a mobile phone.
* **Deadline:** 18 December 2026, 1:00 PM Pacific time. The published game must not change after that until the winners are announced.
* **Judging:** Player Engagement 30%, Playability 25%, Core Loop Design 20%, Presentation & Polish 15%, Originality 10%.
* **Solo play:** judges play alone, so the game must be complete for one player.

The first commit of the Three.js repository is from 2 December. That left 16 days.

The phone set the controls. The left thumb moves a stick. The right thumb has three buttons, Jump, Crouch and Magnet, and can drag a camera stick on the same half of the screen. Almost every move in Chapter 5 has to fit those three buttons.

## 1.2 How the Agents Worked

The instructions for agents (`AGENTS.md`) name three families of coding agent: Claude, Codex and Neon (a Gemini model). Horizon Studio's own assistant and project sync also pushed changes to the game's repository. The owner set the direction, played builds on a phone, and ruled on anything that changed how the game feels.

The work moved in one loop:

```text
 +-----------------+     +-----------------+     +----------------------+
 | Owner plays on  |---->| Note becomes an |---->| Agent works in its   |
 | a phone, writes |     | issue with a    |     | own pair of          |
 | a note          |     | "Done when" list|     | worktrees            |
 +-----------------+     +-----------------+     +----------+-----------+
          ^                                                 |
          |                                                 v
 +--------+--------+     +-----------------+     +----------------------+
 | New build and   |<----| Land: rebase,   |<----| Second agent on a    |
 | review videos   |     | run the gate,   |     | different model      |
 |                 |     | push            |     | reviews the diff     |
 +-----------------+     +-----------------+     +----------------------+
```

Two habits from this loop matter for the rest of the book:

* **A pair of worktrees.** A change often touches both repositories. Each issue gets a matching checkout of each, so many agents can work at once.
* **Evidence before opinion.** A change lands only after a script plays the game and passes. The owner still judges feel by hand. Chapter 8 describes the checks.

The loop also has a cost. Each agent solves the issue in front of it, and nothing in the gate limits the size of a file. Chapters 5 and 9 show the result.

## 1.3 Two Weeks in Short

The git history gives the order of events:

| Date (2026) | What changed |
|---|---|
| 2 Dec | The Three.js prototype begins with B002, a small test level. An 18-section test course follows the same day. |
| 3 Dec | The core is copied into a Horizon project, and `WorldAboveHost.ts` plays it there. The browser bridge runs the same host script outside Studio. |
| 5 Dec | The Horizon repository becomes the only home of the core. The gate, the guard and the land script arrive. |
| 7 Dec | Cutscenes, menus, volume sliders and the level registry. |
| 8 Dec | Levels as data, the combat rooms, and the level simulator. |
| 9–10 Dec | Level 1: the opening chase, then the boss fought on curved surfaces with their own gravity. |
| 12 Dec | Level 1 gets its baked art. |
| 18 Dec | Global leaderboards, one per chapter. |

## 1.4 Why the Core Left Both Engines

The prototype's first design note (`PITCH.md`) already set the rule: all game logic goes in plain TypeScript with no Three.js import, so it can move to Horizon later.

The rule paid off in the first week. Two things made direct work in Horizon Studio slow for this project:

* **Asset import took time.** Studio checks each uploaded file before a script can use it. A script that named a file too early did not build. Chapter 3 shows how the host deals with this.
* **The project branch could be replaced.** Creating a new Studio project put starter files on the `main` branch in place of the game. This happened twice. The team now keeps its own code on a separate branch, `game`, which Studio does not sync.

So the agents ran the Horizon scripts in a browser instead. The bridge (Chapter 2) supplies the parts of Meta's `meta/worlds` interface that the game uses. An agent can change the core, run the real host script and record a video without opening Studio.

The choice has a limit, and the project's own documents state it: the bridge proves that the code runs in the bridge. It does not prove how the game looks or performs in Horizon. Only a test on a phone can do that.

This history explains much of what follows. The game has its own collision code, so a move never waits for an engine's physics query and runs the same in Horizon, in a browser and in Node.js. Vera is 19 separate rigid parts, one for each joint, and the core works out where each part goes. And `movement.ts` reached about 10,300 lines because the new moves, enemies and bosses of those two weeks kept going into it.
