// Reproduce from the repository root with Node 24. No dependencies or network.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const engine = pathToFileURL(resolve('src/reference/engine.mjs'));
const { solve } = await import(engine.href);
const seed = 20261219;
const stocks = [100, 3000, 6000, 20000, 'random'];
const profiles = ['uniform', 'short', 'long', 'catalogue'];
const sizes = [3, 6, 9, 12];
const repeats = 25;
const sku = 'STUDY';
const sum = values => values.reduce((a, b) => a + b, 0);

// Mulberry32. Reject the incomplete final interval for inclusive integer draws.
let state = seed;
function draw(lo, hi) {
  const width = hi - lo + 1;
  const end = Math.floor(2 ** 32 / width) * width;
  while (true) {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const u = (t ^ (t >>> 14)) >>> 0;
    if (u < end) return lo + (u % width);
  }
}

function generate(stock, profile, count) {
  const stockMm = stock === 'random' ? draw(100, 20000) : stock;
  const kerfMm = draw(0, 20);
  const max = stockMm - kerfMm;
  const length = {
    uniform: () => draw(1, max),
    short: () => draw(1, Math.floor(2 * max / 5)),
    long: () => draw(Math.floor(stockMm / 2) + 1, max),
    catalogue: () => Math.floor(draw(1, 10) * max / 10),
  }[profile];
  const n = draw(2, Math.min(count, 6));
  const jobs = Array.from({ length: n }, (_, i) =>
    ({ key: 'JOB-' + (i + 1), sku, mm: [length()] }));
  for (let i = n; i < count; i++) jobs[draw(0, n - 1)].mm.push(length());
  return { stockMm, kerfMm, jobs, offcut: { sku, mm: draw(1, stockMm - 1) } };
}

function ffd(items, stock, offcut = 0) {
  const free = offcut ? [offcut] : [];
  for (const item of items) {
    const bin = free.findIndex(x => x >= item);
    if (bin < 0) free.push(stock - item);
    else free[bin] -= item;
  }
  return free.length - Number(offcut > 0);
}

// Independent bin placement oracle. No engine calls, subset masks or DP table.
// Bins with equal remaining capacities are interchangeable for feasibility.
function fits(items, stock, count, offcut = 0) {
  if (sum(items) > stock * count + offcut) return false;
  const free = Array(count).fill(stock);
  if (offcut) free.push(offcut);
  function visit(index) {
    if (index === items.length) return true;
    const size = items[index];
    for (let i = 0; i < free.length; i++) {
      if (free[i] < size || free.indexOf(free[i]) !== i) continue;
      free[i] -= size;
      if (visit(index + 1)) return true;
      free[i] += size;
    }
    return false;
  }
  return visit(0);
}

function fewest(items, stock) {
  for (let n = Math.ceil(sum(items) / stock); n <= items.length; n++) {
    if (fits(items, stock, n)) return n;
  }
  assert.fail('Every generated piece must fit one full bar');
}

function minimumOffcut(items, stock, pooled) {
  let lo = 0; // pooled - 1 bars alone are insufficient
  let hi = stock; // adding one more full bar always works
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (fits(items, stock, pooled - 1, mid)) hi = mid;
    else lo = mid;
  }
  return hi === stock ? null : hi;
}

function checkLayout(input, plan, expectedBars, usedOffcut) {
  const { jobs, stockMm, kerfMm, offcut } = input;
  const pending = new Map(jobs.flatMap(job =>
    job.mm.map((mm, i) => [job.key + '#' + (i + 1), mm])));
  const finished = sum([...pending.values()]);
  const allowance = pending.size * kerfMm;
  assert.equal(plan.newBars, expectedBars);
  assert.equal(plan.offcutGain, Number(usedOffcut));
  assert.equal(plan.bars.filter(b => b.type === 'new').length, expectedBars);
  assert.equal(plan.bars.filter(b => b.type === 'offcut').length, Number(usedOffcut));
  assert.equal(plan.bars.length, expectedBars + Number(usedOffcut));
  for (const bar of plan.bars) {
    assert.ok(bar.parts.length);
    assert.equal(bar.capacityMm, bar.type === 'new' ? stockMm : offcut.mm);
    for (const part of bar.parts) {
      assert.equal(pending.get(part.id), part.mm);
      assert.ok(part.id.startsWith(part.key + '#'));
      assert.equal(part.usedMm, part.mm + kerfMm);
      assert.ok(pending.delete(part.id));
    }
    assert.equal(bar.usedMm, sum(bar.parts.map(p => p.mm + kerfMm)));
    assert.ok(bar.leftMm >= 0);
    assert.equal(bar.leftMm + bar.usedMm, bar.capacityMm);
    if (bar.type === 'offcut') {
      assert.equal(bar.usedMm, plan.minOffcutMm);
      assert.deepEqual(bar.parts.map(p => p.id).sort(), [...plan.rescueIds].sort());
    }
  }
  assert.equal(pending.size, 0);
  assert.equal(plan.finishedMm, finished);
  assert.equal(plan.allowanceMm, allowance);
  assert.equal(plan.requiredMm, finished + allowance);
  assert.equal(plan.remainderMm, sum(plan.bars.map(b => b.leftMm)));
  assert.equal(finished + allowance + plan.remainderMm,
    expectedBars * stockMm + (usedOffcut ? offcut.mm : 0));
}

