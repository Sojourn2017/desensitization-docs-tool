# AI 辅助脱敏使用指南

本文档介绍如何使用 AI 辅助功能进行智能文档脱敏，包括语义分析、对比评估和规则优化。

## 概述

**desensitization-docs-tool** 支持两种脱敏模式：

### 1. 纯正则模式（默认）

- **原理**：基于正则表达式的模式匹配
- **优点**：快速、确定性、无需人工交互
- **缺点**：可能误报（订单号被误判为银行卡）或漏报（格式化数字未识别）
- **适用**：批量处理、自动化脚本、性能优先场景
- **使用**：运行 `desensitize-documents` Skill

### 2. AI 辅助模式（推荐）

- **原理**：正则匹配 + AI 语义分析
- **优点**：理解上下文、减少误报、识别格式变体
- **缺点**：需要交互确认、处理时间较长
- **适用**：在 Cursor、Claude Code 等 AI 编辑器中交互式处理
- **使用**：运行 `desensitization-docs-tool-ai-assisted` Skill

## 前提条件

### 1. 初始化 AI 配置

首次使用前，运行初始化脚本：

```bash
npm run init
```

选择您使用的 AI 工具：
- **Cursor (VS Code fork)**: AI Skills 将复制到 `.cursor/skills/`
- **Claude Code (Terminal-based)**: AI Skills 将复制到 `.claude/skills/`
- **两者都用**: 同时配置两个环境

**初始化做什么**：
- 验证 OpenSpec CLI 已安装
- 复制 AI 配置文件到对应目录
- 复制 5 个 Skills：
  - `desensitize-documents` (纯正则脱敏)
  - `review-desensitized-documents` (审阅结果)
  - `desensitization-docs-tool-ai-assisted` (AI 辅助脱敏)
  - `desensitization-docs-tool-comparison` (对比分析)
  - `desensitization-docs-tool-rule-optimization` (规则优化)
- 验证 Skills 的有效性

### 2. 构建项目

```bash
npm run build
```

确保 TypeScript 编译成功。

## AI 辅助脱敏使用

### 基本使用流程

#### 步骤 1：在 AI 编辑器中发起请求

在 Cursor 或 Claude Code 中，对 AI 说：

```
请使用 AI 辅助模式对 docs/transaction.md 进行脱敏
```

或

```
我需要脱敏这份文档，但里面有订单号，担心误报，请用智能模式
```

#### 步骤 2：AI 自动执行工作流

AI 代理会自动：
1. 读取 `desensitization-docs-tool-ai-assisted` Skill
2. 加载规则配置
3. 运行正则引擎获取初步匹配
4. 对每个匹配进行语义分析
5. 生成分析报告

#### 步骤 3：审阅分析报告

AI 会展示类似以下的报告：

```markdown
## 脱敏分析报告

### ✅ 确认脱敏（高置信度）- 38 项

1. 银行卡号：6222021234567890（第5行，上下文："转账到账户"）
2. 手机号：13812345678（第8行，上下文："联系方式"）
[... 更多 ...]

### ⚠️ 需要确认（中置信度）- 5 项

1. 可能的银行卡：1234567890123456（第42行，上下文："用户ID"）
   **请确认**：这是银行卡还是用户ID？

### 🔍 建议过滤（误报）- 2 项

1. 订单号误判：2023031512345678（第30行，理由：发现"订单编号"关键词）

### 🆕 AI 新发现（格式变体）- 3 项

1. 格式化银行卡：6222 0212 3456 7890（第72行）
```

#### 步骤 4：确认并执行

审阅报告后，回复 AI：

```
同意，执行脱敏
```

或针对特定项给出指示：

```
第1项确认是银行卡，其他都同意
```

#### 步骤 5：查看结果

AI 执行脱敏后会告知：

```
✅ AI 辅助脱敏完成

**结果**：
- 脱敏：42 项
- 过滤误报：2 项
- 新发现：3 项
- 预览位置：tasks/[task_id]/preview/

相比纯正则模式，避免了 2 个误报，发现了 3 个遗漏！
```

## 对比分析使用

### 使用场景

- 评估 AI 辅助模式的实际价值
- 为团队选择合适的脱敏策略
- 验证规则优化的效果
- 了解纯正则和 AI 辅助的差异

### 使用流程

#### 步骤 1：发起对比请求

在 AI 编辑器中说：

