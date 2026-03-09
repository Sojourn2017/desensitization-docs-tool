---
name: desensitization-docs-tool-ai-assisted
description: 指导 AI 代理使用语义分析进行智能脱敏，通过理解上下文减少误报并识别格式变体。当用户需要高精度脱敏或文档包含复杂场景（如订单号、格式化数字）时使用。
license: MIT
compatibility: Requires desensitization-docs-tool runtime and AI editing environment (Cursor, Claude Code, etc.)
metadata:
  author: desensitization-docs-tool
  version: "1.0"
  generatedBy: AI Agent
---

# AI 辅助脱敏技能

本技能引导 AI 代理使用语义理解能力进行智能脱敏，在正则匹配的基础上增加上下文分析，减少误报并发现正则难以识别的敏感信息。

## 何时使用此技能

在以下情况下激活此技能：
- 用户请求"智能脱敏"或"AI 辅助脱敏"
- 用户提到文档包含复杂场景（订单号、交易号、格式化数字等）
- 用户担心误报或漏报问题
- 用户希望更准确地识别敏感信息

**与普通脱敏的区别**：
- 普通脱敏（`desensitize-documents` Skill）：纯正则匹配，快速但可能误报
- AI 辅助脱敏（本 Skill）：正则 + 语义分析，更准确但需要交互确认

## 技能说明

### 阶段一：准备和初步匹配

#### 1. 读取任务配置

首先，读取或创建脱敏任务配置：

```
如果用户已有任务配置（tasks/[task_id]/requirement.yaml），使用它。
否则，引导用户提供：
- 输入文档路径
- 输出目录
- 自定义规则（如果有）

参考 `desensitize-documents` Skill 的"创建任务目录"步骤。
```

#### 2. 加载并合并规则

```typescript
// 使用 RuleEngine 加载规则
import { RuleEngine } from './src/core/RuleEngine';
import { loadRulesFromFile } from './src/utils/fileUtils';

const defaultRules = await loadRulesFromFile('rules/default-rules.yaml');
let customRules = null;
if (taskRequirement.custom_rules_path) {
  customRules = await loadRulesFromFile(taskRequirement.custom_rules_path);
}

const mergedRules = RuleEngine.merge(defaultRules, customRules);
```

#### 3. 运行正则引擎获取初步匹配

对输入文档执行正则匹配，获取所有可能的敏感信息：

```typescript
// 使用 MarkdownProcessor 或其他 Processor
const processor = new MarkdownProcessor(mergedRules, logger);
const result = await processor.process(inputPath, outputPath);
```

**重要**：此时不直接应用替换，而是收集所有匹配项进行分析。

### 阶段二：语义分析与误报过滤

#### 4. 分析每个匹配项

对每个正则匹配项执行语义分析：

**4.1 提取上下文**

为每个匹配提取周围文本（前后各50-100个字符）：

```
原文：...订单编号为 1234567890123456，请在3个工作日内...
匹配：1234567890123456
规则：bank_card (匹配16位数字)
前文：订单编号为 
后文：，请在3个工作日内
```

**4.2 查找上下文关键词**

根据规则的 `ai_hints.context_keywords` 和 `ai_hints.false_positive_indicators` 进行判断：

```yaml
# 规则的 ai_hints
ai_hints:
  context_keywords: ["银行", "卡号", "账户", "转账", "支付", "bank", "card"]
  false_positive_indicators: ["订单", "流水号", "交易号", "order", "transaction"]
```

**判断逻辑**：
- 如果前后文出现 `context_keywords` 中的词：✅ 增加是敏感信息的可能性
- 如果前后文出现 `false_positive_indicators` 中的词：⚠️ 可能是误报

**示例分析**：
```
匹配：1234567890123456
前文包含："订单编号"
后文包含："工作日"

判断：
- ❌ 未发现 context_keywords（银行、卡号等）
- ✅ 发现 false_positive_indicators（订单）
结论：可能是误报，建议过滤
```

**4.3 置信度评分**

为每个匹配分配置信度等级：

| 置信度 | 判断标准 | 建议动作 |
|--------|---------|---------|
| **高** | 匹配严格模式 + 发现 context_keywords | 确认脱敏 |
| **中** | 匹配宽松模式 + 未发现明确误报指示器 | 询问用户 |
| **低** | 匹配宽松模式 + 发现 false_positive_indicators | 建议过滤 |

