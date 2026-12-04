# u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4

[![make.fun · u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4](https://make.fun/badge/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4.svg)](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)
[![rank](https://make.fun/badge/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/akhmadfitriyanramadhan23-wq/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)
[![reward](https://make.fun/badge/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/akhmadfitriyanramadhan23-wq/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)

Undervisited Radar — ranks the Roblox games under 25,000 visits most likely
to pass 100,000 visits within 30 days after the snapshot. Entry for the
[make.fun bounty](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)
($500).

## How it works

`main.ts` (Node 22, stdlib only) reads one snapshot JSON from
`/input/<id>.in` and writes `{"ranked": [...]}` (at most 10 eligible game
ids, likeliest first) to `/output/<id>.out`.

The scorer was fitted on the 12 public practice snapshots. Its strongest
signal is **sustained growth**: the log-slope of daily visits fitted
separately over the first and second half of each game's non-zero history,
taking the smaller of the two — steady growers keep climbing, while
one-day spikes, launch ramps that flatten, and games already near their
ceiling do not. Level is scored relative to what the game still needs
(`(100000 - visits) / 30` visits per day), with small boosts from
favorites share and session length and penalties for jumpy histories and
single-day spikes. The week type is read off the snapshot itself (median
growth slope of all games): viral weeks get 10 picks, normal weeks 5,
quiet weeks 2, and a week that looks empty gets an empty list.

Dev results on the 13 public examples: **13/13 pass, total score 9.73**
(ex1 1.00, p01 0.61, p02 0.61, p03 0.77, p04 0.55, p05 0.55, p06 0.45,
p07 0.58, p08 0.86, p09 0.74, p10–p12 1.00). Runs in ~0.2 s per case,
deterministic (two runs write byte-identical output).

## Run it

```sh
node main.ts /input/<id>.in /output/<id>.out
```

With no arguments it reads the first `*.in` file in `/input` and writes the
matching `.out` file in `/output`. No network, no dependencies.
