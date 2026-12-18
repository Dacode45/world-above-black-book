# Game Engine Black Book: The World Above

## Why This Book Exists

*The World Above* is a 3D parkour platformer for phones. It was built in December 2026 as an entry for the Meta Horizon Creator Competition. The player guides Vera, who skates, climbs, swings and kicks her way through three chapters.

AI agents wrote most of the code, under the direction of one owner. The code grew fast. On the morning of 18 December 2026 the game held about 57,000 lines of TypeScript: about 44,400 in an engine-free core and about 12,800 in the Meta Horizon host. A second repository adds about 20,000 lines for a browser shell, a level simulator and an older Three.js version of the game.

Speed left marks. The project has a good split between simulation and rendering, and a bot that plays the game before each change lands. It also has one movement file of about 10,300 lines and one animation file of about 5,100 lines.

This book does two jobs:

1. It records how the game works today, including the parts that work badly.
2. It plans a rewrite in **Unreal Engine 5.9**, and says what to keep, what to replace and what to delete.

## What Was Measured

Every size, constant and name in Parts I to III describes two commits from 18 December 2026:

| Repository | Commit | What it holds |
|---|---|---|
| `world-above-horizon` | `c256470` | The game: the core, the Horizon host and the assets |
| `world-above-3js` | `0c3d1e0` | The shell: the browser bridge, the simulator, the old Three.js app, the asset bake and the checks |

Line counts include comments and blank lines. Paths such as `scripts/core/movement.ts` are in the first repository. Paths such as `src/bridge/world.ts` and `scripts/gate.mjs` are in the second. The code has moved on since, so expect small differences.

An AI model drafted this book from an older checkout. Other AI agents then checked the text against the two commits above. They corrected the claims that had gone stale and removed the ones that the code and documents did not support. Where the source comments mark something as a guess about how Horizon Studio behaves, the book says so.

Part IV is a plan. Nobody has built it yet.

## How to Read This Book

* **Part I (Chapters 1–3)** covers how the project began, how the two repositories fit together, and how the game runs inside Meta Horizon.
* **Part II (Chapters 4–8)** covers each system: math and collision, movement, procedural animation, the camera, and the levels with their bots and checks.
* **Part III (Chapter 9)** judges the result: what worked, and what did not.
* **Part IV (Chapters 10–12)** maps the game onto Unreal Engine 5.9: movement, animation and production.
* **Appendix A** lists the source files by group, with a replacement for each group.

If you only want the rewrite plan, read Chapter 9 first and then Part IV.

## About the Title

The title nods to Fabien Sanglard's *Game Engine Black Book* series, which takes apart the engines of *Wolfenstein 3D* and *DOOM*. This book is not part of that series. It has no connection with him, and he has not endorsed it.

This book also has no connection with Meta or Epic Games. Product names belong to their owners.

## Building the Book

The book is an [mdBook](https://rust-lang.github.io/mdBook/) project. You can read the chapters as Markdown in `src/`. To build the web version, install mdBook and run this command in the folder that holds `book.toml`:

```sh
mdbook serve --open
```
