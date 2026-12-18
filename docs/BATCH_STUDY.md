# How often does pooling change a plan?

This is a synthetic comparison of planning rules. It measures new bars opened under a simplified model. It cannot estimate customer savings, order frequency, saw time, scrap value or available inventory. One optional offcut is consumed whenever it replaces a new bar.

**Pooling reduced the new bar count in 1,139 of 2,000 batches.** After pooling, a matching offcut of independently drawn length replaced one new bar in 891 batches. These groups overlap. In 465 batches neither step reduced the count.

| Workload | Batches | Fewer bars from pooling | Further reduction from offcut | Neither helped |
|---|---:|---:|---:|---:|
| Uniform | 500 | 354 | 234 | 68 |
| Short | 500 | 438 | 229 | 25 |
| Long | 500 | 0 | 191 | 309 |
| Catalogue | 500 | 347 | 237 | 63 |
| All | 2,000 | 1,139 | 891 | 465 |

Across batches, job-by-job plans opened 11,648 new bars. Pooled plans opened 9,758. Pooled plans with the optional offcut opened 8,867 and consumed 891 offcuts. These totals count bars of different lengths equally.

**Offcut length matters.** A quarter-length offcut helped 177 batches. A half-length offcut helped 656. A three-quarter-length offcut helped 1,697. In two batches even an offcut one millimetre shorter than a new bar could not help. The independent search agreed with all 2,000 thresholds including those two cases. All 13,923 plan checks passed.

**A simple heuristic usually tied.** Exact packing beat first-fit decreasing in 9 of 2,000 pooled batches without an offcut and 13 of 2,000 with the same offcut available. Most of the observed change came from sharing stock between jobs and making an offcut available. The exact search also answers the inverse question a planner can take to the rack. How short can that offcut be?

## Check the first generated batch by hand

With 100 mm stock and 2 mm per piece, job 1 needs 22 mm and job 2 needs 32 and 80 mm. Including allowances gives 24, 34 and 82 mm. Separate jobs open three bars. Pooling opens two. To get down to one new bar with an offcut under 82 mm, the 82 mm piece must stay on new stock. Its 18 mm remainder fits neither other piece. The offcut must therefore take both smaller pieces from different jobs. A 57 mm offcut fails and 58 mm works.

## Protocol fixed before the first run

Use all 2,000 generated cases, with 25 repeats for every combination below. Include ties and cases with no useful offcut. The six-part video example is not an input.

| Dimension | Values |
|---|---|
| Usable length L in mm | 100, 3,000, 6,000, 20,000, or a fresh uniform draw from 100 through 20,000 |
| Parts in the batch | 3, 6, 9, 12 |
| Finished lengths, where M is L minus the allowance | Uniform from 1 to M, short from 1 to floor(0.4 M), long from floor(L/2) + 1 to M, or a repeated-size catalogue drawn from floor(j M/10) for j from 1 to 10 |

Use one compatible SKU. Draw one allowance from 0 through 20 mm for the batch. Choose 2 through min(6, part count) jobs. Give each job one piece, then assign each remaining piece to a random job. Draw one matching offcut independently from 1 through L − 1 mm. All random draws use inclusive discrete uniform ranges and the fixed generator in [the script](batch-study.mjs), seeded with 20261219. These are deliberately different workloads with equal weight. The long group is a negative control for pooling since no two pieces fit together.

## Comparisons

1. Minimize new bars for each job separately, then pool the same jobs. Neither plan gets an offcut.
2. Compare the pooled plan with and without the independently drawn offcut. Also evaluate fixed offcuts of one quarter, one half and three quarters of L, rounded down.
3. Compare exact packing with first-fit decreasing (FFD) on the same pooled parts. FFD takes the longest remaining piece and uses the first bar with room. With an optional offcut, FFD keeps the better count of ignoring it or trying it first.

Each case also runs a separate placement search. It fills bins recursively and binary searches the integer length of a useful offcut. A shorter offcut can replace at most one new bar, since a full bar could always hold its pieces. Check the engine at the exact threshold and one millimetre below it, or at L − 1 if no shorter offcut can help. A zero-length test means no offcut. Validate part identities, capacities and material balances on the resulting plans.

From the repository root with Node 24, run `node docs/batch-study.mjs --check` to compare the result with [the recorded JSON](batch-study.json). No packages, account or network are needed. Omit `--check` to print JSON. The first matching examples of no gain, a gain from pooling, an offcut gain and a gap from FFD are included for inspection.