```
对比一下纯正则和 AI 辅助两种模式处理 docs/sample.md 的效果
```

#### 步骤 2：AI 执行双模式处理

AI 会：
1. 使用纯正则模式处理文档
2. 使用 AI 辅助模式处理相同文档
3. 收集两种模式的统计数据
4. 分析差异

#### 步骤 3：查看对比报告

AI 生成详细的对比报告：

```markdown
## 📊 对比结果

| 模式 | 匹配数 | 脱敏数 | 误报 | 遗漏 | 精确率 | 召回率 |
|------|--------|--------|------|------|--------|--------|
| 纯正则 | 45 | 45 | 3 | 2 | 93.3% | 95.5% |
| AI 辅助 | 45 | 44 | 0 | 0 | 100% | 100% |

### ⚠️ 纯正则误报

1. 订单号：2023031512345678（被误判为银行卡）
2. 交易号：20230315123456789（被误判为银行卡）
3. 流水号：1234567890123456（被误判为银行卡）

### 🔍 纯正则遗漏

1. 格式化银行卡：6222 0212 3456 7890
2. 格式化手机号：138-1234-5678

## 🎯 决策建议

**本次文档推荐**：AI 辅助模式
- 避免 3 个误报
- 发现 2 个遗漏
- 准确度提升 5.6%
```

#### 步骤 4：选择策略

根据报告选择：
- 单个文档：使用 AI 辅助模式
- 批量文档：优化规则后使用纯正则
- 混合策略：样本 AI 分析 → 优化规则 → 批量正则

## 规则优化建议使用

### 使用场景

- AI 辅助脱敏发现多个误报或遗漏
- 希望持续改进规则库
- 发现新的敏感信息模式
- 对比分析显示规则存在问题

### 使用流程

#### 步骤 1：发起优化请求

在完成 AI 辅助脱敏后，对 AI 说：

```
刚才发现了一些误报和遗漏，请生成规则优化建议
```

或

```
基于这次脱敏结果，帮我优化规则
```

#### 步骤 2：AI 分析问题模式

AI 会：
1. 读取脱敏日志和 AI 分析记录
2. 统计误报和遗漏案例
3. 分析共同特征
4. 评估规则置信度

#### 步骤 3：审阅优化建议

AI 生成规则优化建议：

```markdown
## 🔧 优化建议

### 建议 1：禁用 bank_card_generic 规则 [高优先级]

**问题**：误报率 6.7%（3/45）
**建议修改**：
```yaml
- name: "bank_card_generic"
  enabled: false
```

**预期效果**：消除 3 个误报

### 建议 2：启用 bank_card_formatted 规则 [高优先级]

**问题**：2 个格式化银行卡遗漏
**建议确认**：规则已存在，确保 enabled: true

**预期效果**：覆盖 2 个遗漏
```

#### 步骤 4：应用优化

确认建议后，对 AI 说：

```
应用所有建议
```

AI 会：
1. 修改 `rules/default-rules.yaml`
2. 重新构建项目
3. 测试优化效果
4. 生成优化报告

## 实际使用示例

### 示例 1：处理包含订单号的文档

**场景**：财务对账文档，包含订单号和银行卡号

**问题**：纯正则会误将订单号当作银行卡号

**解决方案**：

```
用户：请用 AI 辅助模式脱敏 docs/reconciliation.md

AI：我将使用语义分析...
[分析过程...]

AI：分析完成！
- 确认脱敏：5 个银行卡号
- 建议过滤：8 个订单号（被 bank_card_generic 误匹配）
- 新发现：1 个格式化银行卡号

是否执行脱敏？

用户：同意

AI：✅ 完成！相比纯正则，避免了 8 个误报。
```

**结果**：
- 订单号保留（未被错误脱敏）
- 银行卡号正确脱敏
- 格式化银行卡也被识别

### 示例 2：评估批量处理策略

**场景**：需要处理 500 个类似文档

**问题**：不确定是否需要 AI 辅助

**解决方案**：

