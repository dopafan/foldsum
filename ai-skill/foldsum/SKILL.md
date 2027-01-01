---
name: foldsum
description: Build an editable Foldsum (合算) canvas link or live-formula .xlsx for iPhone and iPad. Use for linked budgets, shared bills, target or margin backsolves, adjustable quotes, compound interest, mortgages, and explicit Foldsum, Siri or Shortcuts handoffs. Skip simple arithmetic when the user only wants an answer.
---

# Foldsum

Give the user a model they can change. Preserve each input once, name it briefly, and link later rows to its result. Show a short readable breakdown, the assumptions and units, an expected result, and one complete link. If a chat client filters custom schemes, also return the exact URL on one line in a plain text block for Shortcuts → Open URLs.

## Pick a handoff

- **Linked inputs** — use `import` for a breakdown or a what-if model. Use `payload` for structured rows. Switch to a workbook if the client truncates links or the model needs a grid.
- **One unknown** — use `solve` when the user knows the desired result. State what the unknown means and check the answer by substitution.
- **One sentence** — use `voice` for a simple spoken-style request. Keep amounts, units and who shares what. Prefer explicit rows for exceptions or ambiguous bills.
- **An existing model or tool** — use `template` for built-in calculators, `mode` to open a tool. For rates, distinguish percentage points in a template from decimals in plain arithmetic.

Foldsum parses and calculates on the device, offline, with no Foldsum server or API key. An external assistant, Siri or a delivery channel has its own data policy. A URL, including Base64URL, is readable by anyone who receives it. Omit names, credentials and unrelated chat text. Show the user what will open. A link hands work to the installed app. It does not return a result to the chat or prove the user ran it.

For calculations and templates, explain that results are estimates based on inputs and example assumptions. They do not constitute financial, tax, legal or investment advice. Ask the user to verify recognized values, contract terms and applicable tax rates.

## Link constraints

A successful `import`, `solve` or `voice?text=` link creates and opens a new saved sheet. These three routes allow an optional `title`. Send only the specified nonempty query fields, once each. Omit credentials, ports and fragments. Do not add a path after these three hosts.

- Keep the whole encoded URL within 16,384 UTF-8 bytes. Decoded payload JSON has the same ceiling. Use 1–60 steps with at most 256 tokens per expression. Switch to an `.xlsx` workbook for larger models.
- Trim names. A title takes at most 96 characters, a row label 64, a result note 128, and each appearance suggestion 32. Omit unused names. Do not send blank names, line breaks, control characters or bidirectional controls.
- Finish any pen stroke, close modal sheets and let recognition finish before opening a link. If an input fails validation, correct its source. Never retry a successful import automatically.

## Encode exactly once

Use lowercase `foldsum://` and the route as the **host**. Use one copy of each query key. Encode each raw value as UTF-8 bytes, leaving only ASCII letters, digits and `-._~` unescaped. Join the encoded fields with literal `=` and `&`. Use `%20` for a space, `%0A` for LF, `%23` for `#`, `%2B` for `+`, `%2F` for `/`, `%2A` for `*`, `%5E` for `^`, `%3F` for `?`, `%25` for `%`, `%26` for `&`, `%3D` for `=` and `%3A` for `:`. A raw `#` starts a fragment. Never percent-encode the assembled URL, insert a line break inside it or use form-style `+` for space.

```python
from base64 import urlsafe_b64encode
from json import dumps
from urllib.parse import quote, urlencode

def link(host, **fields):
    query = urlencode(fields, quote_via=quote, safe="", encoding="utf-8")
    return "foldsum://" + host + "?" + query

def import_payload(document):
    raw = dumps(document, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return link("import", payload=urlsafe_b64encode(raw).decode("ascii").rstrip("="))
```

### Linked rows

`foldsum://import?title=...&steps=...`

Send one expression per row. An optional label ends at the first `:` or `：`. Join rows with a real LF before encoding. The parser also accepts ASCII and full-width semicolons as separators. Do not add a trailing delimiter. Omit bullets, row numbers, blank lines, thousands separators, currency symbols and units from the expressions. Put units in labels. Write base-10 numbers with a decimal point, explicit operators `+ - * /` and parentheses. The parser also accepts `× ÷ −` and postfix `%`. Keep a number token within 128 bytes and 38 digits after leading zeros, with no trailing decimal point or scientific notation. For an integer power use `^` with an exponent from 0 through 100. For example, write six percent as `0.06`.

Rows count from 1. `#1` is the first row’s result and `#2` is the second. `@1` and `$1` are aliases for row 1. Generate `#` references consistently and only point backward. A repeated literal is a separate input. Reject missing, circular and forward references, division by zero and ambiguous units. In Python pass `steps="\n".join(rows)` so the URL contains `%0A`, never `%5Cn`.

