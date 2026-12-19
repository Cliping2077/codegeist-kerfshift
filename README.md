# Kerfshift

**Can one millimetre force a whole new bar off the rack?** This Jira Cloud app helps exhibit fabricators answer that question across jobs. It finds the shortest matching offcut that can save a new bar and identifies exactly which pieces to move.

[Try the interactive sample](https://cliping2077.github.io/codegeist-kerfshift/) · [Watch the 2m34s Jira and Rovo demonstration](https://youtu.be/wMq9a8RhbAY) · [English captions](docs/kerfshift.en.srt) · [Sample board](docs/sample.png) · [Privacy](PRIVACY.md) · [Evaluation terms](TERMS.md)

![Jira board and Kerfshift Planner agree on the same offcut and work item](docs/jira-rovo.jpg)

**Cloud check, 18 December 2026.** On our Jira Cloud development installation we created three test work items with synthetic dimensions. At 599 mm the board required three new bars. At 600 mm both the board and the Rovo agent returned two new bars and moved CHK-5#2. Rechecking the live jobs produced a picking sheet. The video starts with the local sample. At 1m48s it switches to the Jira development installation, including the agent response and picking sheet.

## Try it in a minute

Open Apps → Kerfshift on a site with the app installed. The editable sample runs without a project or agent configuration.

1. Six pieces plus allowances fit exactly into two 3,000 mm bars. Three bars would be needed if the jobs were kept separate.
2. Click **Try a +1 mm revision**. The entry arch now requires an extra millimetre. Two bars can supply only 6,000 mm of the 6,001 mm batch.
3. Select **599 mm** and then **600 mm**. The revised arch piece needs 601 mm. A *different* piece, EX-42#2 from the display plinth, needs just 597 + 3. Select **Display plinth** to trace both of its pieces.
4. Choose **Export plan** for a picking sheet. The sample is labeled. This example consumes the offcut and two new bars. It does not measure cash savings.

### An order from a real factory

[Try ten pieces from a published order](https://cliping2077.github.io/codegeist-kerfshift/#factory). We used the sizes and quantities of lines 11–13 from an aluminium door and window factory. With our modeled allowance and 5,100 mm usable bars, a shortfall of 1,042 mm calls for a 2,050 mm offcut. Try 2,049 first. With 6,100 mm stock no offcut is needed to open only two bars. [Check the source and the arithmetic](docs/FACTORY_CASE.md) or run `node docs/factory-case.mjs`. No customer savings are inferred.

### Two more decisions to test

Select a scenario above the sample job queue. Change a length to recalculate the threshold. The public board runs entirely in the browser. The installed app also connects to Jira and Rovo.

- [Two jobs share an offcut](https://cliping2077.github.io/codegeist-kerfshift/#pair). Three jobs exceed two bars by 20 mm. Including allowances, four 1,450 mm pieces leave two 100 mm gaps. Neither takes a 110 mm piece. Compare 219 and 220 mm. Trace EX-41#2 and EX-42#2 on the same offcut.
- [Published frame sizes](https://cliping2077.github.io/codegeist-kerfshift/#frames). Twelve pieces from three published frame lists occupy 4,446 mm. Try a 452 mm offcut and then 453 mm. The new bars have 5 and 2 mm left. [Sources, assumptions and proof](docs/FRAME_CASE.md). The stock is hypothetical.

On a Rovo-enabled installation ask Kerfshift Planner to run `sample-pair` with 220 mm, or `sample-frames` with 453 mm. Specify a sample explicitly. Use the actual keys and dimensions for live orders.

### How to cross-check the agent

Try this in a new conversation with **Kerfshift Planner**. Both requests use built-in samples.

> Use plan-rails twice. Run sample-pair with a 220 mm offcut and sample-frames with a 453 mm offcut. For each, report the SKU, total length including allowances, minimum useful offcut, number of new bars and IDs of the moved pieces.

| Sample | Profile | Total | Shortest useful offcut | New bars | Moves to the offcut |
|---|---|---:|---:|---:|---|
| sample-pair | AL20-BK | 6,020 mm | 220 mm | 2 | EX-41#2 and EX-42#2 |
| sample-frames | FRAME-2020 | 4,446 mm | 453 mm | 2 | FR-350#1 |

Compare the answer with the editable sample board. Reduce either offcut by 1 mm and the batch will require a third new bar. A sample never uses Jira data. [Rovo can add page context to an action](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-action/). The sample handler ignores that context and rejects live job keys, profile overrides or stock settings. Run `node --test tests/scenarios.test.mjs` to repeat the comparison with synthetic page metadata and a Jira reader that counts any attempted calls.

### When does this help?

We generated 2,000 synthetic batches across four length distributions. Pooling reduced the new bar count in 1,139. With one independently sized matching offcut, 891 batches improved further. These groups overlap. In 465 batches neither helped. Exact packing usually tied a simple decreasing-length heuristic. The useful extra answer is which matching offcut is just long enough. [Inspect and reproduce the independent search](docs/BATCH_STUDY.md) with `node docs/batch-study.mjs --check`. No customer savings are inferred.

## Plan with Jira

Use one separate plain paragraph per open work item's description, for example the three lines below on **three different items**. A repeated number represents a separate piece. Use one exact SKU for interchangeable profile and finish. The built-in job card builder creates the line.

```text
RAIL/1 AL20-BK 1797,597
RAIL/1 AL20-BK 1497,597
RAIL/1 AL20-BK 897,597
```

1. Select **Use Jira jobs**. Enter your three keys separated by commas, **3000** in **Usable bar** and **3** in **Per part**. Leave both offcut fields blank. Confirm compatibility and select **Check Jira jobs**. Expect two new bars.
2. Select the first job key in the layout, then **Open job**. Change its 597 to 598 in Jira and save. Return to Kerfshift, reconfirm compatibility and select **Check Jira jobs**. Expect three new bars.
3. Enter **600** in **Offcut** and **AL20-BK** in **Offcut profile**. Reconfirm compatibility and select **Check Jira jobs** again. Expect two new bars plus one offcut. Either remaining 597 mm piece may move depending on the keys.
4. Select **Recheck & export**. If the plan changed, review the new layout and export again. A closed, unreadable, malformed or incompatible job stops the entire batch.

On sites with Rovo enabled, ask **Kerfshift Planner** to run the sample plus one millimetre with a 600 mm offcut. For live plans provide keys, net bar length, allowance and any offcut SKU and length. The `plan-rails` action computes the figures. Check the board before relying on generated prose.

## Why the answer is exact within this model

For each subset of parts, the solver chooses a group that fits one bar and minimizes the remaining number of bars. It only tries groups containing the first unassigned part, which removes duplicate orderings while retaining every possible partition. For each potential offcut group we also know how many bars its complement requires. The lightest group that lowers that count gives the minimum useful offcut. One shorter offcut can replace at most one bar because any solution with the offcut can instead use one extra full bar.

The same [engine](src/reference/engine.mjs) powers the sample, Forge resolver and Rovo action. We cap each request at six open jobs in one project and twelve pieces, so there are at most 4,096 subset states. The [tests](src/reference/engine.test.mjs) include an independent placement oracle on 320 seeded examples.

## Boundaries and data handling

- Straight lengths, one SKU, equal usable stock of 100–20,000 whole mm, a fixed 0–20 mm per piece and one optional shorter offcut. The objective is the fewest new bars. It does not optimize reusable tail value, cut order, angles or saw setup. Verify machine constraints, net stock, batch compatibility and timing separately. No inventory reservation or machine control.
- Forge requests only `read:jira-work`. Jira reads use the caller's identity for the explicit keys, twice per successful calculation, with at most three concurrent reads. The adapter stops dispatch at its deadline. Sequential checks can miss later edits and are not a transaction.
- No database, analytics, third-party service or Jira write. Description, project, status and update time are parsed server-side. The browser receives the resulting plan including keys, SKU and lengths. Rovo conversations and copied sheets can contain those values. Share only with authorized recipients. Platform retention policies apply.
- Source-code issues can be reported via GitHub. Omit confidential project details.

## Build your own development copy

Install Node 24 and the Atlassian Forge CLI. Use a separate Forge app ID. Run `npm ci`, `npm test`, `npm run build`, optionally `node build-preview.mjs` for the standalone page, then `forge register` to replace the manifest ID with your own. Run `forge lint`, `forge deploy -e development` and `forge install -e development` on a Jira test site. The generated bundle lives in `static/board/build`. The frontend needs the Forge bridge in Jira for live access.

Created for Codegeist 2026, Apps for Specialized Industries. AI assistance was used for implementation, test design and documentation. The product examples are synthetic.