```
用户：我有 500 个文档要脱敏，用哪种模式好？先对比分析一个样本

AI：好的，我先对比分析 docs/sample.md...
[执行纯正则和 AI 辅助...]

AI：对比完成！

**纯正则**：45 项，2 个误报，1 个遗漏
**AI 辅助**：44 项，0 误报，0 遗漏

**批量处理建议（混合策略）**：
1. 用 AI 辅助处理 10-20 个样本（已完成 1 个）
2. 根据发现优化规则（禁用 bank_card_generic）
3. 对剩余 480 个文档使用优化后的纯正则
4. 抽查 20 个结果验证

预计：
- AI 辅助全部：~40 小时
- 混合策略：~2 小时（样本分析 + 批量正则）

用户：好，按混合策略来

AI：开始优化规则...
[应用规则优化...]

AI：规则已优化，开始批量处理...
[批量脱敏 480 个文档...]

AI：✅ 批量处理完成！抽查 20 个结果...
验证通过，无明显误报或遗漏。
```

### 示例 3：持续规则优化

**场景**：每周处理新文档，希望持续改进规则

**解决方案**：

```
# 第一周
用户：用 AI 辅助处理这批文档
AI：发现 bank_card_generic 误报率高，建议禁用
用户：应用

# 第二周
用户：继续处理新文档
AI：发现 5 个格式化银行卡遗漏，建议启用 bank_card_formatted
用户：应用

# 第三周
用户：再处理新文档
AI：这批文档表现良好，误报 0，遗漏 0，规则已优化到位
用户：很好，后续可以用纯正则批量处理了
```

**效果**：
- 逐步优化规则库
- 误报率从 6.7% 降至 0%
- 遗漏率从 4.5% 降至 0%
- 最终可用纯正则批量处理

## npm run init 的作用

### 初始化流程

当运行 `npm run init` 时，脚本会：

1. **检查环境**
   - 验证 OpenSpec CLI 已安装（用于 OpenSpec 工作流）
   - 确认 Node.js 和依赖已安装

2. **清理旧配置**
   - 删除 `.cursor/` 或 `.claude/` 目录（根据选择）
   - 确保干净的初始化环境

3. **验证源文件**
   - 检查 `ai-config/skills/` 中的 Skill 文件
   - 验证每个 SKILL.md 的格式和必需字段
   - 验证 Skill 名称唯一性
   - 确保目录名与 SKILL.md 中的 `name` 字段一致

4. **复制配置文件**
   - **Cursor**: 复制 `AGENTS.md` 和 `AI_README.md` 到 `.cursor/`
   - **Claude Code**: 无需额外配置文件

5. **复制 Skills**
   - 从 `ai-config/skills/` 复制到 `.cursor/skills/` 或 `.claude/skills/`
   - 包含项目自定义 Skills 和 OpenSpec Skills

6. **验证目标文件**
   - 验证复制后的 Skills 格式正确
   - 验证名称唯一性
   - 确认无冲突

### Skills 复制机制

```
源文件位置（git 跟踪）:
  ai-config/skills/
    ├── desensitize-documents/
    │   └── SKILL.md
    ├── review-desensitized-documents/
    │   └── SKILL.md
    ├── desensitization-docs-tool-ai-assisted/
    │   └── SKILL.md
    ├── desensitization-docs-tool-comparison/
    │   └── SKILL.md
    └── desensitization-docs-tool-rule-optimization/
        └── SKILL.md

目标位置（AI 编辑器读取）:
  .cursor/skills/  (Cursor)
    ├── desensitize-documents/
    ├── review-desensitized-documents/
    ├── desensitization-docs-tool-ai-assisted/
    ├── desensitization-docs-tool-comparison/
    ├── desensitization-docs-tool-rule-optimization/
    ├── openspec-apply-change/    (OpenSpec 自动生成)
    ├── openspec-archive-change/  (OpenSpec 自动生成)
    ├── openspec-explore/         (OpenSpec 自动生成)
    └── openspec-propose/         (OpenSpec 自动生成)

  .claude/skills/  (Claude Code)
    └── (相同结构)
```

**为什么这样设计**：
- **源文件集中管理**：`ai-config/skills/` 由 git 跟踪，便于版本控制
- **分发到 AI 工具**：通过 `init-ai.ts` 复制到各 AI 编辑器的指定位置
- **支持多平台**：一次编写，支持 Cursor、Claude Code 等多个 AI 编辑器
- **避免重复**：不直接在 `.cursor/` 或 `.claude/` 中编辑，统一从源复制

### 重新初始化

**何时需要重新运行 `npm run init`**：
- 首次使用项目
- 更新到新版本（Skills 可能有变化）
- 切换 AI 编辑器（从 Cursor 切到 Claude Code）
- Skills 文件损坏或删除
- 升级后的 **Skills 命名规范化**（v3.0）