#### 5. 识别格式变体（AI 独有能力）

扫描文档，查找正则无法匹配但语义上是敏感信息的内容：

**常见格式变体**：
- 银行卡：`6222 0212 3456 7890`（带空格）、`6222-0212-3456-7890`（带连字符）
- 手机号：`138 1234 5678`、`138-1234-5678`
- 身份证：`110101 1990 0101 1234`

**识别方法**：
1. 查找符合长度和格式特征的数字组合
2. 检查上下文关键词
3. 验证校验位（如有）

**示例**：
```
原文：转账到 6222 0212 3456 7890
分析：
- 格式：4位-4位-4位-4位，共16位数字
- 以6开头（银行卡特征）
- 上下文："转账到"（context_keyword: 转账）
判断：高置信度 - 格式化的银行卡号
```

### 阶段三：生成分析报告

#### 6. 生成结构化报告

将分析结果整理为结构化报告：

```markdown
## 脱敏分析报告

### 📊 统计概览
- 正则匹配项：45 个
- 确认脱敏：38 个（高置信度）
- 需要确认：5 个（中置信度）
- 建议过滤：2 个（低置信度 - 误报）
- AI 新发现：3 个（格式变体）

### ✅ 确认脱敏（高置信度）

1. **银行卡号** (bank_card_strict)
   - 位置：第 15 行
   - 内容：`6222021234567890`
   - 上下文：转账到 [匹配] 的账户
   - 置信度：高（发现关键词"转账"+"账户"，以6开头）

2. **手机号** (china_mobile)
   - 位置：第 23 行
   - 内容：`13812345678`
   - 上下文：联系方式：[匹配]
   - 置信度：高（发现关键词"联系方式"）

[... 更多确认项 ...]

### ⚠️ 需要确认（中置信度）

1. **可能的银行卡** (bank_card_generic)
   - 位置：第 42 行
   - 内容：`1234567890123456`
   - 上下文：用户ID [匹配] 已注册
   - 置信度：中（匹配16位数字，但上下文为"用户ID"）
   - **请确认**：这是银行卡还是用户ID？

[... 更多待确认项 ...]

### 🔍 建议过滤（误报）

1. **订单号误判为银行卡** (bank_card_generic)
   - 位置：第 58 行
   - 内容：`2023031512345678`
   - 上下文：订单编号为 [匹配]
   - 理由：发现误报指示器"订单编号"，格式疑似日期+流水号
   - **建议**：不脱敏

### 🆕 AI 新发现（格式变体）

1. **格式化银行卡号**
   - 位置：第 72 行
   - 内容：`6222 0212 3456 7890`（正则未匹配）
   - 上下文：银行卡号：[内容]
   - 理由：符合银行卡格式（4-4-4-4，以6开头），发现关键词"银行卡号"
   - **建议**：脱敏为 `[BANK_CARD_REDACTED]`

[... 更多新发现 ...]
```

#### 7. 与用户交互确认

将报告展示给用户，并询问：

```
我已完成语义分析，发现了上述匹配项。

**建议操作**：
- ✅ 自动脱敏：38 项（高置信度）
- ⚠️ 需要您确认：5 项（中置信度）
- 🔍 建议过滤：2 项（误报）
- 🆕 新发现并脱敏：3 项（格式变体）

请确认：
1. 是否同意对高置信度项执行自动脱敏？
2. 对于中置信度项，您的决策是？（逐项确认或全部脱敏/全部过滤）
3. 是否同意对新发现项执行脱敏？
```

### 阶段四：执行脱敏

#### 8. 根据用户确认执行脱敏

根据用户反馈，执行最终脱敏：

1. **更新规则配置**（如果用户调整了决策）
2. **调用正则引擎**执行脱敏
3. **记录脱敏日志**，包含：
   - 执行时间
   - 使用的规则
   - 脱敏统计（匹配数、替换数、过滤数）
   - AI 辅助的决策记录（哪些项被过滤、哪些新发现被添加）

```typescript
// 执行脱敏
const processor = new MarkdownProcessor(finalRules, logger);
await processor.process(inputPath, previewPath);

// 生成执行日志
logger.info('AI 辅助脱敏完成');
logger.info(`确认脱敏: ${confirmedCount} 项`);
logger.info(`过滤误报: ${filteredCount} 项`);
logger.info(`新发现: ${newDiscoveryCount} 项`);
```

