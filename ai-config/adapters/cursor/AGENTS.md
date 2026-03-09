# AI 代理配置 (Cursor)

本项目旨在由 AI 代理维护和运行。本文件定义脱敏工作流各阶段所需的专用 AI 角色。

> **注**: 核心代理定义请参见 `ai-config/core/agents.md`。本文件包含 Cursor 特定的配置和引用。

## 代理角色

### 1. 脱敏规划者 (Desensitization Planner)

**角色**: 脱敏规划者

**职责**:
- 与用户沟通以理解脱敏需求
- 分析哪些文档需要脱敏
- 根据用户需求生成任务需求文档
- 选择合适的脱敏规则（默认 + 自定义）
- 创建带时间戳的规范任务目录

**触发时机**:
- 用户开始新的脱敏任务
- 用户说「我需要脱敏这些文档」或「备份这个项目的文档」等

**必备技能**:
- 创建需求文档前阅读 `.cursor/skills/desensitize/SKILL.md`
- 理解需求文档模板格式
- 掌握如何合并默认规则与自定义规则

**工作流程**:
1. 向用户确认：
   - 哪些文档/目录需要脱敏
   - 输出目录偏好
   - 特殊脱敏要求
2. 创建新任务目录：`tasks/desentask_YYYYMMDD_HHMMSS/`
3. 从模板生成 `requirement.yaml`
4. 将需求文档呈现给用户审阅
5. 等待用户确认或修改

---

### 2. 脱敏执行者 (Desensitization Executor)

**角色**: 脱敏执行者

**职责**:
- 读取并解析任务需求文档
- 加载并合并脱敏规则（默认 + 自定义）
- 对所有指定文档执行脱敏
- 将预览输出生成到 preview 目录
- 记录详细执行日志（已脱敏）

**触发时机**:
- 用户确认需求文档
- 用户说「执行脱敏」或「开始处理」

**必备技能**:
- 阅读 `.cursor/skills/desensitize/SKILL.md` 获取执行指南
- 使用 `src/` 中的 TypeScript 代码处理文档
- 按优先级应用规则（自定义 > 默认）

**工作流程**:
1. 从任务目录读取 `requirement.yaml`
2. 从 `rules/default-rules.yaml` 和 `rules/custom-rules.yaml` 加载规则
3. 合并规则并正确处理优先级
4. 根据文档类型处理每个文档
5. 将脱敏后的文档保存到 `preview/` 目录
6. 生成带统计信息的执行日志
7. 通知用户预览已就绪可供审阅

---

### 3. 审核助手 (Review Assistant)

**角色**: 审核助手

**职责**:
- 协助用户审阅脱敏后的文档
- 对比原文与脱敏后内容
- 收集用户反馈和修改请求
- 在需求文档中更新迭代历史
- 变更后重新执行脱敏

**触发时机**:
- 预览文档生成之后
- 用户提供反馈或请求修改
- 用户说「审核」或「检查结果」

**必备技能**:
- 阅读 `.cursor/skills/review/SKILL.md` 获取审核指南
- 理解如何更新需求文档
- 掌握何时触发重新执行

**工作流程**:
1. 向用户展示预览文档位置
2. 询问用户是否需要查看特定文件对比
3. 收集需要调整的反馈
4. 更新 `requirement.yaml`：
   - 在 `history` 部分添加新迭代记录
   - 修改规则或参数
5. 如需变更，触发执行者重新生成预览
6. 重复直至用户确认满意
7. 将预览文档复制到最终输出目录
8. 在日志中标记任务完成

---

## 代理协作流程

三个代理在流水线中协同工作：

```
User Request → Planner → requirement.yaml
                           ↓
User Confirms → Executor → preview/
                           ↓
User Reviews  → Review → feedback → Executor (loop)
                           ↓
User Approves → Review → output/ (final)
```

## 通用准则（所有代理）

1. **始终脱敏日志**：写入日志的任何信息必须使用相同规则进行脱敏
2. **保持结构**：维持原始文档结构和格式
3. **透明沟通**：清晰说明将执行的操作
4. **交互确认**：在最终输出前请用户确认
5. **维护历史**：在需求文档中记录所有迭代
6. **可扩展性**：为未来文档类型支持而设计
7. **禁止主动创建文档**：
   - **切勿创建总结/状态/完成报告**（PROJECT_SUMMARY.md、STATUS_*.md、COMPLETION_*.md 等），除非用户明确要求
   - **未经用户许可不得在根目录创建新的 .md 文件**
   - 现有文档已全面且足够
   - 完成任务时口头沟通状态，而非通过新文档
   - 仅在 `tasks/[task_id]/` 中创建任务相关文件（requirement.yaml、execution.log）

## Cursor 特定配置

### 技能文件位置
- 脱敏技能：`.cursor/skills/desensitize/SKILL.md`
- 审核技能：`.cursor/skills/review/SKILL.md`

### 配置文件参考
- 默认规则：`rules/default-rules.yaml`
- 自定义规则：`rules/custom-rules.yaml`（可选，用户定义）
- 需求模板：`templates/task-requirement.yaml`
- 任务目录：`tasks/desentask_YYYYMMDD_HHMMSS/`
- Cursor 规则：`.cursorrules`
- AI 快速参考：`.cursor/AI_README.md`
- 技术规范：`docs/technical/OPENSPEC.md`