**注意**：
- 重新运行会清理旧配置，不会保留手动修改
- 如需自定义 Skill，应修改 `ai-config/skills/` 中的源文件

## Skills 命名规范化

### v3.0 重要变更

从 v3.0 开始，所有 Skills 遵循统一命名规范：

**规范要求**：
1. Skill 目录名必须与 SKILL.md 中的 `name` 字段一致
2. 项目自定义 Skills 使用 `desensitization-docs-tool-` 前缀

**具体变更**：

| 旧目录名 | 新目录名 | Skill name |
|---------|---------|------------|
| `desensitize/` | `desensitize-documents/` | `desensitize-documents` |
| `review/` | `review-desensitized-documents/` | `review-desensitized-documents` |
| (新) | `desensitization-docs-tool-ai-assisted/` | `desensitization-docs-tool-ai-assisted` |
| (新) | `desensitization-docs-tool-comparison/` | `desensitization-docs-tool-comparison` |
| (新) | `desensitization-docs-tool-rule-optimization/` | `desensitization-docs-tool-rule-optimization` |

**升级步骤**：

如果您是从旧版本升级：
1. 拉取最新代码：`git pull`
2. 重新运行初始化：`npm run init`
3. 选择您的 AI 工具（Cursor 或 Claude Code）
4. 初始化脚本会自动：
   - 清理旧的 `desensitize/` 和 `review/` 目录
   - 复制新的 `desensitize-documents/` 和 `review-desensitized-documents/`
   - 添加三个新的 AI 辅助 Skills

**向后兼容**：
- 重命名不影响功能，只是目录名变化
- Skill 的触发条件和使用方式保持不变
- 旧的任务配置仍然有效

## 进阶使用

### 场景 1：处理大型文档

**问题**：文档过大，AI 分析耗时长

**解决方案**：

```
用户：这个文档有 5000 行，用 AI 辅助会不会太慢？

AI：检测到大型文档，我将采用分段分析策略...

正在分析第 1/10 段（第 1-500 行）...
- 找到 15 个匹配
- 确认脱敏：12 项
- 过滤误报：3 项

正在分析第 2/10 段（第 501-1000 行）...
[... 进度更新 ...]

完成！总计：
- 确认脱敏：120 项
- 过滤误报：25 项
- 新发现：8 项
```

### 场景 2：自定义规则测试

**问题**：添加了自定义规则，想测试效果

**解决方案**：

```
用户：我在 custom-rules.yaml 添加了新规则，帮我测试一下

AI：好的，我先用纯正则测试，再用 AI 辅助对比...

[执行对比分析...]

AI：您的新规则：
- employee_id: 匹配了 5 次，全部准确 ✅
- 建议：可以保留
```

### 场景 3：规则库持续优化

**目标**：建立规则优化的反馈循环

**流程**：

```
# 月度规则审阅

用户：汇总这个月所有脱敏任务的问题，生成规则优化建议

AI：分析了 50 个任务...

**发现问题**：
- bank_card_generic: 87 个误报
- ip_address: 12 个版本号误报
- 格式化银行卡：32 个遗漏
- 格式化手机号：13 个遗漏

**优化建议（按优先级）**：
1. 禁用 bank_card_generic（P0）
2. 启用格式化规则（P0）
3. 优化 ip_address 规则（P1）

应用这些优化？

用户：应用 P0 建议

AI：✅ 已优化
**预期效果**：
- 消除 87 个误报（3.7% → 0%）
- 覆盖 45 个遗漏（1.9% → 0%）

下个月再评估效果。
```

## 最佳实践

### 1. 选择合适的模式

| 场景 | 推荐模式 | 理由 |
|------|---------|------|
| 首次处理新类型文档 | AI 辅助 | 探索最佳规则配置 |
| 包含易混淆内容 | AI 辅助 | 减少误报 |
| 格式不规范 | AI 辅助 | 识别格式变体 |
| 批量处理（>100个文件） | 纯正则（优化后） | 性能优先 |
| 自动化脚本/CI | 纯正则 | 无交互环境 |
| 高准确度要求 | AI 辅助 | 法律、合规文档 |

### 2. 混合策略模板

**适用场景**：大批量文档 + 高准确度要求

**步骤**：

1. **样本分析**（10-20个文档）
   ```
   使用 AI 辅助模式处理代表性样本
   ```