### Structured import

`foldsum://import?payload=<Base64URL JSON>`

Use `payload` in place of `steps`. Serialize the JSON object as UTF-8, encode with the URL-safe Base64 alphabet (`-` and `_` replace `+` and `/`), strip trailing `=`, and put the single unbroken token in `payload`. Canonical padding is also accepted when the trailing equals signs are encoded as `%3D`. Do not URL-encode the formulas before JSON serialization. To check the link, restore padding to a multiple of four, decode the token, parse UTF-8 JSON, then compare the object to the source.

JSON Schema for generated documents

```json
{
  "type": "object",
  "required": ["steps"],
  "additionalProperties": false,
  "properties": {
    "title": {"type": "string", "minLength": 1, "maxLength": 96},
    "theme": {"type": "string", "minLength": 1, "maxLength": 32},
    "material": {"type": "string", "minLength": 1, "maxLength": 32},
    "steps": {
      "type": "array", "minItems": 1, "maxItems": 60,
      "items": {
        "oneOf": [
          {"type": "string", "minLength": 1},
          {
            "type": "object", "required": ["expr"], "additionalProperties": false,
            "properties": {
              "expr": {"type": "string", "minLength": 1},
              "label": {"type": "string", "minLength": 1, "maxLength": 64},
              "note": {"type": "string", "minLength": 1, "maxLength": 128}
            }
          }
        ]
      }
    },
    "target": {"type": ["string", "number"]},
    "backsolve": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "target": {"type": ["string", "number"]},
        "solveFor": {"oneOf": [{"type": "string", "minLength": 1}, {"type": "integer", "minimum": 1}]}
      }
    }
  },
  "oneOf": [
    {"not": {"anyOf": [{"required": ["target"]}, {"required": ["backsolve"]}]}},
    {"required": ["target"], "properties": {"backsolve": {"type": "object", "not": {"required": ["target"]}}}},
    {"required": ["backsolve"], "not": {"required": ["target"]},
     "properties": {"backsolve": {"type": "object", "required": ["target"]}}}
  ]
}
```

Generate only the keys shown. Omit unused fields. Each `steps` entry is a single text row or an object with a required `expr` string (including for numbers). `label` names the row and `note` tags its result. A query `title` overrides the JSON title. `theme` and `material` are optional text suggestions shown to the user. They never change global appearance settings.

For a normal import omit both goal fields. To solve the last row, supply exactly one decimal `target` at the top level or inside `backsolve`. A `backsolve` object requires a target somewhere. Its optional `solveFor` uses the selector rules below. For example, `{"steps":["Units: 2","Rate: 3","#1*#2"],"backsolve":{"target":"10","solveFor":"Rate"}}` changes Rate to 5. Decimal strings avoid floating-point conversions. The schema checks structure. Apply the expression, selector and size checks separately. The ordered array uses the same one-based references as text. See example 4 for the literal object and its encoded link.

### Goal Seek

`foldsum://solve?expr=...&target=...`

Use the same row grammar in `expr`. Every input, including the unknown, starts as a valid number. Never insert `?`, `x` or a blank for an unknown. Set an optional `solveFor` query value to select one input that contributes to the last result.

- A positive one-based ordinal selects a distinct literal in dependency traversal order. Starting at the last expression, follow references as encountered from left to right, visiting each upstream row once. The default is `1`.
- `#2` (encoded `%232`) selects the editable literal on row 2. A unique exact row label such as `Cost` also works. The row or name must identify exactly one contributing input. Give the unknown its own labeled row to avoid ambiguity.
- `index` is an alias for `solveFor` on this route. Send at most one. This is separate from the zero-based token index on a saved canvas link.

The app solves the chosen input and verifies the last result by substitution. It rejects ambiguous or unsolved goals. Send the result as a separate plain decimal in the same units as the expression. For a ratio of 40% use `target=0.4`. Do not append an equals sign to the expression. If the model needs several free inputs, use linked rows and let the user choose one on the canvas.

### Natural language

`foldsum://voice?text=...`

Pass one UTF-8 sentence as `text`. Keep the original noun and count together. This route accepts text without recording audio. A bare `foldsum://voice` opens the voice panel. Check the resulting order of division. If the parser cannot resolve the request, offer explicit `import` rows.

### Templates and modes

`foldsum://template/<id>` opens a built-in model. Replace the entire placeholder with one key below, with no angle brackets.

| ID | Model |
|---|---|
| `weights` | Weights & Shares |
| `interest` | Compound Interest with monthly contributions |
| `loan` | Loan Payments and prepayment |
| `margin` | Margin & Break-Even |
| `tip` | Split & Tip |
| `tax` | Tax & Discount |
| `linear` | Linear System |