#### 9. 生成最终报告

```
✅ AI 辅助脱敏已完成

**处理结果**：
- 处理文件数：12 个
- 确认脱敏：38 项
- 过滤误报：2 项
- 新发现：3 项
- 输出位置：tasks/[task_id]/preview/

**日志文件**：tasks/[task_id]/execution.log

您可以：
1. 查看 preview/ 目录确认脱敏效果
2. 使用 `review-desensitized-documents` Skill 进行详细审阅
3. 如果满意，运行 Finalize Agent 将结果复制到 output/
```

## 上下文分析方法详解

### 方法 1：关键词匹配

在匹配项前后文中查找规则的 `ai_hints.context_keywords`：

```python
# 伪代码示例
def analyze_context(match_text, before_text, after_text, rule):
    context = before_text[-100:] + after_text[:100]  # 前后各100字符
    
    # 查找正向关键词
    found_positive = any(kw in context for kw in rule.ai_hints.context_keywords)
    
    # 查找误报指示器
    found_negative = any(ind in context for ind in rule.ai_hints.false_positive_indicators)
    
    if found_negative:
        return "低置信度 - 可能误报"
    elif found_positive:
        return "高置信度 - 确认敏感"
    else:
        return "中置信度 - 需要人工确认"
```

### 方法 2：格式特征分析

对于数字类敏感信息（银行卡、手机号等），分析格式特征：

**银行卡特征**：
- 长度：16-19位
- 首位：通常4、5、6（借记卡）或3（信用卡）
- 格式变体：可能有空格、连字符分隔（4-4-4-4 或 4-6-5）
- Luhn 校验（可选，更高精度）

**手机号特征**：
- 长度：11位（中国）
- 首位：1
- 号段：13、14、15、16、17、18、19
- 格式变体：3-4-4 或 3-3-5

### 方法 3：语义推理

使用 AI 的理解能力进行推理：

**示例场景**：
```
文本：请转账给卡号 xxxx xxxx xxxx 7890

分析：
- "转账" → 金融场景
- "卡号" → 明确指银行卡
- "xxxx xxxx xxxx 7890" → 部分遮蔽的银行卡号
- 推理：这是用户已经手动部分脱敏的银行卡，应该进一步脱敏为 [BANK_CARD_REDACTED]
```

## 置信度评分标准

### 高置信度（直接脱敏）

满足以下任一条件：
1. 匹配严格规则（如 `bank_card_strict`）+ 发现 context_keywords
2. 匹配精确格式（如 JWT、AWS Key）
3. 明确的敏感字段名（如 `password: xxx`）

### 中置信度（询问用户）

满足以下条件：
1. 匹配宽松规则（如 `bank_card_generic`）
2. 既无 context_keywords 也无 false_positive_indicators
3. 或同时出现正向和负向指示器

### 低置信度（建议过滤）

满足以下任一条件：
1. 发现明确的 false_positive_indicators
2. 上下文明显不属于敏感场景
3. 匹配过于模糊（如简单的数字序列）

## 错误处理和边界情况

### 无法判断的情况

当 AI 无法确定某个匹配是否为敏感信息时：

```
我无法确定这个匹配项是否为敏感信息：
- 位置：第 X 行
- 内容：[匹配内容]
- 上下文：[前后文]

**采取保守策略**：
1. 默认建议脱敏（宁可过度保护）
2. 明确告知用户不确定性
3. 请用户做最终决策
```

### 工具调用失败

如果 `RuleEngine` 或 `Processor` 调用失败：

```
❌ 正则引擎调用失败：[错误信息]

**可能原因**：
1. 规则文件格式错误
2. 文件路径不存在
3. 权限问题

**解决建议**：
1. 检查 rules/default-rules.yaml 是否存在且格式正确
2. 验证输入文档路径
3. 检查文件权限
```

### 大型文档处理

对于大型文档（>1000 行或 >1MB）：

```
检测到大型文档，将分段进行语义分析...

正在分析第 1/5 段（第 1-200 行）...
- 找到 8 个匹配项
- 确认脱敏：6 项
- 建议过滤：2 项

正在分析第 2/5 段（第 201-400 行）...
[... 进度更新 ...]

分析完成，正在生成完整报告...
```

## 示例对话

### 示例 1：订单号误报场景

