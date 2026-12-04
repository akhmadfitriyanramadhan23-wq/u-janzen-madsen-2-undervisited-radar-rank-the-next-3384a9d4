// Undervisited Radar: rank the Roblox games most likely to pass 100k visits
// within 30 days after the snapshot.
//
// Idea (fitted on the 12 public practice snapshots): a breakout is a game
// whose daily visits grow *steadily* across the whole 14-day window. The
// single strongest signal is sustained growth: the log-slope of daily
// visits fitted separately over the first and the second half of the
// (non-zero) history, taking the smaller of the two. One-day spikes,
// launch ramps that flatten, and games already near their ceiling score
// low. Level matters relative to what the game still needs
// ((100000 - visits) / 30 per day), favorites share and session length
// add a little staying power, and rough (jumpy) histories are penalised.
// The week type is read off the snapshot itself (median growth slope of
// all games): viral weeks get 10 picks, normal weeks 5, quiet weeks 2,
// and a week that looks empty gets an empty list.
import * as fs from "node:fs";
import * as path from "node:path";

const W_SUS = 6.06, W_SLP = 3.41, W_LVL = 0.32, W_LHI = 1.45;
const W_FAV = 0.10, W_SES = 0.03, W_RGH = 2.24, W_SPK = 0.77;
const W_NEW = -1.60, W_L3N = 0.13;
const TH = { q: -3.91, n: -0.62, v: -2.88 };
const NMAX = { q: 2, n: 5, v: 10 };

function logslope(ys: number[]): number {
  const n = ys.length;
  if (n < 2) return 0;
  let sx = 0, sy = 0;
  for (let i = 0; i < n; i++) { sx += i; sy += Math.log(ys[i] + 1); }
  const mx = sx / n, my = sy / n;
  let cov = 0, v = 0;
  for (let i = 0; i < n; i++) {
    const dx = i - mx;
    cov += dx * (Math.log(ys[i] + 1) - my);
    v += dx * dx;
  }
  return v === 0 ? 0 : cov / v;
}

function clamp(x: number, lo: number, hi: number): number {
  return x < lo ? lo : x > hi ? hi : x;
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

type Game = {
  id: string;
  visits: number;
  favorites: number;
  avg_session_min: number;
  daily_visits: number[];
};

// Log-slope of the non-zero history, discounted when the history is short.
function growthSlope(g: Game): number {
  const d = g.daily_visits;
  let i = 0;
  while (i < d.length && d[i] === 0) i++;
  const nz = d.slice(i);
  const disc = Math.min(nz.length, 7) / 7;
  return clamp(logslope(nz), -0.05, 0.25) * disc;
}

function scoreGame(g: Game): number {
  const d = g.daily_visits;
  const n = d.length;
  let i = 0;
  while (i < n && d[i] === 0) i++;
  const nz = d.slice(i);
  const nzlen = nz.length;
  const half = nzlen >> 1;
  const se = nzlen >= 4 ? logslope(nz.slice(0, half + 1)) : 0;
  const sl = nzlen >= 4 ? logslope(nz.slice(half)) : logslope(nz);
  const disc = Math.min(nzlen, 7) / 7;
  const sus = clamp(Math.min(se, sl), -0.05, 0.3) * disc;
  const slp = clamp(logslope(nz), -0.05, 0.25) * disc;

  const last3 = [d[n - 3], d[n - 2], d[n - 1]].sort((a, b) => a - b);
  const m3 = last3[1];
  const l3 = (d[n - 3] + d[n - 2] + d[n - 1]) / 3;
  const need = (100000 - g.visits) / 30;
  const lrn = m3 / Math.max(need, 1);
  const lvl = Math.log(Math.min(lrn, 0.6) + 0.02);
  const lhi = -Math.log(Math.max(lrn / 0.6, 1));
  const l3n = Math.log(l3 / Math.max(need, 1) + 0.02);

  const fav = Math.log(g.favorites / Math.max(g.visits, 1) + 0.005);
  const ses = Math.min(g.avg_session_min, 25) / 10;

  let rough = 0;
  if (nzlen > 1) {
    let s = 0;
    for (let j = 1; j < nzlen; j++) s += Math.abs(Math.log((nz[j] + 1) / (nz[j - 1] + 1)));
    rough = s / (nzlen - 1);
  }
  const rgh = -Math.min(rough, 0.6);

  const prev = n >= 7 ? d.slice(n - 7, n - 1) : d.slice(0, n - 1);
  const base6 = prev.length ? prev.reduce((a, b) => a + b, 0) / prev.length : 0;
  const spike1 = d[n - 1] / (base6 + 1);
  const spk = -Math.log(Math.max(spike1 / 2.5, 1));

  const nw = nzlen <= 3 ? 1 : 0;
  return W_SUS * sus + W_SLP * slp + W_LVL * lvl + W_LHI * lhi
    + W_FAV * fav + W_SES * ses + W_RGH * rgh + W_SPK * spk
    + W_NEW * nw + W_L3N * l3n;
}

function main(): void {
  let inFile = process.argv[2];
  let outFile = process.argv[3];
  if (!inFile) {
    // The grader mounts the case at /input and /output; under the local
    // process driver those mounts arrive as env vars instead.
    const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
    const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
    const names = fs.readdirSync(inDir).filter((f) => f.endsWith(".in")).sort();
    if (!names.length) {
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, "answer.out"), "[]");
      return;
    }
    inFile = path.join(inDir, names[0]);
    outFile = path.join(outDir, names[0].replace(/\.in$/, ".out"));
  }
  if (!outFile) outFile = inFile.replace(/\.in$/, ".out");
  const snap = JSON.parse(fs.readFileSync(inFile, "utf8"));
  const games: Game[] = snap.games || [];

  const med = median(games.map(growthSlope));
  let week: "e" | "q" | "n" | "v";
  if (med < -0.013) week = "e";
  else if (med >= 0.018) week = "v";
  else if (med >= 0.001) week = "n";
  else week = "q";

  let ranked: string[] = [];
  if (week !== "e") {
    const scored = games
      .filter((g) => g.visits < 25000)
      .map((g) => ({ id: g.id, s: scoreGame(g) }))
      .sort((a, b) => (b.s - a.s) || (a.id < b.id ? -1 : 1));
    ranked = scored
      .slice(0, NMAX[week])
      .filter((x) => x.s > TH[week])
      .map((x) => x.id);
  }
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify({ ranked }) + "\n");
}

main();
