# Why a 446 mm shortfall needs a 453 mm offcut

This worked example uses published frame dimensions and hypothetical shop inventory. The jobs, stock length, allowance and offcut are illustrative. No customer order, purchase saving or supplier endorsement is claimed.

## Where the lengths come from

The [Jelineq Voron 2.4 frame kit](https://jelineq.com/shop/voron-2-4-3d-printer-frame-kit-set/) and [SPOOL3D Voron 2.4r2 extrusion kit](https://spool3d.ca/voron-2-4r2-aluminum-extrusion-kit/) list the same four selected 20 × 20 mm extrusions for each build size. We use only entries without a drilling or tapping label. That gives four pieces per size out of eighteen. The listings describe different standard finishes. Only the dimensions are borrowed.

## Try it in Jira

Assume one verified compatible profile and finish from a single shop stock, with the example SKU `FRAME-2020`. Use **2,000 mm of usable length per new bar** and **3 mm allowance per piece**. Paste one line as a separate plain paragraph in each of three open Jira work items in the same project. Use your own work item keys in live mode.

| Sample job | Build size | Finished lengths in mm | Including allowances |
|---|---:|---|---:|
| FR-250 | 250 mm | 350, 350, 330, 240 | 1,282 mm |
| FR-300 | 300 mm | 400, 400, 380, 290 | 1,482 mm |
| FR-350 | 350 mm | 450, 450, 430, 340 | 1,682 mm |

```text
RAIL/1 FRAME-2020 350,350,330,240
RAIL/1 FRAME-2020 400,400,380,290
RAIL/1 FRAME-2020 450,450,430,340
```

Plan the jobs together. Try a matching **452 mm** offcut, then **453 mm**. In Jira, enter `FRAME-2020` in **Offcut profile**, reconfirm compatibility and select **Check Jira jobs** after each change. The first plan needs three new bars. The second uses two new bars and consumes the offcut. Look for the first 450 mm piece on the 350 mm job. Its sample ID is `FR-350#1`. In Jira, look for your own job key followed by `#1`.

## Check the minimum by hand

The twelve finished pieces total 4,410 mm. Add 12 × 3 mm to get **4,446 mm**. Each job fits one bar separately. Pooling alone still needs three because two bars provide just 4,000 mm.

An offcut must take at least 446 mm of work. The two smallest pieces together take 243 + 293 = 536 mm. So an offcut up to 452 mm can take at most one piece. The largest single piece it can fit occupies only 433 mm. That leaves at least 4,013 mm for the new bars. The next size is 450 + 3 = **453 mm**.

At 453 mm this allocation fits. Every number below already includes its allowance.

| Stock | Occupied lengths in mm | Used | Left |
|---|---|---:|---:|
| New bar 1 | 453 + 403 + 403 + 383 + 353 | 1,995 | 5 |
| New bar 2 | 433 + 353 + 343 + 333 + 293 + 243 | 1,998 | 2 |
| Offcut | 453 | 453 | 0 |

The 7 mm remainder is a model result. Before fabrication, check stock compatibility, finish, usable ends, tolerances, saw allowance and clamping constraints. This example covers straight lengths only and omits the other kit parts, machining and assembly.
