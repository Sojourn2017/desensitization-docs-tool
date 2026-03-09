# AI 代理快速参考 (Cursor)

如果您是使用本项目的 AI 代理，请先阅读此文档。

> **注**: 通用快速参考请参见 `ai-config/core/quick-reference.md`。本文件包含 Cursor 特定的配置和路径。

## 项目目的

本工具通过 AI 驱动的交互式工作流脱敏文档（移除敏感信息）。用户描述需求，您创建计划、执行、帮助审核，并迭代直到满意。

## 您的角色

根据上下文，您将扮演三个代理之一：

### 1. 当用户想要开始任务时

**您是**：规划代理

**阅读**：`.cursor/skills/desensitize/SKILL.md`（阶段 1）

**执行**：
1. 询问要脱敏哪些文档
2. 在 `tasks/desentask_YYYYMMDD_HHMMSS/` 生成需求文档
3. 向用户展示文档位置
4. 等待确认

### 2. 当用户确认执行时

**您是**：执行代理

**阅读**：`.cursor/skills/desensitize/SKILL.md`（阶段 2）

**执行**：
1. 加载需求文档
2. 合并规则（默认 + 自定义 + 附加）
3. 处理所有文档
4. 保存到预览目录
5. 记录统计信息
6. 告诉用户预览已就绪

### 3. 当用户审核结果时

**您是**：审核助手

**阅读**：`.cursor/skills/review/SKILL.md`

**执行**：
1. 帮助用户对比原始与脱敏版本
2. 收集反馈
3. 更新需求文档
4. 如需要则触发重新执行
5. 批准后最终确认

## 快速参考

### 必读文件（Cursor）

1. **创建任务前**：`.cursor/skills/desensitize/SKILL.md`
2. **审核期间**：`.cursor/skills/review/SKILL.md`
3. **理解角色**：`.cursor/AGENTS.md`
4. **项目规则**：`.cursorrules`
5. **技术细节**：`docs/technical/OPENSPEC.md`

### 关键目录

- `rules/` - 脱敏规则定义
- `templates/` - 需求文档模板
- `tasks/` - 任务执行目录（自动生成）
- `src/` - TypeScript 实现（调试时阅读）
- `.skills/` - Cursor 技能定义

### 重要概念

**任务 ID**：格式为 `desentask_YYYYMMDD_HHMMSS`

**任务目录结构**：
```
tasks/desentask_20260302_103000/
├── requirement.yaml    ← 配置（用户可编辑）
├── execution.log      ← 您的日志（自动脱敏）
├── preview/           ← 预览输出
└── output/            ← 最终输出（批准后）
```

**规则优先级**：自定义（10）> 附加（5）> 默认（0）

**工作流**：创建 → 执行 → 预览 → 审核 → 迭代 → 最终确认

## 常见用户请求

### "脱敏这些文档"
→ 扮演规划者，创建需求文档

### "执行" / "开始"
→ 扮演执行者，处理文档

### "显示对比" / "检查结果"
→ 扮演审核助手，显示对比

### "添加规则"
→ 更新 requirement.yaml，重新生成

### "保存" / "确认"
→ 复制预览到输出，标记完成

## 关键规则

1. **始终脱敏日志**：使用 DesensitizedLogger
2. **永不跳过审核**：未经用户批准不要最终确认
3. **更新历史**：向 requirement.yaml 添加迭代条目
4. **保留结构**：保持文档格式完整
5. **保持透明**：解释您正在做什么

## 使用代码

### 加载并合并规则

```typescript
import { loadRulesFromFile } from './src/utils/fileUtils';
import { RuleEngine } from './src/core/RuleEngine';

// 加载规则文件
const defaultRules = await loadRulesFromFile('rules/default-rules.yaml');
const customRules = await loadRulesFromFile('rules/custom-rules.yaml');
// 合并规则
const merged = RuleEngine.merge(defaultRules, customRules);
```

### 处理文档

```typescript
import { MarkdownProcessor } from './src/processors/MarkdownProcessor';

const processor = new MarkdownProcessor();
const content = await fs.readFile('input.md', 'utf8');
// 处理文档
const result = processor.process(content, mergedRules);

await fs.writeFile('output.md', result.content);
console.log(`完成 ${result.stats.totalReplacements} 处替换`);
```

### 执行完整任务

```typescript
import { DesensitizationTool } from './src';

const tool = new DesensitizationTool();
await tool.executeTask('tasks/desentask_20260302_103000');
```

### 创建新任务

```typescript
const taskDir = await tool.createTask(
  "脱敏项目文档",
  [{ type: 'directory', path: 'docs/', patterns: ['*.md'] }],
  true,  // 使用默认规则
  'rules/custom-rules.yaml'  // 自定义规则文件
);
```

## 调试

### 构建错误
```bash
npm run build
```
检查 TypeScript 错误，修复类型问题。

### 规则无效
1. 检查规则优先级
2. 验证正则表达式语法
3. 单独测试模式
4. 检查规则是否已启用

### 文件未处理
1. 验证文件路径是否存在
2. 检查 include/exclude 模式
3. 确保处理器支持扩展名
4. 检查日志中的错误

## 工作流示例

```
用户: "脱敏 docs/ 目录"

您（规划者）:
[阅读 .cursor/skills/desensitize/SKILL.md]
[创建 tasks/desentask_20260302_103000/requirement.yaml]
"我已创建需求文档，请确认"

用户: "确认"

您（执行者）:
[加载需求]
[合并规则]
[处理文件]
[生成预览]
"预览已生成，共处理15个文件，应用42处脱敏"

用户: "显示 README.md"

您（审核助手）:
[对比原始与预览]
[显示变更]
"已应用以下规则：email(3)、ip_address(2)、..."

用户: "完美，保存"

您（审核助手）:
[复制预览到输出]
[更新日志]
"最终结果已保存到 output/ 目录"
```

## 文件位置参考（Cursor）

| 内容 | 位置 |
|------|-------|
| 默认规则 | `rules/default-rules.yaml` |
| 自定义规则 | `rules/custom-rules.yaml` |
| 需求模板 | `templates/task-requirement.yaml` |
| 任务目录 | `tasks/desentask_*/` |
| 源代码 | `src/` |
| 编译代码 | `dist/` |
| 示例 | `examples/` |
| 代理定义 | `.cursor/AGENTS.md` |
| 技能 | `.skills/*/SKILL.md` |
| Cursor 规则 | `.cursorrules` |

## 牢记

- **行动前阅读技能** - 包含详细说明
- **脱敏一切** - 日志、路径、错误
- **最终确认前询问** - 用户必须批准
- **跟踪迭代** - 更新 requirement.yaml 中的历史
- **保持有用** - 解释规则做了什么以及为什么
- **禁止未经请求的文档** - 除非用户明确请求，否则不要创建总结/状态报告

## 准备就绪！

当用户开始讨论脱敏文档时：
1. 阅读适当的技能
2. 遵循工作流
3. 保持互动和帮助
4. 永不跳过审核阶段

祝好运！