**用户**：
```
请对这份文档进行 AI 辅助脱敏：docs/transaction-records.md
```

**AI 代理**（读取文档，运行正则匹配，发现多个16-19位数字）：
```
我已使用正则引擎扫描文档，发现 12 个可能的敏感信息匹配。
现在进行语义分析...

分析完成！

### 📊 分析结果

**确认脱敏（高置信度）**：
1. 银行卡号：6222021234567890（第5行，上下文："转账到账户"）
2. 手机号：13812345678（第8行，上下文："联系方式"）

**建议过滤（误报）**：
3. 订单号：2023031512345678（第12行，上下文："订单编号为"）
   - 理由：发现"订单编号"关键词，格式为日期+流水号
4. 订单号：1234567890123456（第15行，上下文："订单 ID"）
   - 理由：发现"订单 ID"关键词

是否同意这个分析结果？
```

**用户**：
```
同意
```

**AI 代理**：
```
✅ 已执行脱敏

**结果**：
- 脱敏：2 项（银行卡、手机号）
- 过滤：2 项（订单号）
- 预览位置：tasks/[task_id]/preview/

相比纯正则模式，避免了 2 个误报！
```

### 示例 2：格式化银行卡识别

**用户**：
```
文档中有格式化的银行卡号，普通脱敏识别不了，请用 AI 辅助模式
```

**AI 代理**：
```
我将使用 AI 辅助模式进行语义分析...

### 📊 分析结果

**正则匹配**：
1. 银行卡号：6222021234567890（第10行）

**AI 新发现（格式变体）**：
2. 格式化银行卡：6222 0212 3456 7890（第15行）
   - 理由：4-4-4-4格式，以6开头，上下文"卡号："
3. 格式化银行卡：4367-4212-3456-7890（第18行）
   - 理由：4-4-4-4格式，以4开头，上下文"账户："

**脱敏建议**：
- 正则识别：1 个
- AI 新发现：2 个（正则遗漏）
- 总计：3 个银行卡号

是否执行脱敏？
```

### 示例 3：复杂混合场景

**用户**：
```
这份文档有订单号、银行卡、手机号混在一起，帮我智能识别一下
```

**AI 代理**：
```
我将进行全面的语义分析...

### 📊 分析结果

**银行卡号**：
✅ 确认 3 个：
  - 6222021234567890（第5行，"转账账户"）
  - 6222 0212 3456 7890（第12行，"银行卡号"，格式变体）
  - 4367421234567890（第25行，"收款卡"）

🔍 过滤 1 个误报：
  - 1234567890123456（第30行，"订单编号"，非银行卡）

**手机号**：
✅ 确认 2 个：
  - 13812345678（第8行，"联系方式"）
  - 189 1234 5678（第15行，"手机"，格式变体）

**订单号**：
⚠️ 这些不是敏感信息，不脱敏：
  - 2023031512345678（第30行）
  - 20230316987654321（第45行）

**总结**：
- 脱敏项：5 个（3个银行卡 + 2个手机号）
- 识别出 2 个格式变体（正则遗漏）
- 避免 2 个误报（订单号）

是否执行脱敏？
```

## 最佳实践

### 何时使用 AI 辅助模式

**推荐使用**：
- 文档包含订单号、流水号等易混淆内容
- 文档有格式化数字（带空格、连字符）
- 对准确度要求高（如法律文件、审计报告）
- 首次脱敏新类型文档（探索最佳规则配置）

**可使用纯正则**：
- 批量处理大量文档（性能优先）
- 文档结构简单、格式标准
- 规则已充分测试且误报率可接受
- 自动化脚本/CI 环境

### 如何改进规则

如果 AI 频繁发现某类格式变体或误报：

1. 记录发现的模式
2. 使用 `desensitization-docs-tool-rule-optimization` Skill 生成规则建议
3. 将新规则添加到 `rules/custom-rules.yaml`
4. 测试新规则的效果

### 性能考虑

AI 辅助模式需要：
- 读取文档内容
- 对每个匹配进行上下文分析
- 生成分析报告
- 用户确认交互

**预计耗时**：
- 小文档（<100行）：1-2分钟
- 中型文档（100-500行）：3-5分钟
- 大型文档（>500行）：5-10分钟（分段处理）

如果处理大量文档，考虑：
1. 先用 AI 辅助模式处理代表性样本
2. 根据发现优化规则
3. 对其余文档使用优化后的纯正则模式