2. **规则优化**
   ```
   使用 desensitization-docs-tool-rule-optimization 生成建议
   应用优化建议
   ```

3. **批量处理**（剩余文档）
   ```
   使用优化后的纯正则模式批量处理
   ```

4. **抽查验证**（20-30个结果）
   ```
   随机抽查结果，确认无明显问题
   如有问题，继续优化规则
   ```

### 3. 规则优化周期

**建议**：
- **每周**：处理新文档时留意 AI 发现的问题
- **每月**：汇总分析，生成规则优化建议
- **每季度**：全面审阅规则库，更新测试用例

### 4. 文档准备

**为了获得最佳 AI 辅助效果**：
- 确保文档格式规范（Markdown）
- 避免过度格式化（复杂表格可能影响分析）
- 大文档（>1000行）考虑分段处理

### 5. 性能优化

**AI 辅助模式性能**：
- 小文档（<100行）：1-2 分钟
- 中型文档（100-500行）：3-5 分钟
- 大型文档（>500行）：5-10 分钟（分段处理）

**提升效率**：
- 优先处理高价值文档（包含真实敏感信息）
- 对低风险文档使用纯正则
- 利用对比分析确定策略

## 常见问题

### Q1: AI 辅助模式会调用外部 API 吗？

**答**：不会。AI 辅助模式利用您的 AI 编辑器（Cursor、Claude Code）的内置 AI 代理，无需额外 API 配置或成本。

### Q2: AI 辅助模式的准确度如何？

**答**：基于测试，AI 辅助模式通常可以：
- 减少 80%+ 的误报（通过上下文理解）
- 发现 50%+ 的格式变体遗漏
- 整体准确度提升 5-10%

### Q3: 可以同时使用多个 Skills 吗？

**答**：可以。Skills 之间可以组合使用：
- `desensitization-docs-tool-ai-assisted` → `review-desensitized-documents`
- `desensitization-docs-tool-comparison` → `desensitization-docs-tool-rule-optimization`

### Q4: 如何回退到旧版本 Skills？

**答**：
```bash
# 回退到旧版本代码
git checkout <old-version>

# 重新运行初始化
npm run init
```

### Q5: Claude Code 和 Cursor 的 Skills 有区别吗？

**答**：Skills 内容完全相同，只是复制到不同的目录（`.claude/skills/` vs `.cursor/skills/`）。两个 AI 编辑器都能正确读取和执行。

### Q6: 为什么 Skills 有前缀？

**答**：项目自定义 Skills 使用 `desensitization-docs-tool-` 前缀是为了：
- **避免命名冲突**：与其他项目或全局 Skills 区分
- **清晰所属**：明确标识这些是本项目的 Skills
- **便于管理**：统一命名规范，便于查找和维护

通用 Skills（如 `desensitize-documents`）不需要前缀。

## 下一步

### 新用户

1. 阅读 [QUICKSTART.md](../QUICKSTART.md) 了解基本使用
2. 运行 `npm run init` 初始化环境
3. 尝试纯正则脱敏：运行 `npm run example`
4. 在 AI 编辑器中尝试 AI 辅助模式

### 进阶用户

1. 阅读 [RULE_OPTIMIZATION.md](./RULE_OPTIMIZATION.md) 学习规则优化
2. 创建自定义规则：参考 `rules/custom-rules.yaml.example`
3. 使用对比分析评估规则效果
4. 建立规则优化的反馈循环

## 相关文档

- [QUICKSTART.md](../QUICKSTART.md) - 快速开始指南
- [USAGE.md](../USAGE.md) - 详细使用说明
- [RULE_OPTIMIZATION.md](./RULE_OPTIMIZATION.md) - 规则优化最佳实践
- [ARCHITECTURE.md](../ARCHITECTURE.md) - 技术架构
- [OPENSPEC_QUICKSTART.md](./OPENSPEC_QUICKSTART.md) - OpenSpec 工作流

## 技术支持

如遇问题：
1. 查看执行日志：`tasks/[task_id]/execution.log`
2. 检查规则配置：`rules/default-rules.yaml`
3. 验证 Skills 安装：检查 `.cursor/skills/` 或 `.claude/skills/`
4. 提交 Issue 到项目仓库

---

**版本**: 1.0  
**更新日期**: 2026-03-05  
**适用工具版本**: desensitization-docs-tool v3.0+
