# Foldsum · AI and Shortcuts guide

Fold. Unfold. Every step, clear.

Try a six-person dinner on an iPhone or iPad with Foldsum installed. [Open the split](foldsum://import?title=Dinner&steps=Food%3A%20144%0ADelivery%3A%2036%0ATotal%3A%20%231%2B%232%0AEach%3A%20%233%2F6). Food is 144 and delivery is 36, so each person owes 30. Change the second row to 48. Each share should rise to 32.

If a chat hides the link, ask for the full URL as a single line of plain text. Copy it. In Shortcuts, create a shortcut with **URL** followed by **Open URLs**. Paste the address into the first action and run it. A link containing `%23` is already encoded.

## Turn a chat into a live canvas

1. Save `SKILL.md` from Foldsum support. Attach it to a ChatGPT or Claude conversation that accepts files, or paste the relevant import instructions. Include only the numbers and conditions you need.
2. Try this request with the attached instructions.

> Use the Foldsum protocol to split 144 for food plus 36 for delivery among six people. Show each step and the expected result. Return a complete Foldsum link and a plain text copy on one line. Reference earlier rows so that I can change the delivery amount later.

3. Check the four rows before opening the link. The last line should refer to the third result as `#3`. A literal `180/6` would stay fixed when you edit delivery.

```text
Food: 144
Delivery: 36
Total: #1+#2
Each: #3/6
```

Foldsum parses and calculates offline on your device with no Foldsum server. Siri, chat services and sharing destinations have their own data policies. Anyone who receives the link can read its contents, including Base64URL data. For sensitive details, type in Foldsum or import a local file.

## Siri, the Action button and a one-tap expense log

**Ask Siri.** Say “Calculate with Foldsum.” Wait for the prompt and say “10 people split 20 watermelons.” Expect two per person. [Send the same request as text](foldsum://voice?text=10%20people%20split%2020%20watermelons) to skip dictation. In-app dictation needs microphone and speech recognition permissions and offline support for the language. Voice and handwriting recognition may add steps automatically. You can check, edit or undo them with a tap.

**Assign the Action button.** In Shortcuts, tap **+**, find Foldsum, add **Open Foldsum**, set **Workspace mode** to **Voice calculation** and name it “Speak an expense.” For handwriting, save a second copy with **Handwriting** as the mode and name it “Write a calculation.” On a supported iPhone, go to [Settings → Action Button](https://support.apple.com/guide/shortcuts/apdfea15680b/ios), swipe to **Shortcut**, then choose one of the two. Press and hold to run it.

**Keep an expense log.** Make a shortcut named “Log dinner” with **Ask for Input** (Text), **Calculate Linked Steps** and **Append to Note**. Put the first action’s text in **Formulas or speech**. Turn **Include steps** off for a plain number and leave **Open new sheet** on. Choose a note, then insert Current Date, the original text and Foldsum’s **Result** in the last action. Run it with “Share USD 180 between six guests.” Verify a share of 30 on the canvas and in your note. The last action writes the log. Leave it out if you only want the calculation.

### Shortcuts actions and Siri phrases

Search for the action names below in Shortcuts. Built-in phrases work directly with Siri. A phrase marked “Custom” is a suggested shortcut name. Save the action under that name first, then [say the name to Siri](https://support.apple.com/guide/shortcuts/run-shortcuts-with-siri-apd07c25bb38/ios). The device may ask you to unlock it.

| Action | Swift identifier | Parameters and result | Siri phrase |
|---|---|---|---|
| Open Foldsum | `OpenCalculatorIntent` | Optional `mode` selects a tool. Leave blank to resume the calculator. | Built-in · Open Foldsum calculator |
| Calculate Linked Steps | `CalculateChainIntent` | `request` takes formulas, raw JSON or speech text. `openCanvas` and `details` default on. Turn off details for the final number as text. | Built-in · Calculate with Foldsum |
| Run template | `RunTemplateIntent` | Choose `template` with optional `savedName` and `values`. `output` defaults to `details`, `openCanvas` to on. | Built-in · Run a template in Foldsum |
| Solve for an input | `BacksolveIntent` | Supply `expr` and `target` with optional `solveFor`. `openCanvas` defaults off. Returns JSON with a substitution check. | Built-in · Backsolve in Foldsum |
| Calculate offline | `NaturalLanguageCalcIntent` | Pass a Chinese or English sentence as `text`. Offline rules return step JSON. `openCanvas` defaults off. | Built-in · Calculate offline with Foldsum |
| Import live sheet | `ImportLiveCanvasIntent` | `steps` takes rows or raw JSON with optional `sheetTitle`. Always saves. `openCanvas` defaults on. Returns JSON with the ID. | Custom · Save my calculation |
| List recent sheets | `ListCanvasesIntent` | `limit` is an integer from 1 to 60, default 10. Returns a JSON array of saved sheets, most recently modified first. | Custom · Show recent sheets |
| Read sheet results | `ReadCanvasResultIntent` | Optional `canvas`. Returns sheet details as JSON, including any pending entry. | Custom · Read my results |
| Export sheet as PNG | `ExportCanvasPNGIntent` | Optional `canvas`. `watermark` defaults on. Returns a 3× full-sheet file named `Foldsum.png`. | Custom · Export my sheet image |
| Open calculation | `OpenSheetIntent` | Select a saved document or template entity as `target` to open the document or copy the model. | Custom · Show my monthly plan |
| Open quick capture | `OpenCaptureIntent` | Set `target` to Voice calculation (`voice`) or Calculate from Clipboard (`clipboard`). | Custom · Show voice input |

“Quick math in Foldsum,” “Split with Foldsum” and “Calculate in Foldsum” call the same action as “Calculate with Foldsum.” The first nine actions also conform to `ToolIntent` starting in iOS 27.3. The last two are `OpenIntent` actions. Five actions register eight built-in phrases.

- **Choose when to save.** Calculate Linked Steps, Run template, Solve for an input and Calculate offline save and show a sheet only when Open new sheet is on. With it off, they return a calculation without saving. Import live sheet always saves a new document, even with Show after saving off. Pass JSON to actions as plain text without Base64URL.
- **Select and export.** Run template, List recent sheets, Read sheet results and Export sheet as PNG require local device authentication. Leave `canvas` blank for the current sheet, use `draft` for the scratchpad, or enter a saved UUID or unique exact title. For duplicates, list recent sheets and select an `id`. If a full-size image is too large, export a PDF in the app.
- **Chain actions.** Send the rows to Import live sheet, get `id` from the JSON dictionary, pass it to Sheet ID or title in Export sheet as PNG, then add Save File. To inspect prior work, pass an `id` from List recent sheets to Read sheet results.
- **Read results.** Details include `title`, `rows`, `summary` and `steps`. When present, `result` is a decimal string. `targetRow` identifies the target row. `draft` can hold a pending entry. `templates` can group input, share and output rows. After a solve, read `backsolve.input` and `backsolve.substituted`. Unsaved previews omit `id`. Input addresses such as `#1[2]` in readback are for inspection only. They cannot be imported as row references.

**Try a template.** In **Run template**, select **Split & Tip**, enter `180,6,0,0,0` for bill, people, tax rate, tip rate and personal adjustment, and change **All steps (JSON)** to **Result**. Expect 30. Omitted trailing inputs keep the model’s defaults. Other outputs include **Difference**, **Change (%)** and, for weighted models, **Weighted shares (%)**. Saved templates need a unique matching name. The Loan Payments template returns total interest as its last output. Read the first output on the canvas for the monthly payment.

## Take an `.xlsx` workbook to the canvas and back

Ask your assistant for an actual `.xlsx` with the model on the first sheet. Put item labels in column A and numeric inputs or formulas in column B. Enter the formulas directly into cells, without a leading apostrophe.

| Row | Column A | Column B |
|---|---|---|
| 1 | Item | Amount or count |
| 2 | Food | 144 |
| 3 | Delivery | 36 |
| 4 | Total | `=SUM(B2:B3)` |
| 5 | People | 6 |
| 6 | Each | `=B4/B5` |

1. Share the workbook to Foldsum from Files or choose **Files → Import a sheet** in Foldsum. Check the preview and counts for live, cached and skipped formulas. Select **Open in Canvas**.
2. Change delivery from 36 to 48 and check that each share rises from 30 to 32. Choose **Export .xlsx**. You can open the file in Microsoft Excel, change the headcount and check the supported formulas and the result.
3. For the untouched source use **Files → Imports → Export original**. Keep a Foldsum document (compatible with the `.duocalc` format) for further canvas edits.

**Before sharing.** Clean external keeps formulas live and removes the recovery sheet and handwriting. Check visible values and formulas. A full `.xlsx` export from Foldsum may include a hidden worksheet with canvas and handwriting data for restoring your work on reimport. Recipients can read hidden sheets. Check the entire file before sharing it.

For ordinary workbooks the file limit is 32,000,000 bytes, with up to 512 numeric and formula cells combined. Keep each sum range within 256 cells. Prefer arithmetic, same-sheet references and `SUM`. Avoid merged cells, external links and cross-sheet references. Complex formulas may fall back to a cached number or be skipped. Macros never run.

## Developer reference

### Import, Goal Seek and natural language

| Purpose | URL form |
|---|---|
| Linked rows | `foldsum://import?title=...&steps=...` |
| Structured rows | `foldsum://import?payload=...` |
| Goal Seek | `foldsum://solve?expr=...&target=...` |
| Natural-language text | `foldsum://voice?text=...` |
| Built-in model | `foldsum://template/<id>` |
| Tool | `foldsum://mode/<mode>` |

**Linked rows.** Write one expression per row in `steps` with an optional `Label: expression` or `Label：expression`. Use LF between rows. ASCII or full-width semicolons also work. Omit blank rows and trailing separators. `#1` and `#2` refer to earlier results, starting at 1. `@1` and `$1` are accepted aliases. Generate `#` references consistently. Use a decimal point, keep units in labels and use `+ - * / ( ) % ^` or `× ÷ −`. Powers take integer exponents from 0 to 100.

**Limits.** The `import`, `solve` and `voice?text=` routes accept an optional `title`. Each successful link saves and opens a new sheet. Use each query key once, with a nonempty value. Omit unrelated fields, credentials, ports and fragments. The complete encoded URL and the decoded JSON each have a 16,384-byte limit. Use 1–60 steps and at most 256 tokens per expression. Titles, row labels and result notes allow 96, 64 and 128 characters respectively. After trimming, names must be nonempty and free of line breaks, control characters and bidi controls.

Percent-encode each raw value once as UTF-8. Leave only ASCII letters, digits and `-._~` unescaped, then assemble the query with `?`, `=` and `&`. Encode a space as `%20`, LF as `%0A`, `#` as `%23`, `+` as `%2B`, `/` as `%2F`, `?` as `%3F` and `%` as `%25`. A raw `#` starts a fragment. Use a real line feed in place of a literal `\n`. This two-line example encodes `8*120+48` and `#1/6`. The expected share is 168.

```text
foldsum://import?title=Order&steps=8%2A120%2B48%0A%231%2F6
```

**Structured input.** The required `steps` array takes single-line strings or objects. Use a string `expr`, an optional row `label` and an optional result `note`. A query `title` overrides the optional JSON title. `theme` and `material` are appearance suggestions only, up to 32 characters each. For a goal, supply a number or decimal string as either `target` or `backsolve.target`, never both. Only use `backsolve` with a goal. Its optional `solveFor` selects the input. Choose either `payload` or `steps` in the URL. Serialize the object below as UTF-8 JSON, then Base64URL-encode the bytes, strip trailing `=` and send only `payload`. Leave expressions unescaped inside JSON. [Open the tiered quote](foldsum://import?payload=eyJ0aXRsZSI6IlF1b3RlIiwic3RlcHMiOlt7ImxhYmVsIjoiRmlyc3QiLCJleHByIjoiMTAwMCJ9LHsibGFiZWwiOiJFeGNlc3MiLCJleHByIjoiNTAwIn0seyJsYWJlbCI6Ik5ldCIsImV4cHIiOiIjMSowLjk1KyMyKjAuOTAifSx7ImxhYmVsIjoiVGF4IiwiZXhwciI6IiMzKjAuMDgifSx7ImxhYmVsIjoiRHVlIiwiZXhwciI6IiMzKyM0In1dfQ). Discount the first 1,000 by 5% and the additional 500 by 10%. Add an illustrative 8% tax to the subtotal of 1,400 for a total of 1,512.

```json
{
  "title": "Quote",
  "steps": [
    {"label": "First", "expr": "1000"},
    {"label": "Excess", "expr": "500"},
    {"label": "Net", "expr": "#1*0.95+#2*0.90"},
    {"label": "Tax", "expr": "#3*0.08"},
    {"label": "Due", "expr": "#3+#4"}
  ]
}
```

**Goal Seek.** Use the same grammar for `expr` as for `steps`. Give the unknown a valid starting number. Placeholders such as `?`, `x` and blanks are invalid. `target` sets the last result. `solveFor` accepts a one-based input ordinal, a unique row label or `#row`. Starting at the final expression, follow each reference as it appears, left to right, counting each input once. The default is input 1. A label or row must identify exactly one input. The `index` alias and `solveFor` are mutually exclusive. In the example, cost starts at 100 and `solveFor=%232` selects row 2. The app checks the result by substitution.

```text
Revenue: 150
Cost: 100
Margin: (#1-#2)/#1
```

[Open the startup margin example](foldsum://solve?expr=Revenue%3A%20150%0ACost%3A%20100%0AMargin%3A%20%28%231-%232%29%2F%231&target=0.4&solveFor=%232). A selling price of 150 and a gross margin target of 0.4 imply a unit cost of 90. Check with `(150 − 90) ÷ 150 ＝ 0.4`. For a linked model, [open the mortgage example](foldsum://import?title=Home&steps=Price%3A%20300000%0ADown%3A%20%231%2A0.2%0ALoan%3A%20%231-%232%0ARate%3A%200.06%2F12%0AYears%3A%2030%0AAnnual%3A%20%281%2B%234%29%5E12%0AGrowth%3A%20%236%5E%235%0AMonthly%3A%20%233%2A%234%2A%237%2F%28%237-1%29). A 300,000 home with 20% down at a fixed 6% nominal annual rate over 30 years gives a monthly principal and interest payment of about 1,438.92.

**Natural language.** Send one sentence with amounts and units in `text`. Use explicit rows for exceptions. Opening a URL does not send the answer back to the chat. For a downstream value, choose a Shortcuts action with a result in the table above.

### Templates, modes and local navigation

| Template path | Opens |
|---|---|
| `foldsum://template/weights` | Weights & Shares |
| `foldsum://template/interest` | Compound Interest |
| `foldsum://template/loan` | Loan Payments |
| `foldsum://template/margin` | Margin & Break-Even |
| `foldsum://template/tip` | Split & Tip |
| `foldsum://template/tax` | Tax & Discount |
| `foldsum://template/linear` | Linear System |

Run template supports all seven IDs. The `saved` action choice selects a model by unique name. For Linear equations, enter coefficients followed by the constant for each row, six numbers for two unknowns or twelve for three. For rates in a template, enter percentage points, for example `6` for 6% annually.

| Mode path | Opens |
|---|---|
| `foldsum://mode/calculator` | Calculator |
| `foldsum://mode/ink` | Handwriting |
| `foldsum://mode/voice` | Voice calculation |
| `foldsum://mode/piano` | Calculator piano |
| `foldsum://mode/templates` | Template list |
| `foldsum://mode/studio` | Style Studio |

Modes take no query. An unknown mode opens the calculator. If a sheet cannot open, dismiss modal panels, finish writing and let recognition complete.

**Local navigation.** `foldsum://open` resumes the calculator. `foldsum://canvas/new` creates a canvas and `foldsum://canvas/draft` opens the draft. `foldsum://voice` opens voice input and `foldsum://clipboard` reads a calculation from the clipboard. Use the clipboard only at the user’s request. `foldsum://canvas/<uuid>` opens a saved document and `foldsum://template/<uuid>` copies a saved model. Use actual local IDs.

Existing canvas links can add `?target=<result-uuid>` to focus a result and `&slot=<input-node-uuid>&index=<zero-based-token-index>` to adjust an upstream input. `voice=bill` selects the bill layout. `foldsum://demo/<key>` opens an example, such as `foldsum://demo/split`. Demo keys are separate from template IDs. The split template uses `tip`. Reserve `foldsum://pro` for the app’s internal permission check.

### Give the protocol to an assistant

Keep the folder structure `foldsum/SKILL.md`. If your copy has a descriptive filename, make a separate copy with that structure. A chat attachment also works for a single conversation.

- **ChatGPT / custom GPT** — Select an installed `foldsum` skill where the picker is available. For a [custom GPT](https://help.openai.com/en/articles/8554397-creating-and-editing-gpts), attach the specification as Knowledge. In Instructions, ask it to validate row references and encoding, then show the steps and expected answer before the link. Preview with the dinner split.
- **Claude** — Zip the `foldsum` folder containing `SKILL.md`. Upload and enable it where [custom skills](https://support.claude.com/en/articles/12512180-use-skills-in-claude) are supported. If only attachments are available, attach the file directly.
- **Codex / OpenClaw** — Put the file at `.agents/skills/foldsum/SKILL.md` in the [Codex](https://developers.openai.com/codex/skills/) project or `skills/foldsum/SKILL.md` in the [OpenClaw](https://docs.openclaw.ai/tools/skills) workspace. Start a new session, request `foldsum` explicitly and check the four dinner rows.
- **MCP / automation** — Use the specification as context. In your own [MCP server](https://modelcontextprotocol.io/docs/learn/server-concepts) you can implement a URL builder such as `build_foldsum_link`. Allow only documented paths and fields, validate the model and return the breakdown, expected result and URL. Let the user open it on the device. The skill file does not start a service. Foldsum itself needs no MCP server.

Decode an unfamiliar link once and compare it with the intended rows. If it contains `%2523`, references are missing or the client cut it short, regenerate it from the original rows. Prefer a workbook for larger models. For help, email [foldsum0705@icloud.com](mailto:foldsum0705@icloud.com) with a sample that uses invented amounts.

Calculations and templates use your inputs and sample assumptions. These estimates do not constitute financial, tax, legal or investment advice. Check recognized values, contract terms and applicable tax rates.

---

Apple, iPhone, iPad and Siri are trademarks of Apple Inc., registered in the U.S. and other countries and regions. IOS is a trademark or registered trademark of Cisco in the U.S. and other countries and is used under license. Microsoft and Excel are trademarks of Microsoft Corporation. Other trademarks belong to their respective owners.