`foldsum://mode/<calculator|ink|voice|piano|templates|studio>` takes one path component and no query. `calculator` resumes the current calculator. Unknown mode keys fall back to it. Use `ink` for handwriting, `voice` for the voice panel, `piano` for calculator piano, `templates` for the template chooser and `studio` for appearance controls. No angle brackets or pipes go on the wire.

## Shortcuts handoff

When an authorized iOS automation runner is available, use the appropriate action. Only return a link or file in a plain chat. Use the Swift identifiers and parameters below to match Shortcuts actions.

| Action | Swift identifier | Behavior |
|---|---|---|
| Open Foldsum | `OpenCalculatorIntent` | Optional `mode` selects a tool. Leave blank to resume the calculator. |
| Calculate Linked Steps | `CalculateChainIntent` | `request` takes formulas, raw JSON or speech text. `openCanvas` and `details` default on. Turn off details for the final number as text. |
| Run template | `RunTemplateIntent` | Choose `template` with optional `savedName` and `values`. `output` defaults to `details`, `openCanvas` to on. |
| Solve for an input | `BacksolveIntent` | Supply `expr` and `target` with optional `solveFor`. `openCanvas` defaults off. Returns JSON with a substitution check. |
| Calculate offline | `NaturalLanguageCalcIntent` | Pass a Chinese or English sentence as `text`. Offline rules return step JSON. `openCanvas` defaults off. |
| Import live sheet | `ImportLiveCanvasIntent` | `steps` takes rows or raw JSON with optional `sheetTitle`. Always saves. `openCanvas` defaults on. Returns JSON with the ID. |
| List recent sheets | `ListCanvasesIntent` | `limit` is an integer from 1 to 60, default 10. Returns a JSON array of saved sheets, most recently modified first. |
| Read sheet results | `ReadCanvasResultIntent` | Optional `canvas`. Returns sheet details as JSON, including any pending entry. |
| Export sheet as PNG | `ExportCanvasPNGIntent` | Optional `canvas`. `watermark` defaults on. Returns a 3× full-sheet file named `Foldsum.png`. |
| Open calculation | `OpenSheetIntent` | Select a saved document or template entity as `target` to open the document or copy the model. |
| Open quick capture | `OpenCaptureIntent` | Set `target` to Voice calculation (`voice`) or Calculate from Clipboard (`clipboard`). |

`CalculateChainIntent` and `RunTemplateIntent` open and save by default. `BacksolveIntent` and `NaturalLanguageCalcIntent` return an unsaved calculation by default. Toggle `openCanvas` to change that. `ImportLiveCanvasIntent` always saves a new sheet, even when it stays closed. Send multiline text or raw JSON to `steps`, without Base64URL. For results prefer JSON with decimal strings. A saved result includes an `id` that can feed `canvas`. Use `draft` for the scratchpad or omit `canvas` for the current sheet. Ask for an exact ID if titles collide. Never read, export or share unrelated sheets.

`RunTemplateIntent` accepts the seven keys above and `saved` for a unique saved name. For `values`, join numbers in card order with commas. Linear equations take six or twelve numbers in row order, including constants. `output` can be `details` (default JSON), `value` (last output), `delta`, `percentage` or `shares` (weighted only). For loans, `value` is total interest. Read the first output for the monthly payment. The solved value is `backsolve.input` and the resulting last value is `backsolve.substituted`. A readback operand such as `#1[2]` is not valid expression input.

## Exchange live formulas in `.xlsx` spreadsheets

Write a genuine `.xlsx`. Use the first sheet, keep the file at or below 32,000,000 bytes and use at most 512 numeric and formula cells combined. Put headers in row 1, short item labels in column A and numeric inputs in column B. Keep the grid unmerged. Store values as numbers and formulas as formulas. Treat user-supplied labels as text. Reuse the same cell for a shared input.

| Cell in A | Entry in B |
|---|---|
| A1 Item | B1 Amount |
| A2 Food | B2 144 |
| A3 Delivery | B3 36 |
| A4 Total | B4 `=SUM(B2:B3)` |
| A5 People | B5 6 |
| A6 Each | B6 `=B4/B5` |

Prefer A1 references, arithmetic and `SUM` over contiguous numeric cells. Keep each range at 256 cells or fewer. Avoid merged headings, external links, macros, cross-sheet references and circular dependencies. Unsupported formulas may keep a cached number or be skipped. Reopen the file and verify that B4 and B6 are formulas. Share to Foldsum on iOS or use **Files → Import a sheet → Open in Canvas**. Check the import summary. Changing B3 to 48 should change B6 from 30 to 32. Export a fresh `.xlsx` to keep supported formulas live in Microsoft Excel.

