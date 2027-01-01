# CurlingGame

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/SavieJay/CurlingGame/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/SavieJay/CurlingGame/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Keen Ice** is night curling on a frozen loch, seen from straight above. Settle a plan for the end, read the ice, and bend the line with your brooms.

![The last stone of the match is swept round a red guard, three quarters of a metre off the line it would have kept, to draw for two and the win](screenshots/1-sweeping-past-the-guard.jpg)

- **Every end starts with a plan.** With the hammer you can take two, go for a big end, or blank it and keep the hammer. Without it you steal, raid, or force them to one. Plans you keep earn embers, and embers buy hot brooms, a steady hand, or the vice's own read of the shot.
- **The last stone, chalked up.** Before the final stone of an end the skip draws the ring you have to beat on the house, with what each side of it is worth: in here we win 6–5, out there it is an extra end.
- **Sweeping you can see.** The dotted line is where the stone would have gone, and the strip below shows the whole run from the hack with every swept metre in blue. Scrub ahead of it to carry it on, or brush its top or low edge to bend it round a guard. Each sweeper has their own arms and wind.
- **Ice that remembers.** Frost settles, stones and brooms wear it away, and the next stone runs further and straighter on the worn track.
- **Rivals with habits.** Five rinks, five ring colours: Kettle Row draws and hopes, the Peatcutters hit anything that sits still, the Heronry builds guards, Smithy Lane freezes, and Last Ferry reads worn ice better than you do.
- **The Lantern Bonspiel** across the loch, friendlies of two to eight ends, eight set pieces to solve, and a bench for two.

![The card of the night: every house as it was left, whose plans were kept, and how each curler threw](screenshots/4-the-card-of-the-night.jpg)

**How to play.** Pick a plan with `1` `2` `3`. Move the broom to aim, turn the wheel for weight, right-click to flip the handle. Hold to slide, and let go between the lamps. Then hold and scrub to sweep.

## Where things are

| Folder | What it does |
| --- | --- |
| `game/rules` | The sheet, the hammer, free guards, scoring, club marks |
| `game/physics` | Pebble friction, curl, collisions, the release, frost |
| `game/sweeping` | The two sweepers, their strokes, the bent line, the skip's calls |
| `game/strategy` | Plans for an end, embers, the rival skip, shot and match odds |
| `game/play` | The phases of a throw, from the plan to the measure |
| `game/rinks` | The six rinks, their curlers, ice and manners |
| `game/paint`, `game/hud`, `game/screens`, `game/sound` | What you see and hear |

Plain ES modules, WebGL2 and Web Audio, with no libraries and no network requests. The screenshots are taken from the running game by `tools/take-screenshots.mjs`.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=862jne7r&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
