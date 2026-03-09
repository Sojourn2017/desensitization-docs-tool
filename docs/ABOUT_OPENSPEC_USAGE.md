# OpenSpec 使用最佳实践指南

> 实用为先的 OpenSpec 快速上手指南

## 目录

- [1. 快速开始](#1-快速开始)
- [2. 核心概念速览](#2-核心概念速览)
- [3. 完整工作流教程](#3-完整工作流教程)
- [4. 命令详解](#4-命令详解)
- [5. 场景化使用示例](#5-场景化使用示例)
- [6. 最佳实践与技巧](#6-最佳实践与技巧)
- [7. 进阶主题](#7-进阶主题)
- [8. 故障排查](#8-故障排查)
- [9. 学习资源](#9-学习资源)

---

## 1. 快速开始

### 1.1 安装与初始化

**前置要求**：Node.js 20.19.0 或更高版本

#### 步骤 1：安装 OpenSpec

```bash
npm install -g @fission-ai/openspec@latest
```

#### 步骤 2：初始化项目

```bash
cd your-project
openspec init
```

初始化时会提示：

```
? Which AI tools do you use? (Press Space to select)
❯ ◯ Cursor
  ◯ Claude Code
  ◯ Windsurf
  ◯ GitHub Copilot
  ◯ Cline
  ...
```

选择你使用的 AI 工具（可多选），OpenSpec 会自动生成对应的配置文件。

#### 步骤 3：验证安装

```bash
# 查看版本
openspec --version

# 查看帮助
openspec --help
```

初始化完成后，项目中会生成：

```
your-project/
├── openspec/
│   ├── specs/              # 主规范目录（初始为空）
│   └── changes/            # 变更目录（初始为空）
└── .cursor/skills/         # AI 工具配置（如使用 Cursor）
    ├── openspec-new-change/
    ├── openspec-apply-change/
    └── ...
```

### 1.2 第一个变更：Hello World

让我们通过一个简单示例快速上手 OpenSpec。

#### 场景：添加"关于我们"页面

**目标**：为网站添加一个简单的关于我们页面

#### 步骤 1：创建变更

在 AI 工具中输入：

```
You: /opsx:new add-about-page

AI: ✓ Created openspec/changes/add-about-page/
    Schema: spec-driven
    
    Ready to create: proposal
    
    Use /opsx:continue to create it step by step,
    or /opsx:ff to generate all planning artifacts at once.
```

#### 步骤 2：快速生成所有制品

```
You: /opsx:ff

AI: Creating all planning artifacts...
    
    ✓ proposal.md
      Why: Users need an about page to learn about the company
      What: Add /about route with company information
    
    ✓ specs/pages/spec.md
      ## ADDED Requirements
      ### Requirement: About Page
      The system SHALL display an about page at /about route...
    
    ✓ design.md
      Technical approach: Create AboutPage component, add route...
    
    ✓ tasks.md
      - [ ] 1.1 Create AboutPage component
      - [ ] 1.2 Add /about route to router
      - [ ] 1.3 Add navigation link
    
    Ready for implementation!
```

#### 步骤 3：实施变更

```
You: /opsx:apply

AI: Working through tasks...
    
    ✓ 1.1 Created src/pages/AboutPage.tsx
    ✓ 1.2 Added /about route to router
    ✓ 1.3 Added "About" link to navigation
    
    All tasks complete!
    
    You can verify with /opsx:verify or archive with /opsx:archive
```

#### 步骤 4：归档变更

```
You: /opsx:archive

AI: Archiving add-about-page...
    
    ✓ Merged specs to openspec/specs/pages/spec.md
    ✓ Moved to openspec/changes/archive/2026-03-04-add-about-page/
    
    Change archived! Ready for the next feature.
```

#### 完成！

**总耗时**：5-10 分钟

**你刚刚完成了**：
- ✓ 创建了一个 OpenSpec 变更
- ✓ AI 生成了完整的规划制品
- ✓ AI 自动实施了所有任务
- ✓ 规范自动合并并归档

**查看结果**：

```bash
# 查看归档的变更
ls openspec/changes/archive/

# 查看合并后的规范
cat openspec/specs/pages/spec.md
```

### 1.3 快速开始总结

**核心流程**：

```
/opsx:new        创建变更
    ↓
/opsx:ff         快速生成所有制品
    ↓
/opsx:apply      实施任务
    ↓
/opsx:archive    归档并合并规范
```

**下一步**：
- 继续阅读了解核心概念
- 尝试不同的工作流
- 查看更多场景示例

---

## 2. 核心概念速览

在深入使用 OpenSpec 之前，理解这四个核心概念很重要。

### 2.1 Changes（变更）

**变更是什么**：一个独立的功能/修复/优化，对应一个文件夹。

```
openspec/changes/
├── add-dark-mode/          # 变更 1
├── fix-login-bug/          # 变更 2
└── optimize-performance/   # 变更 3
```

**关键特点**：
- 每个变更相互独立
- 可以并行开发多个变更
- 完成后移动到 `archive/` 目录

**何时创建变更**：
- ✓ 新功能开发
- ✓ Bug 修复
- ✓ 性能优化
- ✓ 重构改进

### 2.2 Artifacts（制品）

**制品是什么**：变更中的文档，描述为什么做、做什么、怎么做。

```
openspec/changes/add-dark-mode/
├── proposal.md       # 为什么 + 做什么
├── specs/           # 需求变更（Delta 格式）
│   └── ui/spec.md
├── design.md        # 怎么做（技术方案）
└── tasks.md         # 实施清单
```

**制品依赖关系**：

```mermaid
graph LR
    proposal[proposal<br/>为什么和做什么] --> specs[specs<br/>需求规范]
    proposal --> design[design<br/>技术方案]
    specs --> tasks[tasks<br/>任务清单]
    design --> tasks
    tasks --> implement[实施<br/>AI生成代码]
```

**制品详解**：

| 制品 | 作用 | 何时创建 | 典型长度 |
|------|------|----------|----------|
| **proposal** | 阐述动机、范围、方法 | 第一个创建 | 1-2 页 |
| **specs** | Delta 格式的需求变更 | proposal 之后 | 取决于变更大小 |
| **design** | 技术方案和架构决策 | proposal 之后（可选） | 1-3 页 |
| **tasks** | 可勾选的实施清单 | specs + design 之后 | 10-30 个任务 |

### 2.3 Delta Specs（增量规范）

**Delta Specs 是什么**：只描述变化的部分，而非完整规范。

#### Delta 的四种操作

| 操作 | 标记 | 用途 | 示例 |
|------|------|------|------|
| **ADDED** | `## ADDED Requirements` | 新增需求 | 添加新功能 |
| **MODIFIED** | `## MODIFIED Requirements` | 修改需求 | 改变现有行为 |
| **REMOVED** | `## REMOVED Requirements` | 删除需求 | 废弃功能 |
| **RENAMED** | `## RENAMED Requirements` | 重命名 | 只改名称 |

#### Delta 示例

```markdown
# Delta for Auth

## ADDED Requirements

### Requirement: Two-Factor Authentication
The system MUST support 2FA login.

#### Scenario: 2FA login flow
- GIVEN user has 2FA enabled
- WHEN user logs in with valid credentials
- THEN system prompts for OTP code
- AND login completes after valid OTP

## MODIFIED Requirements

### Requirement: Session Timeout
The system SHALL expire sessions after 30 minutes.
(Previously: 60 minutes)

#### Scenario: Session expiration
- GIVEN an active user session
- WHEN 30 minutes pass without activity
- THEN user is logged out automatically

## REMOVED Requirements

### Requirement: Remember Me Checkbox
**Reason**: Deprecated for security compliance
**Migration**: Users should re-authenticate each session
```

#### 为什么使用 Delta？

**传统方式**：复制粘贴整个规范，审查者需要手动 diff

**Delta 方式**：只写变化部分

**优势对比**：

| 维度 | 传统全量 | Delta 增量 |
|------|---------|-----------|
| **可读性** | 需要 diff 工具 | 一目了然 |
| **冲突** | 多人易冲突 | 修改不同需求不冲突 |
| **审查** | 审查整个文档 | 只审查变化 |
| **棕地** | 需复制现有规范 | 只写变化 |

### 2.4 Archive（归档）

**归档是什么**：完成变更后，自动合并规范并移动到历史目录。

#### 归档流程

```mermaid
sequenceDiagram
    participant User
    participant OpenSpec
    participant Changes as changes/
    participant Specs as specs/
    participant Archive as archive/

    User->>OpenSpec: /opsx:archive add-dark-mode
    OpenSpec->>Changes: 读取 delta specs
    OpenSpec->>Specs: 合并到主规范
    Note over Specs: ADDED → 追加<br/>MODIFIED → 替换<br/>REMOVED → 删除
    OpenSpec->>Archive: 移动变更目录
    Note over Archive: 添加日期前缀<br/>2026-03-04-add-dark-mode
    OpenSpec-->>User: ✓ Archived
```

#### 归档前后对比

**归档前**：

```
openspec/
├── specs/
│   └── ui/spec.md           # 旧规范
└── changes/
    └── add-dark-mode/
        ├── proposal.md
        ├── specs/ui/spec.md # Delta
        └── ...
```

**归档后**：

```
openspec/
├── specs/
│   └── ui/spec.md           # 已更新（包含暗黑模式需求）
└── changes/
    └── archive/
        └── 2026-03-04-add-dark-mode/  # 完整保留
            ├── proposal.md
            ├── specs/ui/spec.md
            └── ...
```

### 2.5 目录结构完整图

```
your-project/
├── src/                    # 你的源码
├── openspec/               # OpenSpec 文件
│   ├── specs/              # 主规范（真理源）
│   │   ├── auth/
│   │   │   └── spec.md
│   │   ├── payment/
│   │   │   └── spec.md
│   │   └── ui/
│   │       └── spec.md
│   ├── changes/            # 进行中的变更
│   │   ├── add-feature-x/
│   │   │   ├── .openspec.yaml
│   │   │   ├── proposal.md
│   │   │   ├── specs/
│   │   │   ├── design.md
│   │   │   └── tasks.md
│   │   └── fix-bug-y/
│   │       └── ...
│   ├── changes/archive/    # 已完成的变更
│   │   ├── 2026-03-01-feature-a/
│   │   ├── 2026-03-02-bugfix-b/
│   │   └── 2026-03-04-feature-c/
│   ├── config.yaml         # 项目配置（可选）
│   └── schemas/            # 自定义工作流（可选）
└── .cursor/skills/         # AI 工具配置
    ├── openspec-new-change/
    ├── openspec-apply-change/
    └── ...
```

### 2.6 核心工作流一览

OpenSpec 支持灵活的工作流，以下是最常用的流程：

#### 工作流 A：快速开发（最常用）

```
/opsx:new → /opsx:ff → /opsx:apply → /opsx:archive
```

**适合**：需求清晰的功能、Bug 修复

#### 工作流 B：探索式开发

```
/opsx:explore → /opsx:new → /opsx:continue × N → /opsx:apply → /opsx:archive
```

**适合**：需求不明确、需要调研

#### 工作流 C：迭代式开发

```
/opsx:new → /opsx:continue → 修改制品 → /opsx:continue → /opsx:apply → /opsx:archive
```

**适合**：复杂功能、需要多次调整

**下一步**：查看完整工作流教程了解每种工作流的详细用法。

---

## 2.7 核心概念速查表

| 概念 | 简单解释 | 对应命令 |
|------|---------|----------|
| **Change** | 一个独立的功能文件夹 | `/opsx:new` |
| **Artifact** | 变更中的文档（proposal/specs/design/tasks） | `/opsx:continue` 或 `/opsx:ff` |
| **Delta** | 增量规范（ADDED/MODIFIED/REMOVED） | 在 specs/*.md 中编写 |
| **Archive** | 归档并合并规范 | `/opsx:archive` |
| **Apply** | 实施任务，生成代码 | `/opsx:apply` |

---

## 3. 完整工作流教程

OpenSpec 提供多种工作流以适应不同开发场景。本章通过实际示例详细讲解 4 种核心工作流。

### 3.1 工作流 A：快速开发（推荐）

**适用场景**：
- ✓ 需求明确的新功能
- ✓ 简单的 Bug 修复
- ✓ 快速迭代的功能
- ✓ 不需要深度技术设计的变更

**流程图**：

```mermaid
graph LR
    A["/opsx:new<br/>创建变更"] --> B["/opsx:ff<br/>生成所有制品"]
    B --> C["/opsx:apply<br/>实施任务"]
    C --> D["/opsx:archive<br/>归档变更"]
    
    style A fill:#e1f5ff
    style B fill:#fff4e6
    style C fill:#e8f5e9
    style D fill:#f3e5f5
```

#### 完整示例：添加导出功能

**需求**：为数据表格添加导出 CSV 的功能

##### 步骤 1：创建变更

```
You: /opsx:new add-csv-export

AI: ✓ Created openspec/changes/add-csv-export/
    Schema: spec-driven (default)
    
    Next artifact: proposal
    
    Use /opsx:continue for step-by-step creation,
    or /opsx:ff to generate all planning artifacts at once.
```

**目录结构**：

```
openspec/changes/add-csv-export/
└── .openspec.yaml
```

##### 步骤 2：快速生成所有制品

```
You: /opsx:ff

AI: Fast-forwarding through planning artifacts...
```

**AI 将依次生成**：

**proposal.md**：

```markdown
# Proposal: Add CSV Export

## Why
Users frequently request the ability to export table data for offline analysis.

## What
Add a CSV export button to the data table component.

## How
- Add export button to table toolbar
- Implement CSV conversion utility
- Trigger browser download
```

**specs/data-export/spec.md**（Delta 格式）：

```markdown
# Delta for Data Export

## ADDED Requirements

### Requirement: CSV Export
The system SHALL allow users to export table data to CSV format.

#### Scenario: User exports data
- GIVEN user is viewing a data table
- WHEN user clicks the "Export CSV" button
- THEN system downloads a CSV file with all visible data
- AND filename includes table name and timestamp

### Requirement: Export Button
The data table toolbar MUST display an "Export CSV" button.
```

**design.md**（可选，但 AI 可能生成）：

```markdown
# Design: CSV Export

## Technical Approach
- Use `json2csv` library for conversion
- Add ExportButton component to TableToolbar
- Implement browser download using Blob API

## Data Flow
Table → JSON → CSV → Blob → Download
```

**tasks.md**：

```markdown
# Tasks for add-csv-export

## 1. CSV Conversion Utility
- [ ] 1.1 Install json2csv dependency
- [ ] 1.2 Create src/utils/csvExport.ts
- [ ] 1.3 Implement convertToCSV function

## 2. UI Components
- [ ] 2.1 Create ExportButton component
- [ ] 2.2 Add button to TableToolbar
- [ ] 2.3 Add download icon

## 3. Integration
- [ ] 3.1 Wire up export handler
- [ ] 3.2 Test with sample data
```

**AI 输出**：

```
✓ proposal.md created
✓ specs/data-export/spec.md created
✓ design.md created
✓ tasks.md created (8 tasks)

All planning artifacts complete!
Ready for implementation with /opsx:apply
```

##### 步骤 3：实施变更

```
You: /opsx:apply

AI: Starting implementation of add-csv-export...
    
    Reading tasks.md...
    Found 8 tasks to complete.
    
    ✓ 1.1 Installed json2csv v6.0.0
    ✓ 1.2 Created src/utils/csvExport.ts
          [Shows code snippet]
    ✓ 1.3 Implemented convertToCSV function
    ✓ 2.1 Created src/components/ExportButton.tsx
    ✓ 2.2 Updated src/components/TableToolbar.tsx
    ✓ 2.3 Added download icon from icon library
    ✓ 3.1 Wired up export handler in Table component
    ✓ 3.2 Tested with sample data - works!
    
    All 8 tasks completed successfully!
    
    Files modified:
    - src/utils/csvExport.ts (new)
    - src/components/ExportButton.tsx (new)
    - src/components/TableToolbar.tsx (modified)
    - src/components/Table.tsx (modified)
    - package.json (updated dependencies)
    
    Next steps:
    - Verify the implementation with /opsx:verify
    - Or archive directly with /opsx:archive
```

##### 步骤 4：归档变更

```
You: /opsx:archive

AI: Archiving add-csv-export...
    
    1. Merging delta specs...
       ✓ specs/data-export/spec.md
         → openspec/specs/data-export/spec.md (new file)
    
    2. Moving change to archive...
       ✓ openspec/changes/add-csv-export/
         → openspec/changes/archive/2026-03-04-add-csv-export/
    
    Change archived successfully!
    
    Summary:
    - Added 2 new requirements to specs
    - Modified 4 source files
    - Created data-export spec
```

**完成！整个流程 5-15 分钟。**

---

### 3.2 工作流 B：探索式开发

**适用场景**：
- ✓ 需求不明确，需要调研
- ✓ 技术方案有多种选择
- ✓ 需要 AI 提供建议和分析
- ✓ 复杂的架构决策

**流程图**：

```mermaid
graph LR
    A["/opsx:explore<br/>探索问题"] --> B["/opsx:new<br/>创建变更"]
    B --> C["/opsx:continue<br/>逐步创建制品"]
    C --> D{需要调整?}
    D -->|是| E["手动编辑制品"]
    D -->|否| F["/opsx:apply<br/>实施"]
    E --> C
    F --> G["/opsx:archive<br/>归档"]
    
    style A fill:#fff3e0
    style B fill:#e1f5ff
    style C fill:#fff4e6
    style D fill:#fce4ec
    style E fill:#f1f8e9
    style F fill:#e8f5e9
    style G fill:#f3e5f5
```

#### 完整示例：优化搜索性能

**背景**：用户反馈搜索很慢，但不确定问题在哪里。

##### 步骤 1：探索问题空间

```
You: /opsx:explore
     The search is slow. Help me understand the problem.

AI: Let me investigate the search implementation...
    
    [AI reads code, analyzes architecture]
    
    **Findings**:
    
    1. Current Implementation:
       - Using sequential database queries
       - No caching layer
       - Full-text search on every keystroke
    
    2. Performance Bottlenecks:
       - DB query: 800-1200ms (main issue)
       - No debouncing: sends request on every keystroke
       - Large result sets: returning 1000+ items
    
    3. Optimization Options:
       
       Option A: Add ElasticSearch
       - Pros: Best search performance, scalable
       - Cons: Infrastructure complexity, cost
       - Effort: Medium-High
       
       Option B: Add Redis cache + optimize queries
       - Pros: Simpler, good performance improvement
       - Cons: Cache invalidation complexity
       - Effort: Medium
       
       Option C: Client-side debouncing + query optimization
       - Pros: Simple, no new dependencies
       - Cons: Limited improvement
       - Effort: Low
    
    **Recommendation**: Start with Option B (Redis cache)
    - 80% of queries can be cached
    - Simple to implement
    - Can add ElasticSearch later if needed
    
    Ready to create a change?
```

##### 步骤 2：创建变更

```
You: /opsx:new optimize-search-performance

AI: ✓ Created openspec/changes/optimize-search-performance/
    
    Next: Create proposal
```

##### 步骤 3：创建 proposal

```
You: /opsx:continue

AI: Creating proposal.md...
    
    ✓ proposal.md created
    
    Content summary:
    - Why: Current search takes 800-1200ms, users frustrated
    - What: Add Redis caching layer + query optimization
    - How: Cache search results, add debouncing, optimize queries
    
    Next artifact: specs or design
    Use /opsx:continue to proceed
```

##### 步骤 4：创建 specs

```
You: /opsx:continue

AI: Creating specs...
    
    ✓ specs/search/spec.md created
    
    Key requirements added:
    - MODIFIED: Search Response Time (< 200ms target)
    - ADDED: Search Result Caching
    - ADDED: Query Debouncing
    
    Next artifact: design
    Use /opsx:continue to proceed
```

##### 步骤 5：创建 design

```
You: /opsx:continue

AI: Creating design.md...
    
    ✓ design.md created
    
    Design includes:
    - Redis caching strategy (TTL: 5 minutes)
    - Cache key structure: search:{query}:{filters}
    - Cache invalidation on data updates
    - Debouncing: 300ms delay
    - Query optimization: indexed fields only
    
    Next artifact: tasks
    Use /opsx:continue to proceed
```

##### 步骤 6：审查并调整（可选）

```
You: The cache TTL seems too short for our use case. 
     Our data updates every 30 minutes.

AI: Good point! Let me update the design.
    
    [AI edits design.md]
    
    ✓ Updated cache TTL to 30 minutes
    ✓ Added cache warming strategy for popular queries
    
    Continue with /opsx:continue to generate tasks?
```

##### 步骤 7：创建 tasks

```
You: /opsx:continue

AI: Creating tasks.md...
    
    ✓ tasks.md created (15 tasks)
    
    Task groups:
    1. Redis setup and integration (4 tasks)
    2. Cache layer implementation (5 tasks)
    3. Debouncing and query optimization (3 tasks)
    4. Testing and monitoring (3 tasks)
    
    All planning artifacts complete!
    Ready for /opsx:apply
```

##### 步骤 8：实施

```
You: /opsx:apply

AI: [Implements all 15 tasks with detailed progress...]
    
    All tasks complete!
    Performance improvement: 800ms → 180ms average
```

##### 步骤 9：归档

```
You: /opsx:archive

AI: ✓ Archived optimize-search-performance
```

**总结**：探索式工作流适合复杂问题，通过 `/opsx:explore` 和 `/opsx:continue` 逐步推进。

---

### 3.3 工作流 C：迭代式开发

**适用场景**：
- ✓ 大型功能需要分阶段实施
- ✓ 规范需要多次审查和调整
- ✓ 技术方案需要反复推敲
- ✓ 跨团队协作需要反馈周期

**流程图**：

```mermaid
graph TD
    A["/opsx:new<br/>创建变更"] --> B["/opsx:continue<br/>创建 proposal"]
    B --> C{满意?}
    C -->|否| D["手动编辑<br/>proposal.md"]
    D --> B
    C -->|是| E["/opsx:continue<br/>创建 specs"]
    E --> F{满意?}
    F -->|否| G["手动编辑<br/>specs/*.md"]
    G --> E
    F -->|是| H["/opsx:continue<br/>创建 design"]
    H --> I{满意?}
    I -->|否| J["手动编辑<br/>design.md"]
    J --> H
    I -->|是| K["/opsx:continue<br/>创建 tasks"]
    K --> L["/opsx:apply<br/>实施"]
    L --> M["/opsx:archive<br/>归档"]
```

#### 完整示例：重构认证系统

**背景**：现有认证系统基于 Session，需要迁移到 JWT。

##### 步骤 1：创建变更

```
You: /opsx:new migrate-to-jwt

AI: ✓ Created openspec/changes/migrate-to-jwt/
```

##### 步骤 2：创建 proposal（第一次迭代）

```
You: /opsx:continue

AI: Creating proposal.md...
    
    ✓ Draft proposal created
    
    ## Why
    Current session-based auth doesn't scale horizontally.
    
    ## What
    Migrate to JWT-based authentication
    
    ## How
    - Replace session middleware with JWT
    - Update all auth endpoints
    - Migrate existing sessions
```

##### 步骤 3：审查并调整 proposal

```
You: We need to maintain backward compatibility for 30 days.
     Also, consider security implications of JWT storage.

AI: Excellent points! Let me update the proposal...
    
    ✓ Updated proposal.md
    
    Added:
    - Backward compatibility strategy (dual auth for 30 days)
    - Security considerations (httpOnly cookies, refresh tokens)
    - Migration plan for existing users
```

##### 步骤 4：创建 specs（第一次迭代）

```
You: /opsx:continue

AI: Creating specs based on updated proposal...
    
    ✓ specs/auth/spec.md created
    
    Key changes:
    ## MODIFIED Requirements
    ### Requirement: User Authentication
    The system SHALL support JWT-based authentication...
    
    ## ADDED Requirements
    ### Requirement: Token Refresh
    The system MUST implement refresh token mechanism...
    
    ### Requirement: Backward Compatibility
    The system SHALL accept both session and JWT auth for 30 days...
```

##### 步骤 5：团队审查 specs

```
You: The team reviewed the specs. Feedback:
     1. JWT expiry should be 15min, not 60min
     2. Add requirement for token revocation
     3. Specify claims to include in JWT

AI: Thanks for the feedback! Updating specs...
    
    [AI edits specs/auth/spec.md]
    
    ✓ Updated JWT expiry to 15 minutes
    ✓ Added token revocation requirement
    ✓ Specified JWT claims structure
    
    Specs updated. Continue with /opsx:continue?
```

##### 步骤 6：创建 design（第一次迭代）

```
You: /opsx:continue

AI: Creating design.md...
    
    ✓ design.md created
    
    ## Architecture
    - JWT library: jsonwebtoken
    - Storage: httpOnly cookies (access token) + secure cookie (refresh token)
    - Token revocation: Redis blacklist
    
    ## Migration Strategy
    - Phase 1 (Days 1-7): Dual auth mode
    - Phase 2 (Days 8-30): JWT preferred, session fallback
    - Phase 3 (Day 31+): JWT only
```

##### 步骤 7：技术团队审查 design

```
You: Security team suggests using asymmetric keys (RS256) instead of HS256.

AI: Good catch! Updating design for RS256...
    
    ✓ Changed to RS256 algorithm
    ✓ Added key management section
    ✓ Updated configuration requirements
    
    Design updated. Continue?
```

##### 步骤 8：创建 tasks

```
You: /opsx:continue

AI: Creating tasks.md based on finalized design...
    
    ✓ tasks.md created (32 tasks)
    
    Task breakdown:
    1. Key management setup (3 tasks)
    2. JWT utilities and middleware (6 tasks)
    3. Auth endpoints migration (8 tasks)
    4. Dual-auth mode implementation (5 tasks)
    5. Token revocation (4 tasks)
    6. Migration scripts (3 tasks)
    7. Testing and monitoring (3 tasks)
    
    All artifacts complete! Ready for /opsx:apply
```

##### 步骤 9：实施

```
You: /opsx:apply

AI: [Implements all 32 tasks...]
    
    Progress: 32/32 tasks completed
    
    Key changes:
    - Created JWT middleware
    - Migrated all 12 auth endpoints
    - Added token refresh API
    - Implemented revocation blacklist
    - Created migration script
    
    Ready for testing and archive.
```

##### 步骤 10：归档

```
You: /opsx:archive

AI: ✓ Archived migrate-to-jwt
    ✓ Merged auth specs to openspec/specs/auth/spec.md
```

**总结**：迭代式工作流允许多轮反馈和调整，适合复杂项目。

---

### 3.4 工作流 D：批量归档

**适用场景**：
- ✓ 多个变更同时完成
- ✓ 定期批量归档（如 Sprint 结束）
- ✓ 清理已完成的变更

**流程图**：

```mermaid
graph LR
    A["开发多个变更"] --> B["逐个 /opsx:apply"]
    B --> C["确认都已完成"]
    C --> D["/opsx:bulk-archive<br/>批量归档"]
    
    style D fill:#f3e5f5
```

#### 示例：Sprint 结束批量归档

```
You: /opsx:bulk-archive

AI: Found 3 completed changes ready for archive:
    
    1. add-csv-export
       - 1 spec file
       - Modified 4 source files
    
    2. fix-login-timeout
       - 1 spec file (modified existing)
       - Modified 2 source files
    
    3. improve-error-messages
       - 2 spec files
       - Modified 8 source files
    
    Archive all? (y/n)

You: y

AI: Archiving 3 changes...
    
    ✓ add-csv-export → archive/2026-03-04-add-csv-export/
    ✓ fix-login-timeout → archive/2026-03-04-fix-login-timeout/
    ✓ improve-error-messages → archive/2026-03-04-improve-error-messages/
    
    All changes archived!
    
    Updated specs:
    - openspec/specs/data-export/spec.md (new)
    - openspec/specs/auth/spec.md (updated)
    - openspec/specs/ui/spec.md (updated)
    - openspec/specs/errors/spec.md (new)
```

---

### 3.5 工作流 E：规范优先（严格模式）

**适用场景**：
- ✓ 高合规性要求的项目（金融、医疗）
- ✓ 需要外部审批的规范
- ✓ 多方协作的大型系统
- ✓ 已有详细需求文档

**流程图**：

```mermaid
graph TD
    A["/opsx:new<br/>创建变更"] --> B["/opsx:continue<br/>创建 proposal"]
    B --> C["审批 proposal"]
    C --> D{通过?}
    D -->|否| E["修改 proposal"]
    E --> C
    D -->|是| F["/opsx:continue<br/>创建 specs"]
    F --> G["合规审查 specs"]
    G --> H{通过?}
    H -->|否| I["修改 specs"]
    I --> G
    H -->|是| J["/opsx:continue<br/>创建 design"]
    J --> K["技术审查 design"]
    K --> L{通过?}
    L -->|否| M["修改 design"]
    M --> K
    L -->|是| N["/opsx:continue<br/>创建 tasks"]
    N --> O["审查 tasks"]
    O --> P["/opsx:apply<br/>实施"]
    P --> Q["/opsx:verify<br/>验证"]
    Q --> R["/opsx:archive<br/>归档"]
```

#### 示例：添加 GDPR 数据导出

**背景**：需要符合 GDPR 要求，添加用户数据导出功能。

##### 步骤 1-2：创建变更和 proposal

```
You: /opsx:new add-gdpr-data-export

AI: ✓ Created change

You: /opsx:continue

AI: ✓ proposal.md created
```

##### 步骤 3：法务审查 proposal

```
You: Legal team reviewed. Need to add:
     - Data retention policy reference
     - Consent withdrawal implications
     - Third-party data handling

AI: ✓ Updated proposal.md with legal requirements
```

##### 步骤 4：创建 specs（严格模式）

```
You: /opsx:continue

AI: ✓ specs/data-privacy/spec.md created
    
    ## ADDED Requirements
    
    ### Requirement: GDPR Data Export
    The system MUST allow users to export all personal data...
    
    [Detailed scenarios with GIVEN-WHEN-THEN]
```

##### 步骤 5：合规审查 specs

**审查清单**：
- [ ] 包含所有 GDPR 第 15 条要求
- [ ] 30 天内响应时间要求
- [ ] 数据格式符合标准
- [ ] 包含第三方数据声明

```
You: Compliance review passed. Proceed.

AI: Great! Continue with /opsx:continue for design.
```

##### 步骤 6-9：继续 design、tasks、实施、归档

```
You: /opsx:continue   # design
You: /opsx:continue   # tasks
You: /opsx:apply      # implementation
You: /opsx:verify     # verification
You: /opsx:archive    # archive
```

**总结**：严格模式确保每个阶段都经过审查，适合高合规性要求的项目。

---

### 3.6 工作流对比与选择

| 工作流 | 速度 | 灵活性 | 审查级别 | 适用场景 |
|--------|------|--------|----------|----------|
| **快速开发** | ⚡⚡⚡ | ⚡⚡ | ⚡ | 清晰需求、快速迭代 |
| **探索式** | ⚡⚡ | ⚡⚡⚡ | ⚡⚡ | 不明确需求、调研 |
| **迭代式** | ⚡⚡ | ⚡⚡⚡ | ⚡⚡ | 复杂功能、团队协作 |
| **规范优先** | ⚡ | ⚡⚡ | ⚡⚡⚡ | 高合规、多方审批 |

**选择建议**：

```mermaid
graph TD
    Start{需求明确?} -->|是| Clear{简单功能?}
    Start -->|否| Explore[探索式工作流]
    
    Clear -->|是| Fast[快速开发工作流]
    Clear -->|否| Complex{需要严格审查?}
    
    Complex -->|是| Strict[规范优先工作流]
    Complex -->|否| Iterative[迭代式工作流]
    
    style Fast fill:#e8f5e9
    style Explore fill:#fff3e0
    style Iterative fill:#e1f5ff
    style Strict fill:#f3e5f5
```

**决策树**：

1. **需求不明确** → 探索式
2. **需求明确 + 简单** → 快速开发
3. **需求明确 + 复杂 + 需要审查** → 规范优先
4. **需求明确 + 复杂 + 灵活调整** → 迭代式

---

## 4. 命令详解

本章深入介绍 OpenSpec 的 8 个核心命令，包括用法、参数、示例和最佳实践。

### 4.1 命令速查表

| 命令 | 用途 | 常用参数 | 输出 |
|------|------|----------|------|
| `/opsx:new` | 创建新变更 | `<name>` | 变更目录 |
| `/opsx:continue` | 生成下一个制品 | - | 制品文件 |
| `/opsx:ff` | 快速生成所有制品 | - | 所有制品 |
| `/opsx:apply` | 实施任务 | - | 代码变更 |
| `/opsx:explore` | 探索问题 | - | 分析报告 |
| `/opsx:archive` | 归档变更 | `[name]` | 归档目录 |
| `/opsx:verify` | 验证实施 | - | 验证报告 |
| `/opsx:status` | 查看状态 | `--change` | 制品状态 |

---

### 4.2 /opsx:new - 创建变更

**作用**：创建一个新的变更目录，开始开发流程。

#### 基本用法

```
/opsx:new <change-name>
```

#### 参数说明

| 参数 | 必需 | 说明 | 示例 |
|------|------|------|------|
| `<change-name>` | 是 | 变更名称（kebab-case） | `add-dark-mode` |
| `--schema` | 否 | 工作流模式 | `spec-driven`, `design-first` |

#### 命名规范

**推荐格式**：`<动词>-<名词>`

| 类型 | 动词 | 示例 |
|------|------|------|
| **新功能** | `add`, `implement` | `add-payment-gateway` |
| **修复** | `fix` | `fix-login-timeout` |
| **优化** | `optimize`, `improve` | `optimize-database-queries` |
| **重构** | `refactor`, `migrate` | `migrate-to-typescript` |
| **移除** | `remove`, `deprecate` | `remove-legacy-api` |

#### 示例 1：基本使用

```bash
You: /opsx:new add-notification-system

AI: ✓ Created openspec/changes/add-notification-system/
    ✓ Generated .openspec.yaml with default schema
    
    Change ready!
    
    Next steps:
    - Use /opsx:continue to create artifacts step by step
    - Or use /opsx:ff to generate all planning artifacts at once
    
    Current status:
    - proposal: pending
    - specs: pending
    - design: pending
    - tasks: pending
```

#### 示例 2：指定工作流模式

```bash
You: /opsx:new refactor-api-layer --schema design-first

AI: ✓ Created openspec/changes/refactor-api-layer/
    ✓ Using design-first workflow
    
    In design-first mode, you'll create:
    1. proposal (why & what)
    2. design (how - technical approach)
    3. specs (requirements derived from design)
    4. tasks (implementation checklist)
    
    Note: Design comes before specs in this workflow.
```

#### 常见问题

**Q: 变更名称可以包含中文吗？**

A: 不推荐。使用英文 kebab-case 以确保跨平台兼容性。

**Q: 可以在变更未完成时创建新变更吗？**

A: 可以！OpenSpec 支持并行开发多个变更。

**Q: 如何删除创建错误的变更？**

A: 直接删除目录：`rm -rf openspec/changes/wrong-change-name/`

---

### 4.3 /opsx:continue - 逐步创建制品

**作用**：按依赖顺序创建下一个制品，AI 引导整个过程。

#### 基本用法

```
/opsx:continue [artifact-id]
```

#### 参数说明

| 参数 | 必需 | 说明 | 示例 |
|------|------|------|------|
| `[artifact-id]` | 否 | 指定要创建的制品 | `proposal`, `specs` |

#### 制品创建顺序

**默认顺序**（spec-driven workflow）：

```
1. proposal → 2. specs → 3. design → 4. tasks
```

**AI 自动判断**：如果不指定 artifact-id，AI 会根据已完成的制品自动选择下一个。

#### 示例 1：按顺序创建

```bash
# 创建变更
You: /opsx:new add-email-verification

AI: ✓ Created. Next: proposal

# 创建 proposal
You: /opsx:continue

AI: ✓ proposal.md created
    Next: specs or design

# 创建 specs
You: /opsx:continue specs

AI: ✓ specs/auth/spec.md created
    Next: design

# 创建 design
You: /opsx:continue

AI: ✓ design.md created
    Next: tasks

# 创建 tasks
You: /opsx:continue

AI: ✓ tasks.md created (12 tasks)
    All artifacts complete! Ready for /opsx:apply
```

#### 示例 2：跳过 design（简单变更）

```bash
You: /opsx:new fix-typo-in-footer

AI: ✓ Created. Next: proposal

You: /opsx:continue

AI: ✓ proposal.md created

You: /opsx:continue tasks
     Skip design, this is simple.

AI: ✓ Skipping design (optional artifact)
    ✓ tasks.md created (2 tasks)
    
    Ready for /opsx:apply
```

#### 示例 3：修改后重新生成

```bash
# 创建 proposal
You: /opsx:continue

AI: ✓ proposal.md created

# 手动编辑 proposal.md 后
You: I updated the proposal. Regenerate specs based on changes.
     /opsx:continue specs

AI: ✓ Reading updated proposal.md...
    ✓ Regenerated specs/auth/spec.md
    
    Incorporated your changes:
    - Added 2FA requirement (from updated proposal)
    - Changed session timeout to 30min
```

#### 最佳实践

1. **首次创建**：让 AI 按顺序生成，了解依赖关系
2. **熟悉后**：可以跳过可选制品（如 design）
3. **需要调整**：手动编辑制品后，用 `/opsx:continue` 重新生成下游制品
4. **检查状态**：不确定进度时，运行 `openspec status --change <name>`

---

### 4.4 /opsx:ff - 快速生成所有制品

**作用**：一键生成所有规划制品（proposal + specs + design + tasks），跳过逐步确认。

#### 基本用法

```
/opsx:ff
```

#### 何时使用

| 使用 /opsx:ff | 使用 /opsx:continue |
|--------------|-------------------|
| ✓ 需求清晰明确 | 需求需要探索 |
| ✓ 简单到中等复杂度 | 复杂的架构设计 |
| ✓ 快速原型验证 | 需要团队审查 |
| ✓ Bug 修复 | 多方案需要讨论 |

#### 示例 1：快速功能开发

```bash
You: /opsx:new add-print-button
     /opsx:ff

AI: Fast-forwarding through all artifacts...
    
    ✓ proposal.md
      Why: Users want to print reports
      What: Add print button to report view
    
    ✓ specs/ui/spec.md
      ## ADDED Requirements
      ### Requirement: Print Button
      ...
    
    ✓ design.md
      Use browser print API with custom CSS
    
    ✓ tasks.md
      - [ ] 1.1 Add print button to ReportView
      - [ ] 1.2 Create print.css stylesheet
      - [ ] 1.3 Implement print handler
    
    All artifacts generated!
    Ready for /opsx:apply
```

#### 示例 2：快速 Bug 修复

```bash
You: /opsx:new fix-date-format
     /opsx:ff

AI: ✓ All artifacts generated in 10 seconds
    
    This is a simple fix:
    - Change date format from MM/DD/YYYY to YYYY-MM-DD
    - Update 3 components
    
    /opsx:apply to implement immediately?

You: /opsx:apply

AI: ✓ Fixed in 2 minutes
    All tests passing!
```

#### 对比：/opsx:ff vs /opsx:continue

**时间对比**：

```
/opsx:continue × 4:  约 5-10 分钟（含审查）
/opsx:ff:            约 30-60 秒（一次生成）
```

**控制对比**：

```
/opsx:continue:  每步审查，精确控制
/opsx:ff:        快速生成，后续可调整
```

**推荐策略**：
- 第一次尝试新功能 → 用 `/opsx:continue` 了解流程
- 熟悉后快速开发 → 用 `/opsx:ff` 提高效率

---

### 4.5 /opsx:apply - 实施任务

**作用**：读取 `tasks.md`，AI 自动完成所有任务，生成代码。

#### 基本用法

```
/opsx:apply
```

#### AI 执行流程

```mermaid
sequenceDiagram
    participant User
    participant AI as OpenSpec AI
    participant Tasks as tasks.md
    participant Code as Source Code

    User->>AI: /opsx:apply
    AI->>Tasks: 读取任务清单
    Tasks-->>AI: 返回所有任务
    
    loop 每个任务
        AI->>AI: 分析任务要求
        AI->>Code: 生成/修改代码
        Code-->>AI: 确认完成
        AI->>Tasks: 标记任务完成 ☑
    end
    
    AI-->>User: 所有任务完成！
```

#### 示例 1：完整实施过程

```bash
You: /opsx:apply

AI: Starting implementation of add-notification-system...
    
    Reading tasks.md... Found 15 tasks
    
    ══════════════════════════════════════
    Task 1/15: Install dependencies
    ══════════════════════════════════════
    
    ✓ Running: npm install react-toastify
    ✓ Updated package.json
    
    ══════════════════════════════════════
    Task 2/15: Create NotificationContext
    ══════════════════════════════════════
    
    ✓ Created src/context/NotificationContext.tsx
    
    ```typescript
    import { createContext, useContext, useState } from 'react';
    import { toast, ToastContainer } from 'react-toastify';
    
    interface NotificationContextType {
      notify: (message: string, type?: 'success' | 'error') => void;
    }
    
    const NotificationContext = createContext<NotificationContextType | null>(null);
    
    export const NotificationProvider: React.FC = ({ children }) => {
      const notify = (message: string, type = 'success') => {
        toast[type](message);
      };
      
      return (
        <NotificationContext.Provider value={{ notify }}>
          {children}
          <ToastContainer position="top-right" />
        </NotificationContext.Provider>
      );
    };
    
    export const useNotification = () => {
      const context = useContext(NotificationContext);
      if (!context) throw new Error('useNotification must be used within NotificationProvider');
      return context;
    };
    ```
    
    ══════════════════════════════════════
    Task 3/15: Wrap App with Provider
    ══════════════════════════════════════
    
    ✓ Updated src/App.tsx
    
    [Shows diff]
    
    ...
    
    ══════════════════════════════════════
    Task 15/15: Add usage example in docs
    ══════════════════════════════════════
    
    ✓ Created docs/notification-usage.md
    
    ══════════════════════════════════════
    Implementation Complete!
    ══════════════════════════════════════
    
    Summary:
    - Created: 8 files
    - Modified: 5 files
    - Installed: 1 dependency
    - All 15 tasks completed ✓
    
    Files changed:
    + src/context/NotificationContext.tsx
    + src/components/NotificationButton.tsx
    + src/hooks/useNotification.ts
    ~ src/App.tsx
    ~ src/components/Header.tsx
    ~ package.json
    
    Next: Verify with /opsx:verify or archive with /opsx:archive
```

#### 示例 2：任务失败处理

```bash
You: /opsx:apply

AI: Starting implementation...
    
    ✓ 1/10 tasks completed
    ✓ 2/10 tasks completed
    ✗ 3/10 Task failed: Database migration
    
    Error: Connection refused to database
    
    I encountered an error. Options:
    1. Fix the database connection issue first
    2. Skip this task and continue with others
    3. Stop and debug
    
    What would you like to do?

You: Skip for now, we'll handle migrations separately

AI: ✓ Skipped task 3
    ✓ 4/10 continuing...
    ...
    ✓ 10/10 completed (1 skipped)
    
    Summary: 9/10 tasks completed
    Skipped: Database migration (task 3)
```

#### 最佳实践

1. **运行前检查**：
   ```bash
   openspec status --change <name>
   ```
   确保所有制品已生成

2. **分阶段实施**（大型变更）：
   在 `tasks.md` 中标记阶段：
   ```markdown
   ## Phase 1: Core functionality
   - [ ] 1.1 ...
   
   ## Phase 2: UI polish
   - [ ] 2.1 ...
   ```
   
   AI 会按阶段逐步实施

3. **实施前备份**（可选）：
   ```bash
   git add . && git commit -m "Before applying changes"
   ```

---

### 4.6 /opsx:explore - 探索模式

**作用**：AI 帮助探索问题、调研技术方案、分析现有代码。

#### 基本用法

```
/opsx:explore
<你的问题或探索方向>
```

#### 使用场景

| 场景 | 示例提示 |
|------|----------|
| **问题不明确** | "Users complain about slow page load. Help me understand why." |
| **技术选型** | "Compare Redis vs Memcached for our caching needs." |
| **代码调研** | "How does our current authentication system work?" |
| **方案设计** | "What's the best way to implement real-time notifications?" |

#### 示例 1：问题诊断

```bash
You: /opsx:explore
     Our API returns 500 errors intermittently. 
     Help me find the root cause.

AI: Investigating intermittent 500 errors...
    
    **Analysis Process**:
    
    1. Reading error logs...
       - Found 47 occurrences in last 24 hours
       - Pattern: Only happens during peak hours (10am-12pm)
    
    2. Checking database connections...
       - Connection pool size: 10
       - Peak concurrent requests: 25-30
       - **Issue found**: Connection pool exhaustion!
    
    3. Reviewing code...
       - File: src/db/connection.ts
       - Current: `max: 10` connections
       - Missing: Connection timeout handling
    
    **Root Cause**: Database connection pool too small
    
    **Recommended Fix**:
    1. Increase pool size to 50
    2. Add connection timeout (10s)
    3. Implement connection retry logic
    
    **Next Steps**:
    - Create a change with /opsx:new fix-db-connection-pool
    - I can generate the fix based on this analysis
    
    Ready to proceed?
```

#### 示例 2：技术选型

```bash
You: /opsx:explore
     We need to add a caching layer. 
     Compare Redis vs Memcached vs in-memory cache.

AI: Analyzing caching options for your project...
    
    **Context**: Reviewing your architecture...
    - Node.js backend
    - Microservices architecture
    - Current: No caching
    - Traffic: ~1000 req/min peak
    
    **Comparison**:
    
    | Feature | Redis | Memcached | In-Memory |
    |---------|-------|-----------|-----------|
    | Persistence | ✓ | ✗ | ✗ |
    | Data structures | ✓ Rich | ✗ Key-value only | ✓ Flexible |
    | Distributed | ✓ | ✓ | ✗ |
    | Learning curve | Medium | Low | Low |
    | Scalability | High | High | Low |
    
    **Analysis**:
    
    1. **Redis** (Recommended ⭐)
       - Pros: Persistence, rich data types, pub/sub support
       - Cons: Slightly slower than Memcached
       - Best for: Your microservices need pub/sub for cache invalidation
    
    2. **Memcached**
       - Pros: Fastest, simple
       - Cons: No persistence, limited data types
       - Best for: Pure caching, no complex needs
    
    3. **In-Memory (node-cache)**
       - Pros: No external dependency, simple
       - Cons: Doesn't scale across instances
       - Best for: Single-instance apps
    
    **Recommendation**: Use Redis
    - Your microservices architecture benefits from pub/sub
    - Persistence protects against cold starts
    - Can use for rate limiting later
    
    Ready to create a change?

You: Yes, let's go with Redis

AI: Great! Creating change...
    /opsx:new add-redis-caching
```

#### 示例 3：代码理解

```bash
You: /opsx:explore
     How does our payment processing work?

AI: Investigating payment flow...
    
    **Payment Architecture**:
    
    1. Entry Point: src/routes/payment.ts
       ```
       POST /api/payment/create
       → PaymentController.createPayment()
       ```
    
    2. Controller: src/controllers/PaymentController.ts
       - Validates payment data
       - Calls PaymentService
    
    3. Service: src/services/PaymentService.ts
       - Integrates with Stripe API
       - Creates payment intent
       - Handles webhooks
    
    4. Models: src/models/Payment.ts
       - Stores payment records in PostgreSQL
       - Tracks status: pending → processing → completed/failed
    
    **Current Flow**:
    ```mermaid
    sequenceDiagram
        User->>API: POST /api/payment/create
        API->>Controller: createPayment()
        Controller->>Service: processPayment()
        Service->>Stripe: Create payment intent
        Stripe-->>Service: Payment intent ID
        Service->>DB: Save payment record
        Service-->>User: Return payment details
    ```
    
    **Key Files**:
    - src/routes/payment.ts (38 lines)
    - src/controllers/PaymentController.ts (156 lines)
    - src/services/PaymentService.ts (284 lines)
    - src/models/Payment.ts (95 lines)
    
    What would you like to explore further?
```

#### 探索模式的价值

**传统方式**：
- 手动阅读代码
- 搜索关键词
- 尝试理解架构
- 耗时：1-2 小时

**OpenSpec 探索模式**：
- AI 自动分析
- 生成架构图
- 总结关键路径
- 耗时：2-5 分钟

---

### 4.7 /opsx:archive - 归档变更

**作用**：完成变更后，合并 Delta Specs 到主规范，并移动到 archive 目录。

#### 基本用法

```bash
# 归档当前变更（自动检测）
/opsx:archive

# 归档指定变更
/opsx:archive <change-name>
```

#### 归档操作详解

**归档执行的操作**：

1. **合并 Delta Specs**
   ```
   openspec/changes/add-feature/specs/auth/spec.md (Delta)
                    ↓
   openspec/specs/auth/spec.md (Main Spec)
   ```

2. **添加日期前缀**
   ```
   add-feature → 2026-03-04-add-feature
   ```

3. **移动到 archive**
   ```
   changes/add-feature/ → changes/archive/2026-03-04-add-feature/
   ```

#### Delta 合并规则

| Delta 操作 | 合并行为 | 示例 |
|-----------|---------|------|
| **ADDED** | 追加到规范末尾 | 新增 2FA 需求 |
| **MODIFIED** | 替换现有需求 | 修改 session timeout |
| **REMOVED** | 从规范中删除 | 移除旧的登录方式 |
| **RENAMED** | 修改需求名称 | User Login → User Authentication |

#### 示例 1：简单归档

```bash
You: /opsx:archive

AI: Archiving add-notification-system...
    
    ══════════════════════════════════════
    Step 1: Merging delta specs
    ══════════════════════════════════════
    
    Processing specs/notifications/spec.md...
    
    ## ADDED Requirements (3 found)
    ✓ Requirement: Notification Display
    ✓ Requirement: Notification Persistence
    ✓ Requirement: Notification Settings
    
    Target: openspec/specs/notifications/spec.md (new file)
    
    ✓ Created new spec file
    ✓ Added 3 requirements
    
    ══════════════════════════════════════
    Step 2: Moving to archive
    ══════════════════════════════════════
    
    ✓ Renamed: add-notification-system
             → 2026-03-04-add-notification-system
    
    ✓ Moved to: openspec/changes/archive/
    
    ══════════════════════════════════════
    Archive Complete!
    ══════════════════════════════════════
    
    Summary:
    - Created: openspec/specs/notifications/spec.md
    - Added: 3 requirements
    - Archived: openspec/changes/archive/2026-03-04-add-notification-system/
    
    Your main specs are now updated!
```

#### 示例 2：复杂归档（多个 Delta 文件）

```bash
You: /opsx:archive refactor-auth-system

AI: Archiving refactor-auth-system...
    
    Found 3 delta spec files:
    1. specs/auth/spec.md
    2. specs/session/spec.md
    3. specs/security/spec.md
    
    ══════════════════════════════════════
    Processing specs/auth/spec.md
    ══════════════════════════════════════
    
    ## MODIFIED Requirements (2)
    ✓ "User Authentication" updated
    ✓ "Password Reset" updated
    
    ## ADDED Requirements (1)
    ✓ "Token Refresh" added
    
    Target: openspec/specs/auth/spec.md
    ✓ Merged successfully
    
    ══════════════════════════════════════
    Processing specs/session/spec.md
    ══════════════════════════════════════
    
    ## REMOVED Requirements (1)
    ✓ "Session Storage" removed
    
    Reason: Migrated to JWT tokens
    
    Target: openspec/specs/session/spec.md
    ✓ Merged successfully
    
    ══════════════════════════════════════
    Processing specs/security/spec.md
    ══════════════════════════════════════
    
    ## ADDED Requirements (2)
    ✓ "JWT Security" added
    ✓ "Token Revocation" added
    
    Target: openspec/specs/security/spec.md (new file)
    ✓ Created and merged
    
    ══════════════════════════════════════
    Archive Complete!
    ══════════════════════════════════════
    
    Summary:
    - Modified: 2 spec files
    - Created: 1 spec file
    - Total changes: 2 modified, 1 added, 1 removed
    - Archived to: archive/2026-03-04-refactor-auth-system/
```

#### 归档前检查清单

在归档前，确保：

- [ ] 所有任务已完成（`/opsx:apply` 成功）
- [ ] 代码已测试，功能正常
- [ ] 没有 linter 错误
- [ ] 团队已审查（如需要）

#### 常见问题

**Q: 归档后发现问题怎么办？**

A: 创建新的变更修复：
```bash
/opsx:new fix-notification-bug
```
不要尝试"反归档"或修改 archive 中的文件。

**Q: 可以归档未完成的变更吗？**

A: 不推荐。archive 代表"已完成并合并"。未完成的变更应该留在 `changes/` 目录。

**Q: 归档是否可以撤销？**

A: 可以手动撤销，但不推荐：
```bash
# 移回 changes（不推荐）
mv changes/archive/2026-03-04-feature/ changes/feature/

# 手动回退 specs 中的变更（复杂且容易出错）
```

更好的做法是创建新变更来回退功能。

---

### 4.8 /opsx:verify - 验证实施

**作用**：验证实施的代码是否符合规范要求。

#### 基本用法

```
/opsx:verify
```

#### 验证内容

```mermaid
graph TD
    A["/opsx:verify"] --> B["读取 specs/"]
    A --> C["读取 tasks.md"]
    A --> D["扫描源代码"]
    
    B --> E["检查需求覆盖"]
    C --> F["检查任务完成"]
    D --> G["检查代码实现"]
    
    E --> H["生成验证报告"]
    F --> H
    G --> H
    
    style H fill:#e8f5e9
```

#### 示例 1：全部通过

```bash
You: /opsx:verify

AI: Verifying add-csv-export implementation...
    
    ══════════════════════════════════════
    1. Checking specs coverage
    ══════════════════════════════════════
    
    ✓ Requirement: CSV Export
      ✓ Found implementation in src/utils/csvExport.ts
      ✓ Export button present in TableToolbar.tsx
    
    ✓ Requirement: Export Button
      ✓ Button component created
      ✓ Integrated in data table
    
    Coverage: 2/2 requirements (100%)
    
    ══════════════════════════════════════
    2. Checking task completion
    ══════════════════════════════════════
    
    ✓ Task 1.1: Install json2csv ✓
    ✓ Task 1.2: Create csvExport.ts ✓
    ✓ Task 1.3: Implement conversion ✓
    ✓ Task 2.1: Create ExportButton ✓
    ✓ Task 2.2: Add to toolbar ✓
    ✓ Task 2.3: Add icon ✓
    ✓ Task 3.1: Wire up handler ✓
    ✓ Task 3.2: Test with data ✓
    
    Completion: 8/8 tasks (100%)
    
    ══════════════════════════════════════
    3. Code quality checks
    ══════════════════════════════════════
    
    ✓ No linting errors
    ✓ All imports resolved
    ✓ TypeScript types valid
    
    ══════════════════════════════════════
    Verification Passed! ✓
    ══════════════════════════════════════
    
    All requirements implemented correctly.
    Ready to archive with /opsx:archive
```

#### 示例 2：发现问题

```bash
You: /opsx:verify

AI: Verifying add-real-time-chat implementation...
    
    ══════════════════════════════════════
    Issues Found
    ══════════════════════════════════════
    
    ✗ Requirement: Message Delivery Guarantee
      Status: NOT IMPLEMENTED
      Expected: Messages saved to DB before sending
      Found: Messages sent directly via WebSocket
      Impact: Messages may be lost on disconnection
      
      Suggested fix:
      - Add message queue (Redis or database)
      - Implement retry mechanism
    
    ✗ Task 4.2: Add reconnection logic
      Status: INCOMPLETE
      File: src/services/ChatService.ts
      Issue: Reconnection logic missing
    
    ✓ All other requirements met (5/6)
    ✓ Other tasks complete (18/19)
    
    ══════════════════════════════════════
    Verification Failed
    ══════════════════════════════════════
    
    2 issues need to be addressed before archiving.
    
    Options:
    1. Fix the issues now
    2. Create a follow-up change for these issues
    3. Update specs to match actual implementation
    
    What would you like to do?

You: Fix the issues now

AI: Fixing identified issues...
    
    ✓ Added message persistence to DB
    ✓ Implemented reconnection logic
    
    Running verification again...
    ✓ All requirements now met!
    
    Ready to archive.
```

#### 验证最佳实践

1. **Always verify before archive**
   ```bash
   /opsx:apply → /opsx:verify → /opsx:archive
   ```

2. **Verify after manual code changes**
   如果在 `/opsx:apply` 后手动修改了代码，再次运行 `/opsx:verify`

3. **Use verify for regression checks**
   修改其他代码后，验证是否影响已有规范：
   ```bash
   openspec verify --all
   ```

---

### 4.9 /opsx:status - 查看状态

**作用**：查看变更的制品状态、任务进度、规范概览。

#### 基本用法

```bash
# 查看当前变更状态（自动检测）
openspec status

# 查看指定变更状态
openspec status --change <name>

# 查看所有变更
openspec status --all
```

#### 示例 1：单个变更状态

```bash
$ openspec status --change add-notification-system

Change: add-notification-system
Schema: spec-driven
Created: 2026-03-04 10:30:15

Artifacts:
  ✓ proposal.md       (completed)
  ✓ specs/            (1 file completed)
  ✓ design.md         (completed)
  ✓ tasks.md          (completed)

Tasks: 15/15 completed (100%)

Ready for: archive
```

#### 示例 2：进行中的变更

```bash
$ openspec status

Change: refactor-database-layer
Schema: spec-driven
Created: 2026-03-04 14:22:30

Artifacts:
  ✓ proposal.md       (completed)
  ✓ specs/            (2 files completed)
  ⧗ design.md         (in progress)
  ⊘ tasks.md          (pending)

Next: Continue creating design.md
Use: /opsx:continue
```

#### 示例 3：所有变更概览

```bash
$ openspec status --all

Active Changes (2):
  
  1. add-notification-system
     Status: Ready for archive
     Tasks: 15/15 (100%)
     
  2. refactor-database-layer
     Status: In progress
     Next: Create design.md

Archived Changes (5):
  - 2026-03-01-add-dark-mode
  - 2026-03-02-fix-login-bug
  - 2026-03-03-optimize-queries
  - 2026-03-04-add-csv-export
  - 2026-03-04-improve-error-messages

Specs Overview:
  - auth/ (3 files)
  - ui/ (2 files)
  - data-export/ (1 file)
  - notifications/ (1 file)
  Total: 7 spec files
```

---

### 4.10 /opsx:sync - 同步规范到代码

**作用**：将主规范（`openspec/specs/`）的要求同步到代码，确保代码符合规范。

#### 基本用法

```bash
openspec sync
```

#### 使用场景

**场景 1：代码漂移（Code Drift）**

```bash
# 开发过程中，代码偏离了规范
$ openspec sync

AI: Checking code against specs...
    
    Found 3 violations:
    
    1. specs/auth/spec.md
       Requirement: Session Timeout (30 minutes)
       Current code: 60 minutes (src/auth/session.ts:15)
       
    2. specs/ui/spec.md
       Requirement: Button color #007bff
       Current code: #0066cc (src/styles/button.css:8)
    
    3. specs/api/spec.md
       Requirement: Rate limit 100 req/min
       Current code: 50 req/min (src/middleware/rateLimit.ts:12)
    
    Fix these violations?

You: Yes

AI: ✓ Fixed session timeout to 30 minutes
    ✓ Updated button color to #007bff
    ✓ Changed rate limit to 100 req/min
    
    Code now matches specs!
```

**场景 2：手动修改代码后验证**

```bash
# 你直接修改了代码，想确保仍符合规范
$ openspec sync --verify-only

AI: Verification mode (no changes will be made)...
    
    ✓ All requirements met
    ✓ Code matches specs
    
    No violations found!
```

---

### 4.11 /opsx:propose - 一键生成 Proposal

**作用**：快速提议功能，AI 立即生成完整的 proposal（可选，需 OpenSpec v0.15+）。

#### 基本用法

```
/opsx:propose <idea>
```

#### 示例

```bash
You: /opsx:propose "Add email notifications for important events"

AI: Generating proposal...
    
    ✓ Created openspec/changes/add-email-notifications/proposal.md
    
    ## Proposal Summary
    
    **Why**: Users miss important events when not actively using the app
    
    **What**: Send email notifications for:
    - New messages
    - Payment confirmations
    - System alerts
    
    **How**:
    - Integrate SendGrid API
    - Create email templates
    - Add notification preferences
    
    **Estimated scope**: Medium (3-5 days)
    
    Review the proposal and then:
    - Continue with /opsx:continue to create specs
    - Or edit proposal.md if changes needed
```

**对比 /opsx:new vs /opsx:propose**：

```
/opsx:new:     创建空变更 → 你或 AI 填充内容
/opsx:propose: AI 立即生成 proposal → 你审查调整
```

---

## 5. 场景化使用示例

本章提供 7 个真实场景的完整示例，展示如何在不同情况下使用 OpenSpec。

---

### 5.1 场景 1：新功能开发（从零到一）

**需求**：为 SaaS 产品添加团队协作功能

**背景**：
- 现有：单用户账户系统
- 目标：支持多人团队，权限管理

#### 完整流程

##### 第 1 步：创建变更

```
You: /opsx:new add-team-collaboration

AI: ✓ Created openspec/changes/add-team-collaboration/
```

##### 第 2 步：快速生成制品

```
You: /opsx:ff

AI: Generating all artifacts...
    
    ✓ proposal.md
      Why: Users request multi-user collaboration
      What: Add teams, roles, permissions
      How: Team model, RBAC, invitation system
    
    ✓ specs/teams/spec.md
      ## ADDED Requirements
      - Team creation and management
      - Role-based access control (Owner, Admin, Member)
      - Team invitation via email
      - Permission checks on all operations
    
    ✓ design.md
      ## Data Model
      - Team { id, name, createdAt }
      - TeamMember { teamId, userId, role }
      - Permissions { resource, actions }
      
      ## Access Control
      - Middleware: checkTeamPermission()
      - Routes: Protected by role
    
    ✓ tasks.md (28 tasks)
      1. Database schema and migrations
      2. Team CRUD APIs
      3. Role and permission system
      4. Invitation flow
      5. UI components
      6. Integration with existing features
```

##### 第 3 步：实施

```
You: /opsx:apply

AI: Implementing 28 tasks...
    
    [Progress updates...]
    
    ✓ All tasks completed!
    
    Key deliverables:
    - Database: 3 new tables (teams, team_members, invitations)
    - API: 12 new endpoints (/api/teams/*)
    - Components: TeamList, TeamSettings, InvitationModal
    - Middleware: Permission checking
    - Tests: 15 new test cases
```

##### 第 4 步：归档

```
You: /opsx:archive

AI: ✓ Archived add-team-collaboration
    ✓ Created openspec/specs/teams/spec.md
```

**总耗时**：30-60 分钟（大型功能）

---

### 5.2 场景 2：Bug 修复（快速响应）

**问题**：用户登录后偶尔显示错误的用户名

**紧急程度**：高

#### 快速修复流程

##### 第 1 步：探索问题

```
You: /opsx:explore
     Users report seeing wrong username after login.
     It happens randomly. Help me debug.

AI: Investigating the issue...
    
    **Code Analysis**:
    
    1. Login flow: src/auth/login.ts
       - Stores userId in session ✓
       - Fetches user data on page load ✓
    
    2. User display: src/components/UserProfile.tsx
       - Uses React state for username
       - **BUG FOUND**: Race condition!
       
       ```typescript
       // Current (buggy) code
       useEffect(() => {
         fetchUserData(userId); // Async, no await
         setUsername(userData.name); // Uses stale data!
       }, [userId]);
       ```
    
    **Root Cause**: Setting username before async fetch completes
    
    **Fix**: Add proper async handling
    
    Ready to create a fix?
```

##### 第 2 步：快速修复

```
You: /opsx:new fix-username-race-condition
     /opsx:ff
     /opsx:apply

AI: ✓ Change created
    ✓ All artifacts generated
    ✓ Implementing fix...
    
    Fixed in src/components/UserProfile.tsx:
    - Added async/await
    - Added loading state
    - Added error handling
    
    ✓ All tests passing
    
    Ready to deploy!

You: /opsx:archive

AI: ✓ Archived fix-username-race-condition
```

**总耗时**：5-10 分钟

---

### 5.3 场景 3：大型重构（多阶段）

**需求**：将 JavaScript 项目迁移到 TypeScript

**挑战**：
- 300+ 文件需要迁移
- 不能一次性全部重构
- 需要保持项目可运行状态

#### 分阶段策略

##### 阶段 1：规划和准备

```
You: /opsx:new migrate-to-typescript

AI: ✓ Created change

You: This is a large migration. Let's plan carefully.
     /opsx:continue

AI: Creating proposal.md...
    
    ✓ Proposal includes:
    - Migration strategy: Bottom-up (utils → services → components)
    - 3 phases over 2 weeks
    - Keeping JS and TS coexisting
    
    Continue?

You: /opsx:continue

AI: Creating specs and design...
    
    ✓ specs/codebase/spec.md
      ## MODIFIED Requirements
      ### Requirement: Type Safety
      The system SHALL use TypeScript for all new code...
    
    ✓ design.md
      ## Phase 1 (Days 1-5): Utils and Types
      - Migrate src/utils/
      - Create type definitions
      - Setup tsconfig.json
      
      ## Phase 2 (Days 6-10): Services Layer
      - Migrate src/services/
      - Add type annotations
      
      ## Phase 3 (Days 11-14): Components
      - Migrate src/components/
      - Remove all .js files
```

##### 阶段 2：分批实施

```
You: Let's start with Phase 1 only.
     Update tasks.md to only include Phase 1.

AI: ✓ Updated tasks.md (Phase 1 only, 12 tasks)

You: /opsx:apply

AI: Implementing Phase 1...
    ✓ 12/12 tasks completed
    ✓ All utils migrated to TypeScript
    ✓ Build passing

You: Great! Don't archive yet. We'll continue with Phase 2.
```

##### 阶段 3：继续后续阶段

```
You: Update tasks.md with Phase 2 tasks.

AI: ✓ Updated tasks.md (Phase 2, 18 tasks)

You: /opsx:apply

AI: Implementing Phase 2...
    ✓ 18/18 tasks completed
    ✓ Services layer migrated

# Similar for Phase 3...
```

##### 阶段 4：最终归档

```
You: All phases complete. Archive now.
     /opsx:archive

AI: ✓ Archived migrate-to-typescript
    ✓ Updated specs/codebase/spec.md
    
    Migration complete!
    - Migrated: 300+ files
    - Type coverage: 95%
```

**关键点**：
- 大型重构分阶段进行
- 每阶段独立测试
- 最后统一归档

---

### 5.4 场景 4：API 版本升级（向后兼容）

**需求**：发布 API v2，同时保持 v1 兼容

**挑战**：
- 不能破坏现有客户端
- 需要逐步迁移用户

#### 完整流程

##### 第 1 步：探索现有 API

```
You: /opsx:explore
     Analyze our current API structure for v1.
     I want to understand before adding v2.

AI: Analyzing API v1...
    
    **Current Structure**:
    - Base: /api/
    - Endpoints: 24 total
    - Authentication: API keys
    - Rate limiting: 1000 req/hour
    
    **Key endpoints**:
    - GET  /api/users
    - POST /api/users
    - GET  /api/projects
    - POST /api/projects
    - ...
    
    **What's changing in v2?**
```

##### 第 2 步：创建 v2 变更

```
You: V2 changes:
     - New auth: JWT instead of API keys
     - Pagination: cursor-based instead of offset
     - Response format: camelCase instead of snake_case
     
     /opsx:new add-api-v2

AI: ✓ Created change

You: /opsx:continue

AI: Creating proposal...
    
    ✓ proposal.md
    
    ## Backward Compatibility Strategy
    - Both v1 and v2 run simultaneously
    - v1: /api/* (unchanged)
    - v2: /api/v2/*
    - Shared business logic
    - Deprecation timeline: v1 EOL in 12 months
```

##### 第 3 步：创建 specs

```
You: /opsx:continue

AI: ✓ specs/api-v2/spec.md
    
    ## ADDED Requirements
    
    ### Requirement: API Versioning
    The system SHALL support both v1 and v2 APIs concurrently.
    
    ### Requirement: JWT Authentication (v2)
    API v2 SHALL use JWT token authentication.
    
    ### Requirement: Cursor Pagination (v2)
    API v2 SHALL use cursor-based pagination.
    
    ### Requirement: Response Format (v2)
    API v2 responses SHALL use camelCase.
    
    ## MODIFIED Requirements
    
    ### Requirement: API Authentication
    The system SHALL support:
    - API keys for v1 (existing)
    - JWT tokens for v2 (new)
```

##### 第 4 步：实施

```
You: /opsx:ff
     /opsx:apply

AI: ✓ All artifacts generated
    ✓ Implementation started...
    
    Key changes:
    - Created src/api/v2/ directory
    - Implemented JWT middleware
    - Added cursor pagination utilities
    - Created response transformers
    - Updated 24 endpoints for v2
    - Both v1 and v2 routes working
    
    ✓ Tested both versions:
      - v1: /api/users ✓
      - v2: /api/v2/users ✓

You: /opsx:archive

AI: ✓ Archived add-api-v2
```

**结果**：
- v1 API 保持不变
- v2 API 全新路径
- 平滑迁移路径

---

### 5.5 场景 5：性能优化（数据驱动）

**问题**：首页加载时间 > 3 秒，用户体验差

**目标**：优化到 < 1 秒

#### 优化流程

##### 第 1 步：性能分析

```
You: /opsx:explore
     Homepage takes 3+ seconds to load.
     Help me find bottlenecks.

AI: Running performance analysis...
    
    **Profiling Results**:
    
    1. Initial page load: 3200ms
       - HTML: 50ms
       - JS bundle: 2800ms ⚠️ (MAIN ISSUE)
       - CSS: 150ms
       - API calls: 200ms
    
    2. JS Bundle Analysis:
       - Size: 2.8 MB uncompressed
       - Main culprits:
         • lodash (full library): 580 KB
         • moment.js: 320 KB
         • Unused dependencies: 450 KB
    
    3. API Performance:
       - /api/homepage-data: 180ms (acceptable)
       - 3 sequential calls (could be parallel)
    
    **Optimization Opportunities**:
    
    | 优化项 | 预计提升 | 难度 |
    |--------|---------|------|
    | Code splitting | -1500ms | Medium |
    | Tree shaking | -600ms | Low |
    | Replace moment with date-fns | -250ms | Low |
    | Parallel API calls | -120ms | Low |
    
    **Total potential**: 3200ms → ~730ms
    
    Ready to create optimization change?
```

##### 第 2 步：创建优化变更

```
You: /opsx:new optimize-homepage-performance
     /opsx:ff

AI: ✓ All artifacts generated
    
    Optimization plan includes:
    - Webpack code splitting configuration
    - Replace moment.js with date-fns
    - Remove unused lodash imports
    - Parallelize API calls
    - Add lazy loading for below-fold components
```

##### 第 3 步：实施优化

```
You: /opsx:apply

AI: Implementing performance optimizations...
    
    ✓ 1. Code splitting
       - Configured dynamic imports
       - Split into 5 chunks
       - Main bundle: 2.8MB → 450KB
    
    ✓ 2. Date library swap
       - Replaced moment with date-fns
       - Bundle reduction: -320KB
    
    ✓ 3. Tree shaking
       - Replaced: import _ from 'lodash'
       - With: import { debounce, throttle } from 'lodash-es'
       - Bundle reduction: -540KB
    
    ✓ 4. Parallel API calls
       - Changed from sequential to Promise.all()
       - Time saved: ~120ms
    
    ✓ 5. Lazy loading
       - Below-fold components loaded on demand
       - Initial load reduced
    
    **Performance Results**:
    
    Before:
    - Bundle size: 2.8 MB
    - Load time: 3200ms
    
    After:
    - Bundle size: 650 KB (-77%)
    - Load time: 850ms (-73%)
    
    ✓ Target achieved! (<1 second)
```

##### 第 4 步：归档

```
You: /opsx:archive

AI: ✓ Archived optimization
    ✓ Updated specs/performance/spec.md
```

**关键要点**：
- 先分析再优化（数据驱动）
- 量化每项优化的效果
- 验证性能提升

---

### 5.6 场景 6：安全漏洞修复（紧急）

**警报**：发现 SQL 注入漏洞，需要立即修复

**严重程度**：高危

#### 紧急修复流程

##### 第 1 步：快速创建变更

```
You: /opsx:new fix-sql-injection-vulnerability
     Security issue, need to fix ASAP!

AI: ✓ Created emergency fix change
```

##### 第 2 步：AI 分析漏洞

```
You: /opsx:explore
     Scan codebase for SQL injection vulnerabilities.

AI: Security scan in progress...
    
    ⚠️ Found 3 SQL injection vulnerabilities:
    
    1. src/controllers/UserController.ts:45
       ```typescript
       const query = `SELECT * FROM users WHERE id = ${req.params.id}`;
       db.query(query); // ⚠️ VULNERABLE
       ```
       
    2. src/controllers/SearchController.ts:23
       ```typescript
       const query = `SELECT * FROM posts WHERE title LIKE '%${req.query.q}%'`;
       // ⚠️ VULNERABLE
       ```
    
    3. src/services/ReportService.ts:67
       ```typescript
       const query = `DELETE FROM logs WHERE date < '${params.date}'`;
       // ⚠️ VULNERABLE
       ```
    
    **Fix Strategy**: Use parameterized queries
    
    Ready to generate fix?
```

##### 第 3 步：快速生成和实施

```
You: /opsx:ff
     /opsx:apply

AI: ✓ Generated all artifacts
    ✓ Implementing security fixes...
    
    ✓ Fixed UserController (parameterized query)
    ✓ Fixed SearchController (parameterized query)
    ✓ Fixed ReportService (parameterized query)
    
    All vulnerabilities patched!
    
    Before:
    ```typescript
    const query = `SELECT * FROM users WHERE id = ${req.params.id}`;
    ```
    
    After:
    ```typescript
    const query = 'SELECT * FROM users WHERE id = ?';
    db.query(query, [req.params.id]);
    ```
    
    Security scan: ✓ No vulnerabilities found
```

##### 第 4 步：验证和归档

```
You: /opsx:verify
     /opsx:archive

AI: ✓ Verification passed
    ✓ Archived fix
    
    Security issue resolved!
    Time to fix: 8 minutes
```

**关键要点**：
- 快速响应（/opsx:ff）
- AI 辅助发现所有漏洞
- 自动生成修复方案
- 立即验证

---

### 5.7 场景 7：技术债务清理（批量重构）

**问题**：积累了大量技术债务

**目标**：系统性清理，提升代码质量

#### 技术债清单

| 债务类型 | 严重程度 | 文件数 |
|---------|---------|--------|
| 缺少类型注解 | 中 | 50+ |
| 过时的依赖 | 高 | package.json |
| 重复代码 | 中 | 20+ |
| 缺少错误处理 | 高 | 30+ |

#### 清理流程

##### 第 1 步：创建多个变更

```
You: Create 4 changes for tech debt cleanup:
     1. Add type annotations
     2. Update dependencies
     3. Remove code duplication
     4. Add error handling

AI: Creating 4 changes...
    
    ✓ refactor-add-types
    ✓ update-dependencies
    ✓ deduplicate-code
    ✓ add-error-handling
    
    All changes created. Work on them in parallel or sequentially?

You: Let's do them sequentially, starting with dependencies.
```

##### 第 2 步：更新依赖

```
You: /opsx:new update-dependencies
     /opsx:ff
     /opsx:apply

AI: ✓ Analyzed package.json
    ✓ Found 8 outdated dependencies
    ✓ Updated all to latest stable
    ✓ Ran tests - all passing
    
    Updated:
    - react: 17.0.2 → 18.2.0
    - express: 4.17.1 → 4.18.2
    - lodash: 4.17.19 → 4.17.21 (security fix)
    ...

You: /opsx:archive
```

##### 第 3 步：添加类型注解

```
You: /opsx:new refactor-add-types
     /opsx:ff

AI: ✓ Generated artifacts
    
    tasks.md includes:
    - 50 files to annotate
    - Grouped by module
    
    This will take a while. Continue?

You: /opsx:apply

AI: Annotating types...
    
    Progress: [████████░░] 80% (40/50 files)
    
    [20 minutes later...]
    
    ✓ All 50 files annotated
    ✓ TypeScript errors: 0
    
    Type coverage: 45% → 92%

You: /opsx:archive
```

##### 第 4 步：批量归档

```
You: Complete the remaining 2 changes with same approach.

AI: [Completes deduplicate-code and add-error-handling]

You: /opsx:bulk-archive

AI: Archiving 4 changes...
    
    ✓ update-dependencies
    ✓ refactor-add-types
    ✓ deduplicate-code
    ✓ add-error-handling
    
    All tech debt items archived!
    
    Code quality improvements:
    - Type coverage: 45% → 92%
    - Code duplication: -35%
    - Error handling: 100% coverage
    - Dependencies: All up-to-date
```

**总耗时**：2-3 小时（批量自动化）

---

### 5.8 场景 8：集成第三方服务

**需求**：集成 Stripe 支付网关

**复杂度**：中等（需要配置和测试）

#### 集成流程

##### 第 1 步：调研和规划

```
You: /opsx:explore
     We need to integrate Stripe for payments.
     What's the best approach?

AI: Analyzing Stripe integration...
    
    **Integration Options**:
    
    1. **Stripe Checkout** (Hosted)
       - Pros: Easiest, Stripe handles UI
       - Cons: Less customization
       - Recommended for: Quick integration
    
    2. **Stripe Elements** (Embedded)
       - Pros: More control, custom UI
       - Cons: More code, more responsibility
       - Recommended for: Custom experience
    
    3. **Payment Intents API** (Headless)
       - Pros: Full control
       - Cons: Most complex
       - Recommended for: Complex flows
    
    **Recommendation for your project**: Stripe Elements
    - Balances customization and simplicity
    - Fits your existing UI design
    - Easier than full Payment Intents
    
    Ready to create integration change?

You: Yes, let's use Stripe Elements
```

##### 第 2 步：生成集成方案

```
You: /opsx:new integrate-stripe-payment
     /opsx:ff

AI: ✓ All artifacts generated
    
    proposal.md:
    - Why: Enable online payments
    - What: Integrate Stripe Elements
    - How: React components + backend API
    
    specs/payment/spec.md:
    - Payment flow requirements
    - Security requirements (PCI compliance)
    - Error handling requirements
    - Webhook requirements
    
    design.md:
    - Architecture: Client ↔ Backend ↔ Stripe
    - Components: CheckoutForm, PaymentStatus
    - API endpoints: /api/payment/intent, /api/payment/webhook
    - Environment variables: STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY
    
    tasks.md (22 tasks):
    1. Setup and configuration (4 tasks)
    2. Backend implementation (8 tasks)
    3. Frontend components (7 tasks)
    4. Testing and webhooks (3 tasks)
```

##### 第 3 步：实施

```
You: /opsx:apply

AI: Implementing Stripe integration...
    
    ══════════════════════════════════════
    Phase 1: Setup (4 tasks)
    ══════════════════════════════════════
    
    ✓ 1.1 Installed stripe package
    ✓ 1.2 Created .env.example with Stripe keys
    ✓ 1.3 Created Stripe client wrapper
    ✓ 1.4 Added environment validation
    
    ══════════════════════════════════════
    Phase 2: Backend (8 tasks)
    ══════════════════════════════════════
    
    ✓ 2.1 Created PaymentController
    ✓ 2.2 Implemented POST /api/payment/intent
    ✓ 2.3 Implemented POST /api/payment/webhook
    ✓ 2.4 Added webhook signature verification
    ✓ 2.5 Created Payment model
    ✓ 2.6 Added payment status tracking
    ✓ 2.7 Implemented refund API
    ✓ 2.8 Added logging and monitoring
    
    ══════════════════════════════════════
    Phase 3: Frontend (7 tasks)
    ══════════════════════════════════════
    
    ✓ 3.1 Installed @stripe/react-stripe-js
    ✓ 3.2 Created StripeProvider wrapper
    ✓ 3.3 Created CheckoutForm component
    ✓ 3.4 Created PaymentStatus component
    ✓ 3.5 Added card input validation
    ✓ 3.6 Implemented payment submission
    ✓ 3.7 Added loading and error states
    
    ══════════════════════════════════════
    Phase 4: Testing (3 tasks)
    ══════════════════════════════════════
    
    ✓ 4.1 Tested with Stripe test cards
    ✓ 4.2 Verified webhook handling
    ✓ 4.3 Added integration tests
    
    ══════════════════════════════════════
    Integration Complete!
    ══════════════════════════════════════
    
    Created files:
    + src/services/StripeService.ts
    + src/controllers/PaymentController.ts
    + src/components/CheckoutForm.tsx
    + src/components/PaymentStatus.tsx
    + src/models/Payment.ts
    + .env.example
    
    Next steps:
    1. Add your Stripe keys to .env
    2. Test with real Stripe account
    3. Configure webhook endpoint in Stripe dashboard
    
    Ready to archive?

You: Not yet, let me test first.

[After testing...]

You: Tests passed! /opsx:archive

AI: ✓ Archived integrate-stripe-payment
```

---

### 5.9 场景 9：文档和规范管理

**需求**：团队新成员入职，需要了解系统规范

#### 使用 OpenSpec 作为文档系统

##### 第 1 步：查看所有规范

```bash
$ openspec list specs

Available specs:
  
  auth/
    ✓ spec.md (Authentication and Authorization)
      - User login/logout
      - JWT token management
      - Role-based access control
  
  payment/
    ✓ spec.md (Payment Processing)
      - Stripe integration
      - Payment status tracking
      - Refund handling
  
  ui/
    ✓ spec.md (User Interface)
      - Component library
      - Responsive design
      - Accessibility
  
  api-v2/
    ✓ spec.md (API Version 2)
      - REST endpoints
      - Authentication
      - Pagination
  
  notifications/
    ✓ spec.md (Notification System)
      - Email notifications
      - In-app notifications
      - Notification preferences

Total: 5 specs, 24 requirements
```

##### 第 2 步：查看变更历史

```bash
$ openspec list changes --archived

Archived changes:

2026-03-04:
  - add-team-collaboration
  - fix-username-race-condition
  - migrate-to-typescript
  - optimize-homepage-performance

2026-03-03:
  - add-notification-system
  - integrate-stripe-payment

2026-03-02:
  - fix-sql-injection-vulnerability
  - update-dependencies

2026-03-01:
  - add-dark-mode
  - add-csv-export

Total: 10 archived changes
```

##### 第 3 步：深入了解某个功能

```bash
You: Show me details of the authentication system

AI: Reading openspec/specs/auth/spec.md...
    
    # Authentication System Specification
    
    ## Requirements
    
    ### Requirement: User Authentication
    The system SHALL support JWT-based authentication.
    
    #### Scenario: User login
    - GIVEN valid username and password
    - WHEN user submits login form
    - THEN system generates JWT token
    - AND returns token with 15-minute expiry
    
    ### Requirement: Token Refresh
    The system MUST implement refresh token mechanism.
    
    [Full spec content...]
    
    **Change History**:
    - 2026-03-01: Initial auth system
    - 2026-03-02: Added 2FA support
    - 2026-03-04: Migrated to JWT from sessions
    
    **Related Changes**:
    - View: openspec/changes/archive/2026-03-04-migrate-to-jwt/
```

##### 第 4 步：查看实施细节

```bash
You: Show me how JWT migration was implemented

AI: Reading archived change...
    
    Change: 2026-03-04-migrate-to-jwt
    
    **Proposal**: openspec/changes/archive/2026-03-04-migrate-to-jwt/proposal.md
    - Migrated from session-based to JWT
    - Backward compatible for 30 days
    
    **Tasks**: 32 tasks completed
    - JWT utilities and middleware
    - All 12 auth endpoints migrated
    - Token refresh API
    - Revocation blacklist
    
    **Code Changes**:
    - src/middleware/jwtAuth.ts (new)
    - src/utils/tokenManager.ts (new)
    - src/routes/auth.ts (modified)
    - [12 more files...]
    
    Full details at:
    openspec/changes/archive/2026-03-04-migrate-to-jwt/
```

**关键要点**：
- OpenSpec 自动构建文档系统
- 每个变更都有完整历史
- 新成员可快速了解系统演进

---

### 5.10 场景 10：跨团队协作

**背景**：前端和后端团队并行开发 API

**挑战**：API 规范需要共识

#### 协作流程

##### 第 1 步：后端团队创建 API 规范

```
You (Backend): /opsx:new design-user-api
                /opsx:continue

AI: Creating proposal...
    
    ✓ proposal.md
    
    API design for user management:
    - RESTful endpoints
    - JSON responses
    - Standard error codes

You: /opsx:continue

AI: ✓ specs/api/users-api/spec.md
    
    ## ADDED Requirements
    
    ### Requirement: User List API
    The system SHALL provide GET /api/v2/users endpoint.
    
    Response format:
    ```json
    {
      "data": [...],
      "pagination": {
        "cursor": "...",
        "hasMore": true
      }
    }
    ```
```

##### 第 2 步：前端团队审查规范

```
You (Frontend): I reviewed the API spec. Need changes:
                1. Add 'total' count to pagination
                2. Include user role in response
                3. Support filtering by status

AI (Backend): Thanks for feedback! Updating specs...
               
               ✓ Added total count
               ✓ Included role field
               ✓ Added filter parameters
               
               Updated spec committed to change.

You (Frontend): Approved! Continue with implementation.
```

##### 第 3 步：并行开发

**后端**：

```
You (Backend): /opsx:continue  # Generate tasks
                /opsx:apply     # Implement API

AI: ✓ API implemented
    ✓ All endpoints working
    ✓ Tests passing
```

**前端（同时进行）**：

```
You (Frontend): /opsx:new implement-user-management-ui
                 /opsx:ff
                 /opsx:apply

AI: ✓ UI implemented
    ✓ API integration complete
    ✓ Components created:
      - UserList
      - UserTable
      - UserFilters
```

##### 第 4 步：联调和归档

```
You (Backend): /opsx:verify
AI: ✓ API matches spec

You (Frontend): /opsx:verify
AI: ✓ UI consumes API correctly

You (Backend): /opsx:archive design-user-api
You (Frontend): /opsx:archive implement-user-management-ui

AI: ✓ Both changes archived
    ✓ Specs merged
    
    Collaboration complete!
```

**关键要点**：
- 规范作为团队契约
- 前端审查后端 API 设计
- 双方基于同一规范开发
- 减少集成问题

---

### 5.11 场景 11：维护遗留项目（棕地开发）

**背景**：接手一个 5 年的老项目，需要添加功能

**挑战**：
- 没有文档
- 代码质量参差不齐
- 不敢大改

#### 棕地开发流程

##### 第 1 步：理解现有系统

```
You: /opsx:explore
     This is a legacy project. Help me understand the authentication system.

AI: Analyzing legacy authentication...
    
    **Findings**:
    
    1. Authentication method: Sessions with cookies
    2. Session storage: In-memory (process.memoryStore) ⚠️
       - **Issue**: Not production-ready, doesn't scale
    3. Password storage: bcrypt (Good ✓)
    4. No rate limiting ⚠️
    5. No 2FA support
    
    **Architecture**:
    [Shows diagram of current system]
    
    **Modernization opportunities**:
    - Move sessions to Redis
    - Add rate limiting
    - Add 2FA option
    
    Which would you like to tackle first?

You: Let's add 2FA first, it's highest priority
```

##### 第 2 步：增量添加功能（不破坏现有）

```
You: /opsx:new add-2fa-to-legacy-auth
     /opsx:continue

AI: Creating proposal for legacy integration...
    
    ✓ proposal.md
    
    ## Approach: Non-Breaking Addition
    - Keep existing session auth unchanged
    - Add 2FA as optional layer
    - New tables: user_2fa_settings
    - Backward compatible
    
    Users without 2FA: Regular login (unchanged)
    Users with 2FA: Login → OTP prompt → Success

You: Perfect! This won't break anything. Continue.
     /opsx:ff
     /opsx:apply

AI: ✓ Implemented 2FA
    
    Changes:
    + src/auth/twoFactor.ts (new module)
    + src/middleware/verify2FA.ts
    ~ src/routes/auth.ts (minimal changes)
    
    ✓ Existing auth flow: UNCHANGED
    ✓ New 2FA flow: Working
    ✓ All existing tests: PASSING

You: /opsx:archive
```

##### 第 3 步：记录遗留系统规范

```
You: Document the current auth system in specs,
     so we have a baseline.

AI: Creating baseline spec...
    
    ✓ openspec/specs/auth-legacy/spec.md
    
    Documented:
    - Existing session-based auth
    - Current behavior (as-is)
    - New 2FA addition
    
    This spec serves as:
    - Documentation for new team members
    - Baseline for future modernization
    - Reference for what works
```

**关键要点**：
- 先理解再改（/opsx:explore）
- 增量添加，不破坏现有功能
- 用 Delta Specs 只描述新增部分
- 记录遗留系统为规范基线

---

### 5.12 场景 12：A/B 测试功能

**需求**：实现 A/B 测试框架，用于功能实验

#### 实施流程

##### 第 1 步：设计可配置的 A/B 系统

```
You: /opsx:new add-ab-testing-framework
     /opsx:continue

AI: Creating proposal...
    
    ✓ proposal.md
    
    ## A/B Testing Framework
    
    **Why**: Need to validate features before full rollout
    
    **What**: 
    - Feature flag system
    - User segmentation
    - Metrics tracking
    
    **How**:
    - Config-driven (YAML)
    - Percentage-based rollout
    - Integration with analytics

You: /opsx:continue

AI: ✓ specs/ab-testing/spec.md
    
    Key requirements:
    - Feature toggle by user segment
    - Percentage-based rollout (0-100%)
    - Real-time config updates
    - Metrics: conversion, engagement

You: /opsx:continue

AI: ✓ design.md
    
    ## Architecture
    ```
    Config (YAML) → FeatureFlag Service → App
                         ↓
                    Analytics
    ```
    
    ## Example Config
    ```yaml
    features:
      new-checkout-flow:
        enabled: true
        rollout: 50%  # 50% of users
        segments:
          - premium-users
          - beta-testers
    ```

You: /opsx:continue
     /opsx:apply

AI: ✓ tasks.md (18 tasks)
    ✓ Implementation complete!
    
    Created:
    - Feature flag configuration system
    - User segmentation logic
    - React hook: useFeatureFlag()
    - Analytics integration
```

##### 第 2 步：使用 A/B 框架测试新功能

```
You: /opsx:new test-new-pricing-page
     /opsx:ff

AI: ✓ Generated proposal for pricing page
    
    Using A/B framework:
    - Control: Current pricing page
    - Variant: New pricing page
    - Rollout: 20% initially

You: /opsx:apply

AI: ✓ Created new pricing page
    ✓ Wrapped with feature flag:
    
    ```typescript
    const PricingPage = () => {
      const showNewPricing = useFeatureFlag('new-pricing-page');
      
      return showNewPricing 
        ? <NewPricingPage /> 
        : <CurrentPricingPage />;
    };
    ```
    
    ✓ Added to config:
    ```yaml
    features:
      new-pricing-page:
        enabled: true
        rollout: 20%
    ```
    
    20% of users will see the new page!

You: /opsx:archive
```

**关键要点**：
- A/B 框架本身是一个变更
- 具体实验也是变更
- 可配置、可追踪

---

## 6. 最佳实践与技巧

### 6.1 命名规范

#### 变更命名

**格式**：`<动词>-<对象>-[<范围>]`

**推荐的动词**：

| 动词 | 用途 | 示例 |
|------|------|------|
| `add` | 新功能 | `add-payment-gateway` |
| `fix` | Bug 修复 | `fix-login-timeout` |
| `refactor` | 重构 | `refactor-database-layer` |
| `optimize` | 性能优化 | `optimize-image-loading` |
| `improve` | 改进增强 | `improve-error-messages` |
| `remove` | 移除功能 | `remove-legacy-api` |
| `migrate` | 迁移升级 | `migrate-to-typescript` |
| `update` | 更新依赖 | `update-react-version` |

**反面示例**：

| ❌ 不好的命名 | ✓ 好的命名 | 原因 |
|-------------|-----------|------|
| `feature-1` | `add-team-workspace` | 无意义的名称 |
| `bug` | `fix-user-avatar-404` | 不具体 |
| `improvements` | `improve-search-ux` | 太宽泛 |
| `AddPayment` | `add-payment-method` | 应该用 kebab-case |

#### Spec 文件命名

**格式**：`openspec/specs/<domain>/<subdomain>/spec.md`

**示例**：

```
openspec/specs/
├── auth/
│   ├── spec.md              # 认证主规范
│   └── social-login/
│       └── spec.md          # 社交登录子规范
├── payment/
│   ├── spec.md              # 支付主规范
│   ├── stripe/
│   │   └── spec.md          # Stripe 集成
│   └── refunds/
│       └── spec.md          # 退款流程
└── ui/
    ├── spec.md              # UI 主规范
    └── components/
        └── spec.md          # 组件库规范
```

**原则**：
- 按业务领域组织
- 子目录表示细分模块
- 统一使用 `spec.md` 文件名

---

### 6.2 制品编写技巧

#### Proposal 编写

**好的 proposal 包含**：

1. **Why（为什么）** - 3-5 句话
   - 用户痛点或业务需求
   - 数据支持（如有）

2. **What（做什么）** - 3-5 个要点
   - 功能范围（清晰的边界）
   - 不做什么（明确排除）

3. **How（怎么做）** - 高层方法
   - 技术方向
   - 主要步骤

**示例对比**：

❌ **不好的 proposal**：

```markdown
# Proposal: Improve System

## Why
System is slow.

## What
Make it faster.

## How
Optimize code.
```

✓ **好的 proposal**：

```markdown
# Proposal: Optimize Database Query Performance

## Why
- User dashboard loads in 3-5 seconds (target: <1s)
- Database query time averages 2.8s (80% of load time)
- Users complain about slow experience (15 support tickets this month)

## What
Optimize the 5 slowest queries on the dashboard:
- User activity timeline query
- Project statistics aggregation
- Team member list with permissions
- Recent notifications
- Unread message count

**Scope**: Only dashboard queries
**Out of scope**: Admin panel, reports (separate optimization)

## How
1. Add database indexes on frequently queried columns
2. Implement Redis caching for aggregated data (5-minute TTL)
3. Optimize N+1 queries with eager loading
4. Add query performance monitoring

**Expected improvement**: 3-5s → <1s (70-80% reduction)
```

#### Specs 编写（Delta 格式）

**好的 Delta Specs**：

1. **使用正确的操作类型**
   ```markdown
   ## ADDED Requirements      # 新需求
   ## MODIFIED Requirements   # 改变现有需求
   ## REMOVED Requirements    # 删除需求
   ## RENAMED Requirements    # 只改名字
   ```

2. **清晰的需求结构**
   ```markdown
   ### Requirement: <名称>
   <描述句子，使用 MUST/SHALL/SHOULD>
   
   #### Scenario: <场景名称>
   - GIVEN <前置条件>
   - WHEN <触发条件>
   - THEN <预期结果>
   - AND <额外结果>
   ```

3. **可测试的描述**
   - ✓ "系统应该在 200ms 内返回响应"
   - ❌ "系统应该很快"

**示例**：

```markdown
# Delta for Search Feature

## ADDED Requirements

### Requirement: Full-Text Search
The system MUST provide full-text search across all user content.

#### Scenario: User searches for keyword
- GIVEN user has 50 documents
- WHEN user searches for "project alpha"
- THEN system returns all documents containing the phrase
- AND results are ranked by relevance
- AND response time is under 200ms

### Requirement: Search Filters
The system SHALL support filtering search results by:
- Document type (pdf, docx, txt)
- Date range (created, modified)
- Author

#### Scenario: Filtered search
- GIVEN user searches with filters applied
- WHEN user selects "PDF only" and "Last 30 days"
- THEN system returns only PDFs created in last 30 days
```

---

### 6.3 任务管理技巧

#### Tasks.md 结构

**推荐格式**：

```markdown
# Tasks for <change-name>

## 1. Setup and Configuration
- [ ] 1.1 Install dependencies
- [ ] 1.2 Create configuration files
- [ ] 1.3 Set up environment variables

## 2. Database Layer
- [ ] 2.1 Create database migrations
- [ ] 2.2 Update models
- [ ] 2.3 Add indexes

## 3. Business Logic
- [ ] 3.1 Implement service methods
- [ ] 3.2 Add validation
- [ ] 3.3 Handle edge cases

## 4. API Endpoints
- [ ] 4.1 Create routes
- [ ] 4.2 Add controllers
- [ ] 4.3 Implement middleware

## 5. Frontend Components
- [ ] 5.1 Create UI components
- [ ] 5.2 Add state management
- [ ] 5.3 Integrate with API

## 6. Testing
- [ ] 6.1 Unit tests
- [ ] 6.2 Integration tests
- [ ] 6.3 Manual testing checklist
```

**原则**：
- 按逻辑模块分组
- 从底层到上层（database → service → API → UI）
- 每个任务足够小（30分钟内完成）
- 任务可独立验证

#### 任务粒度指南

| 粒度 | 描述 | 示例 | 合适? |
|------|------|------|-------|
| 太大 | 1-2 天 | "实现整个支付系统" | ❌ 太大，难以跟踪 |
| 合适 | 15-30 分钟 | "创建 PaymentController 类" | ✓ 恰当 |
| 太小 | 2-5 分钟 | "添加一个 import 语句" | ❌ 太碎，管理成本高 |

---

### 6.4 规范管理技巧

#### 规范组织

**原则 1：按业务领域，而非技术层**

❌ **不好的组织**（按技术层）：

```
openspec/specs/
├── frontend/
│   └── spec.md
├── backend/
│   └── spec.md
└── database/
    └── spec.md
```

✓ **好的组织**（按业务领域）：

```
openspec/specs/
├── auth/              # 认证领域
│   └── spec.md
├── payment/           # 支付领域
│   └── spec.md
├── teams/             # 团队协作领域
│   └── spec.md
└── notifications/     # 通知领域
    └── spec.md
```

**原因**：
- 业务领域稳定，技术栈可能变化
- 跨职能团队更容易协作
- 需求和代码对应更清晰

#### 规范拆分

**何时拆分规范**：

| 信号 | 行动 |
|------|------|
| 单个 spec.md > 500 行 | 考虑拆分子领域 |
| 多个团队修改同一文件 | 拆分独立模块 |
| 需求逻辑上独立 | 创建子规范 |

**示例**：

```markdown
# 拆分前
openspec/specs/ecommerce/spec.md (800 lines)
- 商品管理
- 购物车
- 订单处理
- 支付
- 物流

# 拆分后
openspec/specs/ecommerce/
├── spec.md                # 总览和共享需求
├── products/
│   └── spec.md            # 商品管理
├── cart/
│   └── spec.md            # 购物车
├── orders/
│   └── spec.md            # 订单
├── payment/
│   └── spec.md            # 支付
└── shipping/
    └── spec.md            # 物流
```

---

### 6.5 团队协作技巧

#### 并行开发

**场景**：3 个开发者同时开发不同功能

**策略**：独立变更，独立规范

```
Developer A: /opsx:new add-search-feature
             Working in openspec/changes/add-search-feature/

Developer B: /opsx:new add-export-feature
             Working in openspec/changes/add-export-feature/

Developer C: /opsx:new fix-login-bug
             Working in openspec/changes/fix-login-bug/
```

**优势**：
- ✓ 无冲突：各自在独立目录工作
- ✓ 独立审查：每个变更单独 review
- ✓ 独立归档：完成先后不影响

#### 规范审查流程

**推荐 Pull Request 流程**：

```mermaid
graph LR
    A["Developer<br/>创建变更"] --> B["生成 specs"]
    B --> C["Create PR"]
    C --> D["Team reviews<br/>specs/"]
    D --> E{Approved?}
    E -->|No| F["Update specs"]
    F --> D
    E -->|Yes| G["/opsx:apply"]
    G --> H["Code review"]
    H --> I["/opsx:archive"]
    I --> J["Merge PR"]
```

**GitHub PR 描述模板**：

```markdown
## OpenSpec Change: add-notification-system

### Artifacts
- [x] proposal.md
- [x] specs/notifications/spec.md
- [x] design.md
- [x] tasks.md (15 tasks)

### Implementation Status
- [x] All 15 tasks completed
- [x] Tests passing
- [x] Ready for archive

### Review Checklist
- [ ] Proposal makes sense
- [ ] Specs are clear and testable
- [ ] Design is sound
- [ ] Code implements specs correctly

### OpenSpec Commands
```bash
# View change
cd openspec/changes/add-notification-system/

# Verify implementation
openspec verify

# Archive (after approval)
openspec archive add-notification-system
```
```

---

### 6.6 效率提升技巧

#### 技巧 1：使用 Shell 别名

```bash
# 添加到 ~/.zshrc 或 ~/.bashrc
alias opn='openspec new'
alias opc='openspec continue'
alias opf='openspec ff'
alias opa='openspec apply'
alias opar='openspec archive'
alias ops='openspec status'
alias opv='openspec verify'
```

**使用**：

```bash
opn add-feature       # 替代 openspec new
opf                   # 替代 openspec ff
opa                   # 替代 openspec apply
```

#### 技巧 2：Git 集成

**在每个关键步骤提交**：

```bash
# 创建变更后
git add openspec/changes/add-feature/
git commit -m "OpenSpec: Start add-feature change"

# 生成制品后
git add openspec/changes/add-feature/
git commit -m "OpenSpec: Generated artifacts for add-feature"

# 实施后
git add .
git commit -m "OpenSpec: Implemented add-feature (15 tasks)"

# 归档后
git add openspec/
git commit -m "OpenSpec: Archived add-feature"
```

**好处**：
- 清晰的历史记录
- 可以回退到任何阶段
- 团队可追踪进度

#### 技巧 3：使用 VS Code 任务

创建 `.vscode/tasks.json`：

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "OpenSpec: Status",
      "type": "shell",
      "command": "openspec status",
      "group": "none"
    },
    {
      "label": "OpenSpec: Fast Forward",
      "type": "shell",
      "command": "openspec ff",
      "group": "build"
    },
    {
      "label": "OpenSpec: Apply",
      "type": "shell",
      "command": "openspec apply",
      "group": "build"
    },
    {
      "label": "OpenSpec: Verify",
      "type": "shell",
      "command": "openspec verify",
      "group": "test"
    }
  ]
}
```

使用：`Cmd/Ctrl + Shift + P` → "Tasks: Run Task" → 选择 OpenSpec 任务

#### 技巧 4：批处理命令

**连续执行多个命令**：

```bash
# 创建并快速生成（一气呵成）
openspec new add-feature && openspec ff

# 实施并验证
openspec apply && openspec verify

# 验证并归档
openspec verify && openspec archive
```

#### 技巧 5：使用 Watch 模式（未来功能）

```bash
# 监听制品变化，自动重新生成下游制品
openspec watch --change add-feature

# 编辑 proposal.md 后，自动更新 specs 和 design
```

---

### 6.7 质量保证技巧

#### 自动化检查

**Pre-commit Hook**：

```bash
# .git/hooks/pre-commit
#!/bin/bash

# 检查是否有未归档的变更
ACTIVE_CHANGES=$(ls openspec/changes/ 2>/dev/null | grep -v archive | wc -l)

if [ $ACTIVE_CHANGES -gt 0 ]; then
  echo "⚠️  Warning: $ACTIVE_CHANGES active OpenSpec changes"
  echo ""
  openspec status --all
  echo ""
  echo "Consider archiving completed changes before committing."
  echo ""
  read -p "Continue anyway? (y/n) " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    exit 1
  fi
fi
```

#### CI/CD 集成

**GitHub Actions 示例**：

```yaml
name: OpenSpec Validation

on: [pull_request]

jobs:
  verify-specs:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
      
      - name: Install OpenSpec
        run: npm install -g @fission-ai/openspec
      
      - name: Verify all changes
        run: |
          for change in openspec/changes/*/; do
            if [ -d "$change" ] && [ "$change" != "openspec/changes/archive/" ]; then
              echo "Verifying $(basename $change)..."
              openspec verify --change $(basename $change)
            fi
          done
      
      - name: Check specs format
        run: openspec lint --specs
```

---

## 7. 进阶主题

### 7.1 自定义工作流模式

OpenSpec 允许自定义工作流，定义特殊的制品顺序和依赖。

#### 创建自定义工作流

**场景**：API-First 开发，先定义 API 规范再实施

##### 第 1 步：创建工作流模式文件

创建 `openspec/schemas/workflows/api-first.yaml`：

```yaml
name: api-first
description: API-first development workflow

artifacts:
  - id: api-spec
    type: spec
    path: specs/api/
    description: API specification (OpenAPI format)
    dependencies: []
    required: true
    
  - id: proposal
    type: proposal
    path: proposal.md
    description: Why and what
    dependencies: [api-spec]
    required: true
  
  - id: implementation
    type: tasks
    path: tasks.md
    description: Implementation tasks
    dependencies: [api-spec, proposal]
    required: true

order:
  - api-spec      # First: Define API
  - proposal      # Then: Explain why
  - implementation # Finally: Implement
```

##### 第 2 步：使用自定义工作流

```bash
You: /opsx:new design-user-api --schema api-first

AI: ✓ Created with api-first workflow
    
    Artifact order:
    1. api-spec (Define API contract first)
    2. proposal (Document rationale)
    3. implementation (Build it)
    
    This workflow is ideal for:
    - API-first projects
    - Contract-driven development
    - Frontend-backend separation

You: /opsx:continue

AI: Creating api-spec (OpenAPI format)...
    
    ✓ specs/api/users-api.yaml
    
    Generated OpenAPI 3.0 spec:
    - GET /api/v2/users
    - POST /api/v2/users
    - GET /api/v2/users/{id}
    - PUT /api/v2/users/{id}
    - DELETE /api/v2/users/{id}
    
    Next: proposal
```

#### 自定义制品类型

**场景**：添加测试计划制品

创建 `openspec/schemas/artifacts/test-plan.yaml`：

```yaml
id: test-plan
type: test-plan
path: test-plan.md
description: Comprehensive test plan

template: |
  # Test Plan for {{ change.name }}
  
  ## Test Strategy
  
  ## Unit Tests
  - [ ] ...
  
  ## Integration Tests
  - [ ] ...
  
  ## E2E Tests
  - [ ] ...
  
  ## Performance Tests
  - [ ] ...

validation:
  required_sections:
    - "Test Strategy"
    - "Unit Tests"
```

---

### 7.2 高级 Delta 操作

#### RENAMED 操作

**使用场景**：需求名称改变，但内容不变

```markdown
# Delta for Auth

## RENAMED Requirements

### From: User Login
### To: User Authentication

**Reason**: More accurate terminology
**Content**: Unchanged
```

**归档时的行为**：
- 查找主规范中的 "User Login"
- 重命名为 "User Authentication"
- 内容保持原样

#### 复杂的 MODIFIED 操作

**场景**：修改多个字段

```markdown
## MODIFIED Requirements

### Requirement: API Rate Limiting

**Changes**:
1. Rate limit: 1000 → 5000 requests per hour
2. Burst limit: Added (100 requests per minute)
3. Response header: Added X-RateLimit-Remaining

**Updated specification**:

The system SHALL enforce API rate limits:
- 5000 requests per hour per API key
- Burst: 100 requests per minute
- Response headers:
  - X-RateLimit-Limit: Total limit
  - X-RateLimit-Remaining: Remaining requests
  - X-RateLimit-Reset: Reset timestamp

#### Scenario: Rate limit exceeded
- GIVEN user has used 5000 requests this hour
- WHEN user makes another request
- THEN system returns 429 Too Many Requests
- AND includes X-RateLimit-Reset header
```

#### 条件性 REMOVED

**场景**：移除需求，但提供迁移路径

```markdown
## REMOVED Requirements

### Requirement: SMS Notifications

**Reason**: Cost prohibitive (avg $0.05 per SMS, 100k+ monthly)

**Migration Path**:
- Replaced by: Email notifications (free)
- Alternative: In-app push notifications
- Users affected: ~5,000 opted-in users
- Notification: Email sent to affected users

**Timeline**:
- 2026-03-01: Announcement
- 2026-03-15: SMS disabled
- 2026-03-30: Code removal

**Deprecation Notice** (to be displayed in UI):
"SMS notifications will be discontinued on March 15. 
Please enable email notifications in Settings."
```

---

### 7.3 多项目和 Monorepo 支持

#### Monorepo 结构

```
monorepo/
├── apps/
│   ├── web/
│   │   └── openspec/
│   │       ├── specs/
│   │       └── changes/
│   ├── mobile/
│   │   └── openspec/
│   │       ├── specs/
│   │       └── changes/
│   └── api/
│       └── openspec/
│           ├── specs/
│           └── changes/
└── packages/
    └── shared/
        └── openspec/
            ├── specs/
            └── changes/
```

#### 跨应用规范共享

**场景**：API 规范需要前后端共享

**方案 1：符号链接**

```bash
# 在 web 项目中链接 API 规范
cd apps/web/openspec/specs/
ln -s ../../../apps/api/openspec/specs/api ./api

# 现在 web 项目可以引用 API 规范
```

**方案 2：共享包**

```
packages/specs/
├── openspec/
│   └── specs/
│       ├── api/           # 共享 API 规范
│       └── data-models/   # 共享数据模型

# web 和 api 都引用这个包
```

---

### 7.4 AI 工具自定义

#### 自定义 Skill 指令

修改生成的 `.cursor/skills/openspec-apply-change/SKILL.md`：

```markdown
---
name: openspec-apply-change
description: Implement tasks from an OpenSpec change
---

**Custom Instructions for Our Team**:

1. Before implementing, always:
   - Run linter
   - Check for TypeScript errors
   - Review existing tests

2. Code style:
   - Use functional components (React)
   - Prefer async/await over promises
   - Add JSDoc comments for public APIs

3. Testing requirements:
   - Every new function needs a unit test
   - API endpoints need integration tests
   - UI components need snapshot tests

**Standard Steps**:

1. Read tasks.md
2. Implement each task
3. Run tests after each task
4. Update task checkbox
...
```

#### 集成 Code Review 工具

```yaml
# openspec/config.yaml
integrations:
  code_review:
    enabled: true
    tool: "sonarqube"
    run_before_archive: true
    
  testing:
    enabled: true
    run_before_archive: true
    required_coverage: 80
```

---

## 8. 故障排查

### 8.1 常见问题和解决方案

#### 问题 1：/opsx:apply 失败

**症状**：

```
Error: Cannot apply change 'add-feature'
Tasks.md not found or invalid
```

**原因**：tasks.md 未生成或格式错误

**解决**：

```bash
# 检查状态
openspec status --change add-feature

# 如果 tasks 未生成
/opsx:continue tasks

# 如果 tasks 格式错误，重新生成
rm openspec/changes/add-feature/tasks.md
/opsx:continue tasks
```

---

#### 问题 2：Archive 冲突

**症状**：

```
Error: Cannot merge delta spec
Conflict in openspec/specs/auth/spec.md
```

**原因**：主规范已被其他变更修改

**解决**：

```bash
# 方案 1：手动合并
# 1. 打开两个文件对比
code openspec/specs/auth/spec.md
code openspec/changes/add-feature/specs/auth/spec.md

# 2. 手动调整 delta
# 3. 重新归档
/opsx:archive

# 方案 2：使用 sync 命令（推荐）
openspec sync --change add-feature
# AI 会自动解决冲突
```

---

#### 问题 3：任务部分失败

**症状**：

```
✓ Task 1 completed
✓ Task 2 completed
✗ Task 3 failed: Module not found
```

**解决**：

```
You: Task 3 failed because the module path is wrong.
     It should be '@/components' not './components'

AI: Thanks! Let me fix and retry task 3...
    
    ✓ Task 3 completed (corrected import path)
    ✓ Continuing with remaining tasks...
```

---

#### 问题 4：Verify 失败

**症状**：

```
✗ Requirement not met: Session timeout should be 30 minutes
  Found: 60 minutes in src/config/auth.ts
```

**解决方案**：

```
You: /opsx:apply --fix-violations

AI: Fixing verification violations...
    ✓ Updated session timeout to 30 minutes
    ✓ All requirements now met
    
    Ready to archive.
```

---

#### 问题 5：命令找不到

**症状**：

```
/opsx:new add-feature
Command not found
```

**原因**：AI 工具的 OpenSpec 技能未安装或过期

**解决**：

```bash
# 重新初始化 OpenSpec
openspec init

# 选择你的 AI 工具
? Which AI tools do you use?
❯ ◉ Cursor  # 确保勾选

# 技能文件会重新生成到 .cursor/skills/
```

**验证**：

```bash
# 检查技能文件是否存在
ls .cursor/skills/openspec-*/SKILL.md

# 应该看到：
# .cursor/skills/openspec-new-change/SKILL.md
# .cursor/skills/openspec-apply-change/SKILL.md
# ...
```

---

### 8.2 调试技巧

#### 启用详细日志

```bash
# 设置环境变量
export OPENSPEC_LOG_LEVEL=debug

# 运行命令查看详细输出
openspec apply --verbose
```

#### 检查制品依赖

```bash
# 查看制品状态和依赖
openspec status --change add-feature --verbose

# 输出示例：
# Artifacts:
#   ✓ proposal.md (completed)
#     Dependencies: none
#   
#   ✓ specs/ (completed)
#     Dependencies: proposal ✓
#   
#   ⊘ tasks.md (pending)
#     Dependencies: specs ✓, design ✗
#     Blocked by: design.md not created
```

#### 验证配置

```bash
# 检查 OpenSpec 配置
openspec doctor

# 输出示例：
# ✓ OpenSpec version: 0.15.2
# ✓ Node.js version: 20.19.0
# ✓ Config file: openspec/config.yaml
# ✓ Specs directory: openspec/specs/
# ✓ Changes directory: openspec/changes/
# ✓ AI tools configured: Cursor
# ✓ Skills installed: 11/11
#
# All checks passed!
```

---

### 8.3 错误信息速查

| 错误信息 | 可能原因 | 解决方案 |
|---------|---------|---------|
| `Change not found` | 变更名称错误 | 运行 `openspec status --all` 查看所有变更 |
| `Artifact not ready` | 依赖的制品未完成 | 运行 `openspec status` 查看缺少的制品 |
| `Invalid delta format` | specs 格式不符合规范 | 查看 Delta 格式要求，修正 markdown |
| `Merge conflict` | 主规范已被修改 | 使用 `openspec sync` 或手动合并 |
| `Command timeout` | 任务太大，AI 处理超时 | 拆分 tasks.md 为更小的任务 |
| `Schema validation failed` | .openspec.yaml 格式错误 | 检查 YAML 语法，参考模板 |

---

## 9. 学习资源

### 9.1 官方文档

| 资源 | 链接 | 适合人群 |
|------|------|----------|
| **GitHub 仓库** | [Fission-AI/OpenSpec](https://github.com/Fission-AI/OpenSpec) | 所有人 |
| **快速开始** | [Getting Started](https://github.com/Fission-AI/OpenSpec/blob/main/docs/getting-started.md) | 初学者 |
| **工作流详解** | [Workflows](https://github.com/Fission-AI/OpenSpec/blob/main/docs/workflows.md) | 进阶使用 |
| **命令参考** | [Commands](https://github.com/Fission-AI/OpenSpec/blob/main/docs/commands.md) | 所有人 |
| **架构设计** | [Architecture](https://github.com/Fission-AI/OpenSpec/blob/main/docs/architecture.md) | 架构师 |

### 9.2 示例项目

**官方示例**：

```bash
# Clone 示例项目
git clone https://github.com/Fission-AI/openspec-examples

cd openspec-examples

# 包含的示例：
# - todo-app: 简单的 Todo 应用
# - ecommerce-api: 电商 API 后端
# - react-dashboard: React 管理后台
# - migration-example: 遗留项目迁移示例
```

### 9.3 社区和支持

| 渠道 | 用途 | 响应时间 |
|------|------|----------|
| **GitHub Issues** | Bug 报告、功能请求 | 24-48 小时 |
| **GitHub Discussions** | 问题讨论、最佳实践 | 12-24 小时 |
| **Discord** | 实时交流 | 实时 |
| **Email** | 商业支持 | 1-2 工作日 |

### 9.4 进阶阅读

**推荐文章**：

1. **《Spec-Driven Development: Why It Matters》**
   - 规范驱动开发的价值
   - 与 TDD、BDD 的关系
   
2. **《Delta Specifications: Incremental Change Management》**
   - Delta 格式的设计哲学
   - 棕地开发的挑战

3. **《AI-Native Development Workflows》**
   - AI 如何改变开发流程
   - OpenSpec 的 AI 集成架构

4. **《Artifact Graphs and Dependency Management》**
   - DAG 在开发流程中的应用
   - 制品依赖管理

### 9.5 学习路径

```mermaid
graph TD
    Start[开始] --> Quick[快速开始<br/>1小时]
    Quick --> Basic[基础使用<br/>2-3天]
    Basic --> Advanced[进阶技巧<br/>1-2周]
    Advanced --> Expert[专家级<br/>1-2月]
    
    Quick --> Q1["能创建变更<br/>能使用基本命令"]
    Basic --> Q2["熟练使用4种工作流<br/>理解 Delta 概念"]
    Advanced --> Q3["自定义工作流<br/>团队协作流程"]
    Expert --> Q4["架构级集成<br/>工具链定制"]
    
    style Start fill:#e3f2fd
    style Quick fill:#fff3e0
    style Basic fill:#e8f5e9
    style Advanced fill:#f3e5f5
    style Expert fill:#fce4ec
```

**阶段 1：快速开始**（1 小时）
- [ ] 完成安装和初始化
- [ ] 完成第一个 Hello World 变更
- [ ] 理解 4 个核心概念

**阶段 2：基础使用**（2-3 天）
- [ ] 尝试 4 种工作流
- [ ] 独立完成 3-5 个变更
- [ ] 理解 Delta Specs 格式
- [ ] 学会使用 8 个核心命令

**阶段 3：进阶技巧**（1-2 周）
- [ ] 在团队项目中使用 OpenSpec
- [ ] 处理复杂的规范合并
- [ ] 自定义工作流
- [ ] 集成到 CI/CD

**阶段 4：专家级**（1-2 月）
- [ ] 为团队建立 OpenSpec 最佳实践
- [ ] 扩展和定制 OpenSpec
- [ ] 贡献到 OpenSpec 社区
- [ ] 指导其他团队成员

### 9.6 实践建议

**第 1 周**：
- 在个人项目或小功能上尝试
- 专注于快速工作流（/opsx:ff）
- 不追求完美，重在熟悉流程

**第 2-3 周**：
- 在团队项目中试用
- 尝试不同工作流
- 建立团队规范编写标准

**第 1 月后**：
- 将 OpenSpec 集成到开发流程
- 优化工作流配置
- 分享经验给团队

---

## 总结

### 你已经学会了

✓ **安装和初始化** OpenSpec  
✓ **4 种核心工作流**：快速开发、探索式、迭代式、规范优先  
✓ **8 个核心命令**：new, continue, ff, apply, explore, archive, verify, status  
✓ **7 个真实场景**：从新功能到 Bug 修复到性能优化  
✓ **最佳实践**：命名规范、制品编写、团队协作  
✓ **进阶主题**：自定义工作流、Delta 高级用法、Monorepo 支持  
✓ **故障排查**：常见问题和调试技巧  

### 核心要点回顾

1. **规范是真理源**：`openspec/specs/` 是系统行为的唯一定义
2. **Delta 是增量**：只写变化，不写全量
3. **制品有依赖**：proposal → specs → design → tasks
4. **AI 是助手**：AI 执行重复工作，人类做决策
5. **归档是提交**：archive 就像 git commit，记录变更历史

### 下一步行动

**立即开始**：
```bash
cd your-project
openspec init
/opsx:new your-first-feature
/opsx:ff
/opsx:apply
/opsx:archive
```

**深入学习**：
- 阅读 [ABOUT_OPENSPEC.md](./ABOUT_OPENSPEC.md) 了解架构原理
- 查看 [OpenSpec GitHub](https://github.com/Fission-AI/OpenSpec) 获取最新更新
- 加入社区讨论最佳实践

### 反馈和贡献

如果你在使用过程中有任何问题、建议或想分享的经验：

- **报告 Bug**: [GitHub Issues](https://github.com/Fission-AI/OpenSpec/issues)
- **功能建议**: [GitHub Discussions](https://github.com/Fission-AI/OpenSpec/discussions)
- **贡献代码**: [Contributing Guide](https://github.com/Fission-AI/OpenSpec/blob/main/CONTRIBUTING.md)

---

**开始你的 OpenSpec 之旅吧！** 🚀

*文档版本：v1.0 | 更新日期：2026-03-04*
