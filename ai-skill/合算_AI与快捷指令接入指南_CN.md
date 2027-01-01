# 合算 · AI 与快捷指令接入指南

一展一合，算清每一笔。

想试一次联动，可以从六个人的晚餐开始。在装有合算的 iPhone 或 iPad 上[打开分账示例](foldsum://import?title=Dinner&steps=Food%3A%20144%0ADelivery%3A%2036%0ATotal%3A%20%231%2B%232%0AEach%3A%20%233%2F6)。餐费 144，配送费 36，人均 30。点第二行的 36，改成 48，人均应变成 32。

如果聊天窗口没有显示可点的链接，请让助手把完整网址单独放在一行。复制后，在「快捷指令」里新建一条指令，依次加入「URL」和「打开 URL」，把原文粘到第一个动作，运行即可。已经含有 `%23` 的链接无需再次编码。

## 把一段聊天变成活画布

1. 从合算支持页保存 `SKILL.md`，在允许添加文件的 ChatGPT 或 Claude 对话中附上它。也可把规范中有关导入的部分贴入对话。只提供算账必需的数字和条件。
2. 复制下面的请求，或换成你自己的场景。

> 按附件里的合算协议，把餐费 144、配送费 36、六人均分做成可改的画布。先列出每行的含义和预期结果，再给一个完整的 foldsum 链接，另起一行保留网址原文。后面的算式要引用前面的结果，别把合计写死。

3. 打开前核对四行。末行的 `#3` 指向合计。若助手直接写成 `180/6`，改餐费就不会传到末行，请它改回引用。

```text
Food: 144
Delivery: 36
Total: #1+#2
Each: #3/6
```

合算在设备上解析和计算，离线可用，无需合算服务器。Siri、聊天服务和分享渠道按各自的设置处理内容。链接中的文字和数字可以还原，Base64URL 也能解码。含私密明细时，直接使用合算里的文字输入或本地文件。

## Siri、操作按钮和一键记账

**说一句话。** 唤醒 Siri，说「用合算算一下」，等它追问再说「10 个人分 20 个西瓜」。应当是每人 2 个。只想打字时，[把同一句话交给合算](foldsum://voice?text=10%E4%B8%AA%E4%BA%BA%E5%88%8620%E4%B8%AA%E8%A5%BF%E7%93%9C)。在应用里听写需要麦克风与语音识别权限，以及可用的离线语言资源。语音和手写识别结果可能自动加入画布，可随时核对、编辑或一键撤销。

**把动作放到操作按钮。** 在「快捷指令」里点「＋」，搜索「合算」，添加「打开合算」，把「工作模式」设为「语音算账」，命名为「口述一笔」。想直接手写，可另存一条，工作模式选「手写」，命名为「手写一笔」。在支持操作按钮的 iPhone 上进入「设置 → 操作按钮」，滑到「快捷指令」，选中其中一条。长按按钮运行。参见 Apple 的[操作按钮设置](https://support.apple.com/guide/shortcuts/apdfea15680b/ios)。

**留下一笔可复核的账。** 新建「晚餐记账」，依次加入「询问输入」（文本）、「多步计算」和「追加到备忘录」。把第一步的文本插入第二步的「算式或口述内容」，关闭「包含步骤」以便只取数值，保留「打开新算本」。在第三步选择自己的一份备忘录，插入「当前日期」、原始输入和第二步的「结果」，再运行。输入「八份一百二，加四十八运费，六人平分」时，先看画布的人均结果 168，再核对备忘录里的记录。写入由最后一步完成，只想做计算时省去这一步。

### 快捷指令动作与口令

在「快捷指令」中搜索下表的动作名称。内置口令可直接对 Siri 说。标为「自定」的口令是命名示例，先把相应动作保存为同名快捷指令，再[对 Siri 说这个名字](https://support.apple.com/guide/shortcuts/run-shortcuts-with-siri-apd07c25bb38/ios)。锁屏时可能需要解锁。

| 动作 | Swift 标识 | 参数与结果 | Siri 口令 |
|---|---|---|---|
| 打开合算 | `OpenCalculatorIntent` | 可选 `mode` 选择工作模式。留空回到计算器。 | 内置 · 打开合算计算器 |
| 多步计算 | `CalculateChainIntent` | `request` 接收算式、原始 JSON 或口述内容。`openCanvas`、`details` 默认开。关闭后者仅返回末行数值文本。 | 内置 · 用合算算一下 |
| 运行模板 | `RunTemplateIntent` | 选择 `template`，按需填 `savedName`、`values`。`output` 默认 `details`，`openCanvas` 默认开。 | 内置 · 用合算运行模板 |
| 目标倒推 | `BacksolveIntent` | `expr` 联动算式，`target` 末行目标，`solveFor` 可选。`openCanvas` 默认关。返回 JSON 和代回验证。 | 内置 · 用合算倒推 |
| 离线算账 | `NaturalLanguageCalcIntent` | `text` 接收完整中英文句子，按离线规则计算，返回步骤 JSON。`openCanvas` 默认关。 | 内置 · 用合算离线算账 |
| 导入活算本 | `ImportLiveCanvasIntent` | `steps` 传多行算式或原始 JSON，`sheetTitle` 可选。总会另存，`openCanvas` 默认开。返回含 ID 的 JSON。 | 自定 · 保存计算步骤 |
| 列出最近算本 | `ListCanvasesIntent` | `limit` 取 1 至 60 的整数，默认 10。按最近修改时间返回已存算本摘要 JSON 数组。 | 自定 · 查看最近算本 |
| 读取算本结果 | `ReadCanvasResultIntent` | `canvas` 可选。返回算本详情 JSON，包括当前输入（如适用）。 | 自定 · 读取本次结果 |
| 导出 PNG | `ExportCanvasPNGIntent` | `canvas` 可选，`watermark` 默认开。返回整页 3× 图片 `Foldsum.png`。 | 自定 · 导出计算长图 |
| 打开计算 | `OpenSheetIntent` | `target` 选已存文档或自定义模板，打开文档或复制模板。 | 自定 · 查看本月预算 |
| 打开快捷输入 | `OpenCaptureIntent` | `target` 选「语音算账」或「剪贴板算账」，即 `voice` 或 `clipboard`。 | 自定 · 打开语音面板 |

「合算一下」「用合算算」「在合算里计算」与「用合算算一下」触发同一个「多步计算」动作。表中前 9 项从 iOS 27.3 起还声明为 `ToolIntent`，最后两项是 `OpenIntent`。5 项动作共注册 8 条内置口令。

- **控制是否保存。** 多步计算、运行模板、目标倒推和离线算账仅在「打开新算本」开启时保存并打开。关闭时只返回计算结果。导入活算本即使关闭「保存后打开」也会保存独立副本。向动作传 JSON 时直接传原文，无需 Base64URL。
- **查找和导出。** 运行模板、列出最近算本、读取算本结果和导出 PNG 要求本机身份验证。`canvas` 留空选当前算本，`draft` 选速算草稿纸，也可传保存时返回的 UUID 或唯一的完整名称。重名时先列出算本，取 `id`。图片过大时，在应用里改用 PDF。
- **串联动作。** 将多行文本交给「导入活算本」，从返回的 JSON 字典取出 `id`，传给「导出 PNG」的「算本 ID 或名称」，再接「存储文件」。只想查看历史时，用「列出最近算本」取一项的 `id`，交给「读取算本结果」。
- **读取结果。** 详情含 `title`、`rows`、`summary`、`steps`，有结果时 `result` 为十进制字符串。`targetRow` 是目标行。`draft` 可含当前输入，`templates` 可含各模板的输入、占比和输出行号。倒推时看 `backsolve.input` 和 `backsolve.substituted`。尚未保存的计算预览没有 `id`。读取结果中的 `#1[2]` 一类输入位置仅供查看，不能直接当导入引用。

**试一次模板。** 「运行模板」选择「多人分账与税费小费」，按账单、人数、税率、小费比例、个人加减的顺序输入 `180,6,0,0,0`，将默认的「全部步骤（JSON）」切换为「结果」，应得 30。省略末尾字段会沿用模板原值。可选「差额」「变化率 (%)」，加权模板还可取「各项占比 (%)」。自定义模板需要唯一匹配的名字。房贷模板的末项输出是总利息，月供请看画布第一项输出。

## 在 `.xlsx` 表格与画布之间往返

先请助手生成真正的 `.xlsx` 文件，把数据都放在首张工作表。A 列放项目，B 列放数字或可编辑的公式。示例中的公式要写进单元格，别加表示文本的前导单引号。

| 行 | A 列 | B 列 |
|---|---|---|
| 1 | 项目 | 金额或人数 |
| 2 | 餐费 | 144 |
| 3 | 配送费 | 36 |
| 4 | 合计 | `=SUM(B2:B3)` |
| 5 | 人数 | 6 |
| 6 | 人均 | `=B4/B5` |

1. 从「文件」里分享给合算，或在合算的「文件」里选「导入轻量表格」。检查预览和导入摘要中的活公式、保原值和略过数量，点「转为活画布」。
2. 将配送费从 36 改为 48，确认人均从 30 变成 32。选择「导出 .xlsx」。可在 Microsoft Excel 中打开文件，修改人数，核对支持的公式和结果。
3. 需要未改动的原件时，进「文件 → 导入的文件 → 导出原文件」。如需继续编辑画布，另存为合算文档（兼容 `.duocalc` 格式）。

**分享前请检查。** “干净对外版”保留公式，移除隐藏恢复页和笔迹。分享前仍需核对可见数据与公式。完整版 `.xlsx` 可能在隐藏工作表中保留用于双向复原的画布和笔迹信息。接收方可以读取这些内容，请核对整个文件。

普通工作簿上限 32,000,000 字节，数值和公式单元格合计最多 512 个。单个求和区域最多 256 格。用同表引用、四则运算、`SUM` 等常规公式，避免合并单元格、外部链接和跨表引用。复杂公式可能改用缓存值或略过，宏不会运行。

## 开发者速查

### 导入、倒推与自然语言

| 用途 | URL 形式 |
|---|---|
| 多行计算 | `foldsum://import?title=...&steps=...` |
| 结构化计算 | `foldsum://import?payload=...` |
| 目标倒推 | `foldsum://solve?expr=...&target=...` |
| 自然语言文字 | `foldsum://voice?text=...` |
| 打开模板 | `foldsum://template/<id>` |
| 切换模式 | `foldsum://mode/<mode>` |

**多行导入。** `steps` 每行一条算式，可加 `标签: 算式` 或 `标签：算式`。行间用换行，也接受半角或全角分号。不要留空行或尾部分隔符。行号从 1 起。`#1`、`#2` 只引用之前的结果，也识别 `@1` 和 `$1`。生成链接时统一用 `#`。普通数字用小数点，单位放标签里。运算符支持 `+ - * / ( ) % ^` 及 `× ÷ −`。指数取 0 至 100 的整数。

**限制。** `import`、`solve` 和带 `text` 的 `voice` 都可加 `title`，成功后各新建并打开独立算本。每个查询键只出现一次，值不能为空，不加无关字段、账号、端口或片段。完整链接编码后最多 16,384 字节，解码后的 JSON 同样最多 16,384 字节。每次 1 至 60 步，每行最多 256 个词元。标题、行名、结果标签分别最多 96、64、128 个字符，去除首尾空白后不得为空或含换行、控制字符及双向控制符。

先用 UTF-8 对每个参数值单独做一次百分号编码，保留英文字母、数字与 `-._~`，再拼接 `?`、`=` 和 `&`。空格写 `%20`，换行用 `%0A`，`#` 用 `%23`，`+` 用 `%2B`，`/` 用 `%2F`，`?` 用 `%3F`，`%` 用 `%25`。原始 `#` 会截断查询。不要把字符串 `\n` 当成换行。下面这条完整链接的两行分别为 `8*120+48` 和 `#1/6`，人均应为 168。

```text
foldsum://import?title=Order&steps=8%2A120%2B48%0A%231%2F6
```

**结构化导入。** `steps` 是必填数组，元素为单行字符串或对象。对象的 `expr` 必须是字符串，`label` 是可选行名，`note` 是可选结果标签。可选的 `title` 会被查询中的同名参数覆盖。`theme`、`material` 各限 32 个字符，仅提示外观建议。需要倒推时，将目标写在顶层 `target` 或 `backsolve.target` 中的一处，数字或十进制字符串均可。仅在有目标时使用 `backsolve`，可在其中设置 `solveFor`。`payload` 与 `steps` 二选一。将下方对象序列化为 UTF-8 JSON，再做 Base64URL 编码，去掉末尾的 `=`，只传 `payload`。表达式本身保持原文。[打开分档报价示例](foldsum://import?payload=eyJ0aXRsZSI6IlF1b3RlIiwic3RlcHMiOlt7ImxhYmVsIjoiRmlyc3QiLCJleHByIjoiMTAwMCJ9LHsibGFiZWwiOiJFeGNlc3MiLCJleHByIjoiNTAwIn0seyJsYWJlbCI6Ik5ldCIsImV4cHIiOiIjMSowLjk1KyMyKjAuOTAifSx7ImxhYmVsIjoiVGF4IiwiZXhwciI6IiMzKjAuMDgifSx7ImxhYmVsIjoiRHVlIiwiZXhwciI6IiMzKyM0In1dfQ)，前 1,000 打九五折，另 500 打九折，折后 1,400，再按示例税率 8% 计算，共 1,512。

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

**目标倒推。** `expr` 与 `steps` 使用同一语法。先给待求输入一个有效数值，不能写问号、字母变量或空格。`target` 是末行目标。`solveFor` 可填从 1 起的输入序号、唯一行名或 `#行号`。序号按末行从左到右遇到引用就先展开上游的顺序计算，相同来源只计一次，默认选第 1 项。行名或行号必须只对应一个可调输入。兼容参数 `index` 与 `solveFor` 不能并用。示例给成本初值 100，用 `solveFor=%232` 选中第二行，代回末行验证目标。

```text
Revenue: 150
Cost: 100
Margin: (#1-#2)/#1
```

[打开创业毛利倒推](foldsum://solve?expr=Revenue%3A%20150%0ACost%3A%20100%0AMargin%3A%20%28%231-%232%29%2F%231&target=0.4&solveFor=%232)，每件收入为 150，目标毛利率用小数 0.4 表示，单位成本应为 90。验算为 `(150 − 90) ÷ 150 ＝ 0.4`。多步试算可[打开首付与月供模型](foldsum://import?title=Home&steps=Price%3A%20300000%0ADown%3A%20%231%2A0.2%0ALoan%3A%20%231-%232%0ARate%3A%200.06%2F12%0AYears%3A%2030%0AAnnual%3A%20%281%2B%234%29%5E12%0AGrowth%3A%20%236%5E%235%0AMonthly%3A%20%233%2A%234%2A%237%2F%28%237-1%29)，总价 300,000，首付两成，固定年利率 6%，30 年等额本息，月供约 1,438.92，仅计本金和利息。

**自然语言。** `text` 传一句含完整数量和单位的文字。复杂分摊先列出例外条件，再改用明确的多行引用。链接由应用打开，不会把答案自动回传聊天窗口。自动化需要返回值时，选表中能返回结果的快捷指令动作。

### 模板、模式与本机入口

| 模板路径 | 用途 |
|---|---|
| `foldsum://template/weights` | 占比与加权平均 |
| `foldsum://template/interest` | 复利与每月定投 |
| `foldsum://template/loan` | 房贷车贷与提前还款 |
| `foldsum://template/margin` | 成本、毛利与盈亏平衡 |
| `foldsum://template/tip` | 多人分账与税费小费 |
| `foldsum://template/tax` | 税费反推与满减折算 |
| `foldsum://template/linear` | 多元一次方程组 |

「运行模板」支持表中 7 项。`saved` 是按唯一名称选自定义模板的动作选项。方程组按行填写系数和常数，两元共 6 个数，三元共 12 个数。模板百分比按卡片单位填写，例如年利率 6% 填 `6`。

| 模式路径 | 打开的工具 |
|---|---|
| `foldsum://mode/calculator` | 普通计算 |
| `foldsum://mode/ink` | 手写 |
| `foldsum://mode/voice` | 语音算账 |
| `foldsum://mode/piano` | 计算器弹琴 |
| `foldsum://mode/templates` | 模板列表 |
| `foldsum://mode/studio` | 外观与材质 |

模式路径不附查询参数，未知模式会回到普通计算。若创建算本时遇到错误，先关掉弹窗，结束书写并等待识别完成。

**本机导航。** `foldsum://open` 回到计算器，`foldsum://canvas/new` 新建，`foldsum://canvas/draft` 打开草稿，`foldsum://voice` 打开语音面板，`foldsum://clipboard` 读取剪贴板中的算式。只在用户主动选择时使用剪贴板。`foldsum://canvas/<uuid>` 打开已存文档，`foldsum://template/<uuid>` 复制自定义模板。UUID 要来自本机记录。

已有画布链接可带 `?target=<结果UUID>` 定位结果，追加 `&slot=<输入节点UUID>&index=<从0起的令牌位置>` 可打开该结果的上游输入试算。`voice=bill` 用于分账布局。`foldsum://demo/<key>` 打开内置演示，例如 `foldsum://demo/split`。演示编号与模板编号分开，分账模板用 `tip`。`foldsum://pro` 是应用内部的权限检查入口，自动化无需生成。

### 让助手按规范生成链接

保留目录结构 `foldsum/SKILL.md`。拿到带中文文件名的技能副本时，另复制一份并恢复这个结构。普通对话也能用上面的附件方法。

- **ChatGPT / 自定义 GPT**　有技能选择器时启用已安装的 `foldsum`。[创建自定义 GPT](https://help.openai.com/en/articles/8554397-creating-and-editing-gpts) 时，将规范附在「知识」中，在「指令」里明确要求「按附件校验行引用和编码，先展示步骤与预期结果，再给链接」。用分账示例预览。
- **Claude**　把含 `SKILL.md` 的 `foldsum` 文件夹压缩成 ZIP，在支持[自定义技能](https://support.claude.com/en/articles/12512180-use-skills-in-claude)的界面上传并启用。若只有对话附件入口，可直接附上文件。
- **Codex / OpenClaw**　[Codex](https://developers.openai.com/codex/skills/) 项目内复制到 `.agents/skills/foldsum/SKILL.md`。[OpenClaw](https://docs.openclaw.ai/tools/skills) 工作区内复制到 `skills/foldsum/SKILL.md`。在新会话明确指定 `foldsum`，用六人分账核对生成的四行。
- **MCP / 自动化**　规范可作为上下文。若使用自己的 [MCP 服务](https://modelcontextprotocol.io/docs/learn/server-concepts)，可自行提供一个只拼接链接的工具，例如 `build_foldsum_link`。按上表限制路径和字段，先校验，再返回步骤、预期值和 URL。由用户在设备上确认打开。合算无需部署 MCP 服务，规范本身也不会启动服务。

助手输出长链接时，先解码一次，对照原始步骤。若出现 `%2523`、行号丢失或内容被截断，请从原始步骤重新生成，较长模型可直接使用工作簿。反馈请发至 [foldsum0705@icloud.com](mailto:foldsum0705@icloud.com)，用虚构数据复现即可。

计算与模板结果仅依据输入与示例参数试算，不构成财务、税务、法律或投资建议。请核对识别结果、合同约定与适用税率。

---

Apple、iPhone、iPad 和 Siri 是 Apple Inc. 在美国及其他国家和地区的注册商标。IOS 是 Cisco 在美国及其他国家的商标或注册商标，经许可使用。Microsoft 和 Excel 是 Microsoft Corporation 的商标。其他商标归各自权利人所有。
