# OpenSpec 集成说明

本文档说明 OpenSpec 在文档脱敏工具中的使用方式和与现有系统的关系。

## OpenSpec 是什么？

[OpenSpec](https://openspec.dev/) 是一个 AI 原生的规范管理框架，采用 Spec-Driven Development (SDD) 方法论，用于在代码实现前对齐人类和 AI 的理解，避免需求漂移。

## 在本项目中的作用

### ✅ OpenSpec 用于：

- **项目架构变更** - 大的架构调整需要明确的设计文档
- **新功能开发** - 复杂功能需要提议、设计、规范、任务的完整流程
- **API 变更** - 影响接口的修改需要规范管理
- **文档重构** - 大规模文档更新需要计划

**示例**：
- 添加 PDF 文档类型支持
- 重构规则引擎架构
- 添加 Web UI 界面
- 集成新的 AI 工具

### ❌ OpenSpec 不用于：

- **脱敏规则管理** - 使用简单的 `rules/*.yaml` 文件
- **脱敏任务执行** - 使用 `tasks/[id]/requirement.yaml` 和 AI 对话
- **日常 Bug 修复** - 直接修复即可
- **文档小改动** - 直接编辑即可

## 系统分工

```
┌─────────────────────────────────────────────┐
│           文档脱敏工具                       │
├─────────────────────────────────────────────┤
│                                             │
│  ┌───────────────┐      ┌────────────────┐ │
│  │ OpenSpec      │      │ 脱敏系统       │ │
│  │ (需求管理)    │      │ (日常运行)     │ │
│  ├───────────────┤      ├────────────────┤ │
│  │ • proposal    │      │ • requirement  │ │
│  │ • design      │      │   .yaml        │ │
│  │ • specs       │      │ • rules/*.yaml │ │
│  │ • tasks       │      │ • AI 对话      │ │
│  │               │      │                │ │
│  │ 管理"变化"    │      │ 执行"工作"     │ │
│  └───────────────┘      └────────────────┘ │
│                                             │
└─────────────────────────────────────────────┘
```

## SDD 工作流

### OpenSpec 工作流（项目演进）

```
需要新功能
  ↓
/opsx:propose "功能描述"
  ↓
AI 自动生成 4 个工件：
  • proposal.md (为什么)
  • design.md (如何)
  • specs/ (功能规范)
  • tasks.md (实施步骤)
  ↓
审核并完善工件 (openspec/changes/[name]/)
  ↓
/opsx:apply（按 tasks 实现）
  ↓
AI 逐个执行任务并更新状态
  ↓
测试和验证
  ↓
/opsx:archive（归档完成的变更）
```

### 脱敏任务工作流（日常使用）

```
"我需要脱敏 docs/"
  ↓
AI 创建 requirement.yaml
  ↓
用户修改配置
  ↓
AI 执行脱敏
  ↓
生成预览
  ↓
用户审核反馈
  ↓
迭代优化
  ↓
最终输出
```

## 目录结构

### OpenSpec 相关

```
openspec/
├── changes/                    # 当前活动的变更
│   ├── <change-name>/
│   │   ├── .openspec.yaml      # 变更元数据
│   │   ├── proposal.md         # 为什么（Why）
│   │   ├── design.md           # 如何（How）
│   │   ├── tasks.md            # 实施任务
│   │   └── specs/              # 功能规范（What）
│   │       └── <capability>/
│   │           └── spec.md
│   └── archive/                # 已完成的变更（归档子目录）
│       └── YYYY-MM-DD-<name>/
└── specs/                      # 已归档的功能规范

.cursor/skills/openspec-*       # Cursor OpenSpec skills
.cursor/commands/opsx-*.md      # Cursor slash commands
```

### 脱敏系统相关

```
rules/
├── default-rules.yaml       # 默认脱敏规则
└── custom-rules.yaml        # 用户自定义规则

tasks/
└── desentask_YYYYMMDD_HHMMSS/
    ├── requirement.yaml     # 任务需求
    ├── execution.log        # 执行日志
    ├── preview/             # 预览输出
    └── output/              # 最终输出

ai-config/
├── core/                    # 通用 AI 配置
├── skills/                  # desensitize、review 技能
└── adapters/                # AI 工具适配器
```

## 使用场景

### 场景 1：添加新文档类型支持

**应该使用 OpenSpec**：

```bash
/opsx:propose "支持 PDF 文档脱敏"

# AI 自动生成：
# proposal.md - 说明为什么需要 PDF 支持
# design.md - 技术方案（PDF 库选型、架构设计）
# specs/pdf-processing/spec.md - 功能规范和测试场景
# tasks.md - 实施步骤清单

# 审核工件后实现
/opsx:apply
```

**为什么**：这是架构级变更，需要设计决策和完整规划。

### 场景 2：执行日常脱敏任务

**不使用 OpenSpec**：

```
用户: "脱敏 docs/ 目录的 Markdown 文件"

AI Planner: 
[创建 tasks/desentask_20260304_100000/requirement.yaml]

用户: 确认

AI Executor:
[执行脱敏，生成预览]
```

**为什么**：这是工具的日常使用，不是项目变更。

### 场景 3：优化规则引擎性能

**应该使用 OpenSpec**：

```bash
/opsx:propose "优化规则合并算法，提升 10 倍性能"

# AI 生成的 proposal.md 包含：
# - 当前性能瓶颈分析
# - 优化的业务价值

# design.md 包含：
# - 算法优化方案
# - 向后兼容性保证
# - 技术决策

# specs/ 包含：
# - 性能要求
# - 测试场景

# tasks.md 包含：
# - 具体实施步骤
```

**为什么**：核心组件重构，需要仔细设计和审核。

### 场景 4：修改默认脱敏规则

**不使用 OpenSpec**：

直接编辑 `rules/default-rules.yaml`：

```yaml
patterns:
  - name: "new_pattern"
    pattern: "\\b[0-9]{6}\\b"
    replacement: "[CODE_REDACTED]"
```

**为什么**：规则配置的修改，不是代码架构变更。

## 标准 SDD 工作流详解

### 四个核心工件

每个变更包含 4 个工件，按依赖顺序生成：

#### 1. proposal.md

**目的**：说明"为什么"需要这个变更

**内容**：
- Why - 问题背景和动机
- What Changes - 变更内容
- Capabilities - 新增或修改的能力
- Impact - 影响范围

**依赖**：无

**解锁**：design.md, specs/

#### 2. design.md

**目的**：说明"如何"实现这个变更

**内容**：
- Context - 技术背景
- Goals/Non-Goals - 目标和非目标
- Decisions - 关键技术决策
- Risks/Trade-offs - 风险和权衡

**依赖**：proposal.md

**解锁**：tasks.md

#### 3. specs/

**目的**：定义"什么"功能需求和测试场景

**内容**：
- Requirements - 详细功能要求
- Scenarios - WHEN/THEN 格式的测试场景

**依赖**：proposal.md

**解锁**：tasks.md

#### 4. tasks.md

**目的**：分解实施步骤

**内容**：
- 按组织的可勾选任务清单
- 每个任务具体、可验证

**依赖**：design.md, specs/

**用于**：apply 阶段执行

### 依赖追踪

OpenSpec 自动追踪工件依赖：

```
proposal.md (ready)
    ↓
    创建 proposal
    ↓
design.md (ready) ← 依赖 proposal
specs/ (ready) ← 依赖 proposal
    ↓
    创建 design 和 specs
    ↓
tasks.md (ready) ← 依赖 design + specs
    ↓
    创建 tasks
    ↓
All artifacts complete (apply-ready)
```

查看状态：

```bash
npx openspec status --change "<name>"
```

## AI 工具集成

OpenSpec 已与现有的 AI 工具配置集成：

### Cursor

```
.cursor/
├── skills/
│   ├── openspec-propose/      # 创建提案 skill
│   ├── openspec-apply-change/ # 实施任务 skill
│   ├── openspec-archive-change/ # 归档 skill
│   └── openspec-explore/      # 探索代码库 skill
└── commands/
    ├── opsx-propose.md        # /opsx:propose
    ├── opsx-apply.md          # /opsx:apply
    ├── opsx-archive.md        # /opsx:archive
    └── opsx-explore.md        # /opsx:explore
```

AI 可以同时使用：
- **OpenSpec skills** - 管理项目需求和架构
- **Desensitize/Review skills** - 执行脱敏任务

### Slash Commands

在 Cursor 中使用以下命令：

#### `/opsx:propose`

创建新的功能提议或变更提议。

**使用场景**：
- 想要添加新功能
- 需要修改架构
- 计划重大重构

**输出**：`openspec/changes/[name]/` 包含所有 4 个工件

#### `/opsx:apply`

按照变更的 tasks.md 实现功能。

**前提**：所有必需工件已完成

**AI 行为**：
- 读取所有工件（proposal, design, specs, tasks）
- 逐个执行 tasks.md 中的任务
- 标记完成的任务（`- [ ]` → `- [x]`）
- 实际修改代码文件

#### `/opsx:archive`

归档已完成的变更。

**时机**：功能已实现、测试、部署

**输出**：移动到 `openspec/changes/archive/[name]/`

#### `/opsx:explore`

探索代码库，了解相关实现。

**使用场景**：
- 编写提议前了解现有代码
- 实施前查找相关文件

## CLI 命令参考

### 创建新变更

```bash
npx openspec new change "feature-name"
```

### 查看变更状态

```bash
# 列出所有变更
npx openspec list

# 查看特定变更的详细状态
npx openspec status --change "feature-name"

# 输出 JSON 格式（供 AI 使用）
npx openspec status --change "feature-name" --json
```

### 获取工件指令

```bash
# 获取 proposal 创建指令
npx openspec instructions proposal --change "feature-name" --json

# 获取实施指令
npx openspec instructions apply --change "feature-name" --json
```

## 最佳实践

### 1. 先写规范，再写代码

```bash
# ❌ 错误做法
直接开始写代码 → 可能方向错误

# ✅ 正确做法
/opsx:propose → AI 生成工件 → 审核 → /opsx:apply → 实现
```

### 2. 保持变更专注

一个变更 = 一个明确的主题

```bash
# ❌ 太宽泛
/opsx:propose "改进整个项目"

# ✅ 清晰具体
/opsx:propose "为 MarkdownProcessor 添加表格保护功能"
```

### 3. 充分利用 AI 生成

让 AI 生成初稿，然后人工完善：

```bash
/opsx:propose "你的需求"
# AI 生成所有工件
# 审核并完善每个工件
# 确保工件质量后再 apply
```

### 4. 及时归档

完成后立即归档，保持 `changes/` 干净：

```bash
# 实现完成、测试通过后
/opsx:archive
```

### 5. 探索优先

在创建提议前，先探索相关代码：

```bash
/opsx:explore "DocumentProcessor 的实现"
/opsx:explore "规则引擎如何合并规则"
# 然后再创建提议
```

### 6. 审核严格

在开始实施前确保工件质量：

- [ ] proposal 目标明确、动机充分
- [ ] design 技术方案合理、决策有据
- [ ] specs 需求清晰、场景完整
- [ ] tasks 步骤具体、可执行

### 7. 小步迭代

将大功能分解为多个小变更：

```bash
# 好的做法：分解为多个变更
/opsx:propose "添加 PDF 文本提取"
# 完成后
/opsx:propose "添加 PDF 脱敏处理"
# 完成后
/opsx:propose "添加 PDF 结构保持"

# 避免：一次性太大
/opsx:propose "完整的 PDF 支持（包含所有功能）"
```

## 与现有文档的关系

### docs/technical/OPENSPEC.md

**性质**：项目的技术规范文档（静态）

**内容**：
- 整体架构设计
- 组件接口定义
- 规则格式规范
- 扩展性说明

**类比**：宪法

### openspec/changes/

**性质**：具体变更的规范管理（动态）

**内容**：
- 特定功能的提议
- 技术设计决策
- 功能规范和场景
- 实施任务清单

**类比**：法律

### openspec/specs/

**性质**：已归档的功能规范（历史）

**内容**：
- 从 changes/ 归档的 specs/
- 作为功能实现的参考文档

**类比**：法律档案

### 关系

```
technical/OPENSPEC.md (总体技术规范)
     ↓ 定义原则和架构
openspec/changes/ (具体变更)
     ↓ 指导实施
src/ (代码实现)
     ↓ 归档规范
openspec/specs/ (功能文档)
```

## 团队协作

### 多人开发

1. **创建提议** - 开发者 A 使用 `/opsx:propose`
2. **生成工件** - AI 自动生成 proposal/design/specs/tasks
3. **审核讨论** - 团队审核工件，提供反馈
4. **完善工件** - 开发者 A 根据反馈修改
5. **实现** - 开发者 A 或 B 使用 `/opsx:apply`
6. **代码审核** - Pull Request 流程
7. **归档** - 合并后使用 `/opsx:archive`

### 版本控制

建议的 Git 策略：

```bash
# ✅ 应该提交
openspec/specs/                 # 归档的功能规范（文档价值）
openspec/changes/archive/       # 可选：完整的历史记录

# ❌ 不应该提交（已在 .gitignore 中）
openspec/changes/               # 活动的变更（工作状态，包含 archive/ 子目录）
```

**理由**：
- `changes/` 包含正在进行的工作，状态不稳定（`.gitignore` 会忽略整个目录，包括 `archive/` 子目录）
- `specs/` 是有价值的功能规范文档，值得保留
- `changes/archive/` 是归档位置，包含完整历史，但被 `.gitignore` 自动忽略

## 常见问题

### Q: 每个小改动都要用 OpenSpec 吗？

A: 不需要。只有影响架构、API 或需要设计决策的变更才用 OpenSpec。

判断标准：
- 需要设计决策？→ 用 OpenSpec
- 影响多个组件？→ 用 OpenSpec
- 有多个实现方案需要选择？→ 用 OpenSpec
- 简单 bug 修复？→ 直接修复
- 文档小改动？→ 直接编辑

### Q: OpenSpec 会影响脱敏任务的执行吗？

A: 不会。脱敏任务使用自己的 `requirement.yaml` 和 AI 对话流程，与 OpenSpec 完全独立。

### Q: 为什么要用 4 个工件而不是 1 个？

A: SDD 方法论将关注点分离：
- proposal 聚焦"为什么"（动机）
- design 聚焦"如何"（技术方案）
- specs 聚焦"什么"（功能需求）
- tasks 聚焦"步骤"（实施计划）

每个工件有明确的职责，更容易审核和维护。

### Q: 如果实施过程中发现设计需要调整怎么办？

A: 更新相应的工件：
1. 在 `openspec/changes/[name]/` 中修改 design.md 或 specs/
2. 如有必要，更新 tasks.md
3. 继续实施

OpenSpec 允许在实施过程中迭代优化工件。

### Q: tasks.md 中的任务应该多详细？

A: 每个任务应该：
- 具体可执行（不是"实现功能"，而是"创建 PDFProcessor 类"）
- 可验证完成（能明确判断是否完成）
- 适当粒度（一般在一次会话中可完成）

示例：

```markdown
## 1. 依赖安装

- [ ] 1.1 添加 pdf-parse 到 package.json dependencies
- [ ] 1.2 运行 npm install
- [ ] 1.3 验证 pdf-parse 可正常导入

## 2. 处理器实现

- [ ] 2.1 创建 src/processors/PDFProcessor.ts
- [ ] 2.2 实现 PDFProcessor 类继承 DocumentProcessor
- [ ] 2.3 实现 validate() 方法
- [ ] 2.4 实现 process() 方法
```

### Q: 可以手动编辑工件吗？

A: 可以！生成后可以手动完善任何工件。这是推荐的做法：
1. 使用 `/opsx:propose` 让 AI 生成初稿
2. 人工审核并完善每个工件
3. 确保工件质量后再 `/opsx:apply`

### Q: OpenSpec 文档用中文还是英文？

A: 中文。遵循项目的语言规范，技术术语保持英文。

示例：
```markdown
## Goals

为 `MarkdownProcessor` 添加表格处理能力，确保 Markdown 表格结构在脱敏后保持完整。
```

## 相关资源

- [OpenSpec 官方文档](https://openspec.dev/)
- [OpenSpec GitHub](https://github.com/Fission-AI/OpenSpec)
- [本项目快速开始](OPENSPEC_QUICKSTART.md)
- [项目技术规范](technical/OPENSPEC.md)
- [项目架构文档](../ARCHITECTURE.md)

## 反馈

如对 OpenSpec 集成有建议，请：
1. 创建提议：`/opsx:propose "优化 OpenSpec 工作流"`
2. 或提交 Issue 讨论