For continued canvas editing, save a Foldsum document (compatible with the `.duocalc` format). For spreadsheet exchange, use standard `.xlsx`. Clean external keeps formulas live and omits the hidden recovery sheet and handwriting. Check visible values and formulas. Warn users that full exports from the app may contain a hidden worksheet with canvas and handwriting data for restoring the document. Recipients can read this sheet. Review the entire file before sharing it.

## Five ready-to-open examples

### 1. Group dinner split · 聚餐分账

Six diners share 144 for food and 36 for delivery. Add the two rows to get 180, then split the total six ways. Expected share **30**. Change delivery to 48 to check that the share becomes 32.

```text
Food: 144
Delivery: 36
Total: #1+#2
Each: #3/6
```

[Open the dinner split](foldsum://import?title=Dinner&steps=Food%3A%20144%0ADelivery%3A%2036%0ATotal%3A%20%231%2B%232%0AEach%3A%20%233%2F6)

### 2. Startup gross-margin goal seek · 创业毛利倒推

A startup sells one unit for 150 and needs a 40% gross margin. Solve for the maximum unit cost at that margin. Divide selling price minus cost by selling price. The expected cost is **90** because `(150 − 90) ÷ 150 ＝ 0.4`.

```text
Revenue: 150
Cost: 100
Margin: (#1-#2)/#1
```

Send these rows as `expr` with `target=0.4` and `solveFor=%232`. Start cost at 100. Only the literal on row 2 changes.

[Open the margin target](foldsum://solve?expr=Revenue%3A%20150%0ACost%3A%20100%0AMargin%3A%20%28%231-%232%29%2F%231&target=0.4&solveFor=%232)

### 3. Home down payment & mortgage model · 买房首付月供

For a 300,000 home, 20% down is **60,000**. Finance 240,000 at a fixed nominal annual rate of 6%, monthly, for 30 years. Compute the monthly rate, compound it for 12 months, then raise that factor to 30. This keeps both powers within range. The monthly principal and interest payment is about **1,438.92**, excluding taxes and insurance. For a zero rate use `#3/(12*#5)` as the last row instead.

```text
Price: 300000
Down: #1*0.2
Loan: #1-#2
Rate: 0.06/12
Years: 30
Annual: (1+#4)^12
Growth: #6^#5
Monthly: #3*#4*#7/(#7-1)
```

[Open the mortgage model](foldsum://import?title=Home&steps=Price%3A%20300000%0ADown%3A%20%231%2A0.2%0ALoan%3A%20%231-%232%0ARate%3A%200.06%2F12%0AYears%3A%2030%0AAnnual%3A%20%281%2B%234%29%5E12%0AGrowth%3A%20%236%5E%235%0AMonthly%3A%20%233%2A%234%2A%237%2F%28%237-1%29)

### 4. Project quote with tiered discount · 项目报价折扣与税费

Apply 5% off the first 1,000 and 10% off the remaining 500. Keep the two tiers separate. The discounted subtotal is `950 + 450 ＝ 1,400`. Add an illustrative 8% tax of 112 to get **1,512**. When the quote changes, split the amount into tiers again before updating the two inputs.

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

[Open the structured quote](foldsum://import?payload=eyJ0aXRsZSI6IlF1b3RlIiwic3RlcHMiOlt7ImxhYmVsIjoiRmlyc3QiLCJleHByIjoiMTAwMCJ9LHsibGFiZWwiOiJFeGNlc3MiLCJleHByIjoiNTAwIn0seyJsYWJlbCI6Ik5ldCIsImV4cHIiOiIjMSowLjk1KyMyKjAuOTAifSx7ImxhYmVsIjoiVGF4IiwiZXhwciI6IiMzKjAuMDgifSx7ImxhYmVsIjoiRHVlIiwiZXhwciI6IiMzKyM0In1dfQ)

### 5. Natural-language quick parse · 10 人分 20 个西瓜

Send `10个人分20个西瓜`. Identify 20 watermelons as the quantity and 10 people as the divisor. Confirm `20 ÷ 10 ＝ 2` watermelons per person.

[Open the text request](foldsum://voice?text=10%E4%B8%AA%E4%BA%BA%E5%88%8620%E4%B8%AA%E8%A5%BF%E7%93%9C)

---

Apple, iPhone, iPad and Siri are trademarks of Apple Inc., registered in the U.S. and other countries and regions. IOS is a trademark or registered trademark of Cisco in the U.S. and other countries and is used under license. Microsoft and Excel are trademarks of Microsoft Corporation. Other trademarks belong to their respective owners.