const checks = { batches: 0, layouts: 0, thresholdPairs: 0, noShortcut: 0 };
const examples = {};
function evaluate(input) {
  const { jobs, kerfMm, stockMm: stock, offcut } = input;
  const longest = (a, b) => b - a;
  const groups = jobs.map(job => job.mm.map(x => x + kerfMm).sort(longest));
  const items = groups.flat().sort(longest);
  const byJob = groups.map((group, i) => ({ key: jobs[i].key, bars: fewest(group, stock) }));
  const separate = sum(byJob.map(job => job.bars));
  const pooled = fewest(items, stock);
  const threshold = minimumOffcut(items, stock, pooled);
  const heuristic = ffd(items, stock);
  const heuristicWithOffcut = Math.min(heuristic, ffd(items, stock, offcut.mm));
  const plans = new Map();
  function check(mm) {
    if (plans.has(mm)) return plans.get(mm);
    const canUse = threshold !== null && mm >= threshold;
    const request = { jobs, kerfMm, stockMm: stock, offcut: mm ? { sku, mm } : null };
    const plan = solve(request);
    assert.deepEqual(plan.byJob, byJob);
    assert.equal(plan.separateBars, separate);
    assert.equal(plan.pooledBars, pooled);
    assert.equal(plan.poolingGain, separate - pooled);
    assert.equal(plan.minOffcutMm, threshold);
    checkLayout(request, plan, pooled - Number(canUse), canUse);
    plans.set(mm, plan.newBars);
    checks.layouts++;
    return plan.newBars;
  }
  check(0);
  const withOffcut = check(offcut.mm);
  if (threshold === null) {
    check(stock - 1);
    checks.noShortcut++;
  } else {
    check(threshold - 1);
    check(threshold);
    checks.thresholdPairs++;
  }
  const [quarterWins, halfWins, threeQuarterWins] = [1, 2, 3].map(n =>
    pooled - check(Math.floor(n * stock / 4)));
  assert.ok(separate >= pooled && heuristic >= pooled && heuristicWithOffcut >= withOffcut);
  assert.ok(quarterWins <= halfWins && halfWins <= threeQuarterWins);
  checks.batches++;
  const flags = {
    noGain: separate === withOffcut,
    poolingWins: pooled < separate,
    offcutWins: withOffcut < pooled,
    ffdGaps: heuristic > pooled,
    ffdWithOffcutGaps: heuristicWithOffcut > withOffcut,
    noUsefulOffcut: threshold === null,
  };
  for (const [name, match] of Object.entries(flags)) {
    if (match && !examples[name]) {
      examples[name] = { batch: checks.batches, stock, kerfMm, jobs: jobs.map(j => j.mm),
        offcutMm: offcut.mm, threshold, separate, pooled, withOffcut, heuristic, heuristicWithOffcut };
    }
  }
  return { separate, pooled, withOffcut, heuristic, heuristicWithOffcut,
    ...flags, quarterWins, halfWins, threeQuarterWins };
}

const inputs = createHash('sha256');
const totals = {};
const byProfile = {};
const bySize = {};
const byStock = {};
function add(group, scores) {
  for (const [name, value] of Object.entries({ cases: 1, ...scores })) {
    group[name] = (group[name] ?? 0) + Number(value);
  }
}
for (const stock of stocks) for (const profile of profiles) for (const size of sizes) {
  for (let i = 0; i < repeats; i++) {
    const input = generate(stock, profile, size);
    inputs.update(JSON.stringify(input) + '\n');
    try {
      const scores = evaluate(input);
      add(totals, scores);
      add(byProfile[profile] ??= {}, scores);
      add(bySize[size] ??= {}, scores);
      add(byStock[stock] ??= {}, scores);
    } catch (err) {
      console.error('Failure on batch', checks.batches + 1, JSON.stringify(input));
      throw err;
    }
  }
}
assert.equal(checks.batches, 2000);
assert.equal(checks.thresholdPairs + checks.noShortcut, checks.batches);
assert.equal(byProfile.long.poolingWins, 0);
assert.equal(totals.pooled - totals.withOffcut, totals.offcutWins);
const report = {
  study: 'Synthetic batches v1', seed, stocks, profiles, sizes, repeats,
  engineSha256LF: createHash('sha256').update(readFileSync(engine, 'utf8').replaceAll('\r\n', '\n')).digest('hex'),
  inputSha256: inputs.digest('hex'), checks, totals, byProfile, bySize, byStock, examples,
};
if (process.argv[2] === '--check') {
  const record = JSON.parse(readFileSync(new URL('batch-study.json', import.meta.url), 'utf8'));
  assert.deepEqual(report, record);
  console.log('Reproduced', checks.batches, 'synthetic batches and', checks.layouts, 'validated layouts.');
} else {
  console.log(JSON.stringify(report, null, 2));
}
