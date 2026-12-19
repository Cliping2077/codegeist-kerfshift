# Can a 2,049 mm offcut cover a 1,042 mm shortfall?

[Run the editable order](https://cliping2077.github.io/codegeist-kerfshift/#factory). Select **2049 mm**, then **2050 mm**. The first choice opens three new bars. The second opens two and consumes the offcut.

## The order

Araujo-Machado et al., [Aluminum bar cutting optimization for door and window manufacturing](https://doi.org/10.15446/dyna.v87n212.82636), DYNA 87 (212), 2020, [page 158, Table 1, items 11–13](https://revistas.unal.edu.co/index.php/dyna/article/download/82636/74096#page=4). Section 4.1 describes a metalworking firm's order. We selected three consecutive lines with their full quantities that fit the app's twelve-piece limit. The article considers stock of 5.1 and 6.1 metres.

We use the published lengths and counts. We model a compatible material, one stock length at a time, a 3 mm per-piece allowance, the presence of an offcut, and an illustrative profile code. Each work item represents one line of the same order. The firm did not use Kerfshift. This replay measures a modeled stock decision and provides no evidence of purchases or customer savings.

To repeat in Jira, create three open test items in one project. Use one plain paragraph per item.

```text
RAIL/1 DYNA-AL 1022,1022
RAIL/1 DYNA-AL 1030,1030,1030,1030
RAIL/1 DYNA-AL 1262,1262,1262,1262
```

Set usable bar to **5100** and per part to **3**. For the offcut use the same profile. Confirm the modeled compatibility after each change. In Rovo, ask Kerfshift Planner to run `sample-factory` with a 2050 mm offcut. The sample keys DY-11, DY-12 and DY-13 stand in for your Jira keys.

## Check it by hand

The ten pieces occupy 11,212 + 30 = 11,242 mm. Two bars provide 10,200 mm. The 1,042 mm deficit understates the length needed. Even five copies of the shortest piece would take 5 × 1,025 = 5,125 mm. Two bars take at most eight pieces. The offcut must hold at least two pieces, so its minimum is 2 × 1,025 = 2,050 mm.

- Move both line 11 pieces to that offcut.
- Four pieces at 1,265 mm use 5,060 mm of the first bar.
- Four at 1,033 mm use 4,132 mm of the other. The two bars have 40 mm and 968 mm left.

With no allowance the threshold falls to 2,044 mm. With 6,100 mm bars and the 3 mm allowance, two new bars already suffice. A 2,050 mm remnant then gives no further reduction. Run `node docs/factory-case.mjs` from the repository root for all three checks. Before fabrication verify compatibility, tolerances and machine limits independently.

## What happens beyond the ten pieces?

We transcribed all 104 lines of Table 1 and checked the totals of 323 pieces and 1,002,904 mm of finished material. We used the same solver in a separate offline experiment with 27 batches. The interactive app still takes up to twelve parts from six jobs at a time.

| Order of pieces | Per piece | New bars without reuse | New bars with reuse |
|---|---:|---:|---:|
| Published | 3 mm | 220 | 218 |
| Reversed | 3 mm | 220 | 217 |
| Published | 0 mm | 219 | 217 |
| Reversed | 0 mm | 219 | 216 |

These are modeled counts under our own batching policy. The baseline uses the same solver, batches and stock lengths with no carry-over. The paper's optimizations have different objectives. The table above does not measure the company's process or imply an improvement over the paper.

We expand each line by quantity, then take at most twelve consecutive pieces across at most six lines. We use 5,100 mm bars unless an individual part with its allowance requires 6,100 mm. We assume compatible stock. The rack starts empty. Each batch may use the shortest eligible remnant on the rack that replaces one bar and is shorter than the chosen stock. Leftovers over 500 mm return to the rack. The script checks inventory limits and total material balance. It does not optimize across batches.

To repeat with a local copy of the source data, transcribe Table 1 into a JSON array of triples `[line number, quantity, finished length in mm]` in line-number order. Read down the left half of the table, then the right. Run `node docs/order-replay.mjs path/to/order.json` with Node 24. The full source table is not redistributed.