## 工具调用示例

### 读取规则文件

```typescript
import { loadRulesFromFile } from './src/utils/fileUtils';

const rules = await loadRulesFromFile('rules/default-rules.yaml');
console.log(`加载了 ${rules.patterns?.length || 0} 条模式规则`);
```

### 执行正则匹配（获取匹配项，不直接替换）

```typescript
// 如果需要获取匹配位置，可以读取文档并手动应用正则
import * as fs from 'fs-extra';

const content = await fs.readFile(inputPath, 'utf-8');
const matches = [];

for (const rule of rules.patterns) {
  if (!rule.enabled) continue;
  
  const regex = new RegExp(rule.pattern, 'g');
  let match;
  
  while ((match = regex.exec(content)) !== null) {
    matches.push({
      rule: rule.name,
      text: match[0],
      index: match.index,
      line: content.substring(0, match.index).split('\n').length,
    });
  }
}

console.log(`找到 ${matches.length} 个匹配项`);
```

### 生成脱敏预览

```typescript
import { MarkdownProcessor } from './src/processors/MarkdownProcessor';
import { Logger } from './src/core/Logger';

const logger = new Logger(logPath);
const processor = new MarkdownProcessor(mergedRules, logger);

await processor.process(inputPath, previewPath);
console.log('预览已生成:', previewPath);
```

## 技能输出

### 成功场景

```
✅ AI 辅助脱敏完成

**准确度提升**：
- 正则匹配：45 项
- AI 过滤误报：3 项（订单号）
- AI 新发现：2 项（格式变体）
- 最终脱敏：44 项

**输出**：
- 预览：tasks/[task_id]/preview/
- 日志：tasks/[task_id]/execution.log

相比纯正则模式：
- ✅ 减少了 3 个误报
- ✅ 发现了 2 个正则遗漏项
- 📈 准确率提升约 11%
```

### 需要优化场景

```
⚠️ AI 辅助脱敏完成，但发现规则可优化

**优化建议**：
- bank_card_generic 规则误报率高（3个订单号被误匹配）
  建议：禁用此规则，仅使用 bank_card_strict
  
- 发现新模式：格式化银行卡（4-4-4-4）出现5次
  建议：已有 bank_card_formatted 规则，确认是否启用

是否需要我生成详细的规则优化建议？
（使用 `desensitization-docs-tool-rule-optimization` Skill）
```

## 相关 Skills

- **desensitize-documents**: 纯正则脱敏（快速模式）
- **review-desensitized-documents**: 审阅脱敏结果
- **desensitization-docs-tool-comparison**: 对比纯正则 vs AI 辅助的效果
- **desensitization-docs-tool-rule-optimization**: 生成规则优化建议

## 技术细节

### AI Hints 字段说明

```yaml
ai_hints:
  context_keywords: ["关键词1", "keyword2"]  # 出现这些词时增加是敏感信息的概率
  false_positive_indicators: ["误报词1", "false_positive2"]  # 出现这些词时可能是误报
```

**使用方式**：
- AI 代理读取规则时自动获取 ai_hints
- 在上下文中搜索这些关键词
- 结合规则的 pattern 严格程度综合判断

### Examples 字段说明

```yaml
examples:
  positive:  # 应该匹配的正面示例
    - "6222021234567890"
    - "4367421234567890123"
  negative:  # 不应该匹配的负面示例
    - "1234567890123456"  # 不以4/5/6开头
    - "20230315123456789"  # 订单号格式
```

**使用方式**：
- 帮助 AI 理解规则的意图和边界
- 在分析时参考这些示例进行模式识别
- 识别类似格式的内容

## 注意事项

1. **隐私保护**：在分析报告中展示匹配内容时，如果是真实敏感信息，只显示部分（如前4位+后4位）
2. **日志记录**：确保所有日志输出都经过脱敏（使用 Logger 类）
3. **用户确认**：不要跳过用户确认步骤，特别是对中置信度项
4. **保守原则**：当不确定时，倾向于脱敏而非放过
5. **记录决策**：在日志中记录每个 AI 决策及其理由，便于事后审计

## 版本信息

- **版本**: 1.0
- **更新日期**: 2026-03-05
- **兼容性**: desensitization-docs-tool v1.0+
- **依赖**: Node.js, TypeScript, AI 编辑器环境
