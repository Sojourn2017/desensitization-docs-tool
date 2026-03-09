# OpenSpec 架构设计与实现原理

> 本文档基于 OpenSpec v1.2.0 源码分析

## 目录

- [1. OpenSpec 简介](#1-openspec-简介)
- [2. 核心理念](#2-核心理念)
- [3. 整体架构](#3-整体架构)
- [4. Artifact Graph 系统](#4-artifact-graph-系统)
- [5. Schema 系统](#5-schema-系统)
- [6. Delta Specs 机制](#6-delta-specs-机制)
- [7. 工作流实现](#7-工作流实现)
- [8. 关键实现细节](#8-关键实现细节)
- [9. 扩展性与定制](#9-扩展性与定制)
- [10. 技术栈](#10-技术栈)
- [11. 实现亮点与启示](#11-实现亮点与启示)
- [12. 规范驱动工具横向对比](#12-规范驱动工具横向对比)

---

## 1. OpenSpec 简介

### 1.1 项目背景

OpenSpec 是一个 **AI 原生的规范驱动开发框架**，由 Fission AI 团队开发并开源（MIT License）。它解决了 AI 编程助手在实际开发中的核心痛点：

- **需求不明确**：AI 根据模糊的聊天历史编码，结果不可预测
- **缺乏协作**：人类和 AI 之间没有明确的行为契约
- **难以迭代**：变更历史散落在聊天记录中，无法追溯和管理

OpenSpec 通过引入轻量级的规范层，让人类和 AI 在编写代码前先对"要构建什么"达成一致。

### 1.2 设计目标

OpenSpec 的设计目标可以概括为四个核心原则：

```
流畅而非僵化 (fluid not rigid)       → 无阶段门控，按需工作
迭代而非瀑布 (iterative not waterfall) → 边构建边学习，持续改进
简单而非复杂 (easy not complex)       → 轻量级设置，最小仪式感
面向棕地 (brownfield-first)          → 适配现有代码库，不仅限于新项目
```

**术语解释**：

| 术语 | 含义 | 特征 |
|------|------|------|
| **绿地项目** (Greenfield) | 从零开始的全新项目 | ✅ 无历史包袱<br>✅ 自由选择技术栈<br>✅ 理想架构设计 |
| **棕地项目** (Brownfield) | 在现有代码库上工作 | ⚠️ 已有架构约束<br>⚠️ 技术债务<br>⚠️ 历史决策影响 |

**为什么叫"棕地"？**
- 借用自房地产术语：棕地（Brownfield）指已开发过的土地，可能有污染或旧建筑，需要在现有基础上改造
- 对应软件开发：现有代码库就像"已开发的土地"，有历史包袱，需要在不破坏现状的前提下改进

**OpenSpec 对棕地友好的体现**：
1. **Delta Specs**：只需描述变化，无需重写整个规范
2. **渐进式采用**：可以只对部分功能使用 OpenSpec
3. **最小侵入**：不强制改变现有目录结构
4. **灵活迭代**：可以随时调整，适应现有约束

#### 1.2.1 绿地 vs 棕地可视化对比

```mermaid
graph TB
    subgraph 绿地项目Greenfield
        G1[空白画布] --> G2[自由选择架构]
        G2 --> G3[理想技术栈]
        G3 --> G4[完美设计]
        G4 --> G5[全新规范]
        
        style G1 fill:#90EE90
        style G2 fill:#90EE90
        style G3 fill:#90EE90
        style G4 fill:#90EE90
        style G5 fill:#90EE90
    end
    
    subgraph 棕地项目Brownfield
        B1[现有代码库] --> B2[已有架构约束]
        B2 --> B3[技术债务]
        B3 --> B4[历史决策]
        B4 --> B5[增量修改]
        
        style B1 fill:#D2691E
        style B2 fill:#D2691E
        style B3 fill:#D2691E
        style B4 fill:#D2691E
        style B5 fill:#D2691E
    end
```

**真实世界分布**：
- 🟢 **绿地项目**：约占 20%（新创业公司、全新产品线）
- 🟤 **棕地项目**：约占 80%（功能迭代、bug 修复、技术升级）

**工具适配性对比**：

| 项目类型 | OpenSpec | Spec Kit | 传统文档 |
|----------|----------|----------|----------|
| 🟢 **绿地** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| 🟤 **棕地** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐ |

**OpenSpec 的棕地优势**：
```
传统方法（补全量规范）:
  现有 5 万行代码
    ↓
  需要写 2 万行规范文档  ❌ 工作量巨大
    ↓
  规范与实现不一致      ❌ 难以维护
    ↓
  团队抵触              ❌ 推行困难

OpenSpec 方法（增量 Delta）:
  现有 5 万行代码
    ↓
  只为新功能写 200 行 Delta  ✅ 工作量小
    ↓
  Delta 自动合并到规范      ✅ 自动维护
    ↓
  团队逐步采用              ✅ 平滑过渡
```

### 1.3 与其他方案的简要对比

| 方案 | 特点 | OpenSpec 的优势 |
|------|------|----------------|
| **Spec Kit** (GitHub) | 全面但重量级，有严格阶段门控，大量 Markdown 文件，Python 设置复杂 | 更轻量，支持流畅迭代，无需 Python 环境 |
| **Kiro** (AWS) | 功能强大但绑定特定 IDE，仅支持 Claude 模型 | 工具无关，支持 20+ AI 工具和多种模型 |
| **无规范直接编码** | 快速但不可预测，需求模糊导致返工 | 在速度和可预测性间取得平衡 |

> 💡 **详细对比**：参见 [12. 规范驱动工具横向对比](#12-规范驱动工具横向对比) 章节

---

## 2. 核心理念

### 2.1 规范作为真理源 (Specs as Source of Truth)

OpenSpec 将项目分为两个核心区域：

```
openspec/
├── specs/          ← 真理源：描述系统当前行为
└── changes/        ← 待定变更：提议的修改（Delta 格式）
```

**关键概念**：

- **Specs（规范）**：描述系统当前的行为契约
- **Changes（变更）**：每个变更是一个独立文件夹，包含所有相关制品（artifacts）
- **Archive（归档）**：完成的变更被归档，其 delta specs 合并到主规范

### 2.2 制品驱动的工作流 (Artifact-Driven Workflow)

每个变更包含多个制品，它们形成依赖链：

```
proposal → specs → design → tasks → implement
   ↓         ↓        ↓                 ↓
  为什么    变什么    怎么做          分步执行
```

**制品类型**：

| 制品 | 文件 | 作用 |
|------|------|------|
| **Proposal** | `proposal.md` | 阐述变更的动机、范围和方法 |
| **Specs** | `specs/**/spec.md` | Delta 格式的需求变更 |
| **Design** | `design.md` | 技术方案和架构决策 |
| **Tasks** | `tasks.md` | 可勾选的实施清单 |

### 2.3 Delta 而非全量 (Delta over Full)

**传统做法**：编写完整的新规范，审查者需要手动对比差异

**OpenSpec 做法**：只描述变化部分

```markdown
## ADDED Requirements       ← 新增的需求
## MODIFIED Requirements    ← 修改的需求（完整替换）
## REMOVED Requirements     ← 删除的需求
## RENAMED Requirements     ← 重命名的需求
```

**优势**：

- **清晰**：一目了然看到变化
- **避免冲突**：多个变更可以并行，只要修改不同需求
- **审查高效**：只关注变化，无需 diff 全文
- **棕地友好**：修改现有行为是一等公民

#### 2.3.1 为什么 Delta 特别适合棕地？

**场景对比**：假设你有一个已运行 2 年的电商系统，现在需要修改支付超时时间

**传统全量规范方式**：
```markdown
❌ 问题：需要复制粘贴整个支付系统规范（可能有 50+ 个需求）
   - 文件很大，难以审查
   - 不知道具体改了什么
   - 容易引入错误
   - 与其他变更容易冲突
```

**OpenSpec Delta 方式**：
```markdown
✅ 优势：只写变化的部分

## MODIFIED Requirements

### Requirement: Payment Timeout
The system SHALL timeout payment operations after 60 seconds.
(Previously: 30 seconds)

#### Scenario: Timeout handling
- GIVEN a payment request
- WHEN 60 seconds elapse without response
- THEN the payment is marked as failed
```

**真实案例对比**：

| 维度 | 全量规范 | Delta 规范 (OpenSpec) |
|------|---------|----------------------|
| **新项目** | 100 行规范 | 100 行规范 |
| **修改 1 个需求** | 100 行规范（复制全部） | 20 行 Delta |
| **5 人同时修改** | 高冲突概率 | 低冲突（修改不同需求） |
| **审查时间** | 需要 diff 工具对比 | 直接看到变化 |
| **历史追溯** | 查看 git history | 查看 archive/ 目录 |

#### 2.3.2 棕地友好的其他体现

**1. 渐进式采用**
```bash
# 不需要一次性为整个项目写规范
# 可以从一个功能模块开始

openspec init
/opsx:new fix-login-bug      # 只为这个修复创建规范
/opsx:apply                  # 实施
/opsx:archive                # 归档

# 其他代码不受影响，继续正常开发
```

**2. 与现有工作流共存**
```
你的项目/
├── src/                     # 现有代码，不变
├── tests/                   # 现有测试，不变
├── docs/                    # 现有文档，不变
└── openspec/                # 新增：OpenSpec 规范
    └── changes/             # 与现有结构和谐共存
```

**3. 灵活的规范粒度**
```
你可以选择：
✅ 只对核心功能写规范
✅ 只对 AI 生成的代码写规范
✅ 只对复杂变更写规范
✅ 逐步扩大规范覆盖范围

不需要：
❌ 为所有代码补写规范
❌ 重构现有架构
❌ 改变团队工作方式
```

**对比其他工具**：

| 场景 | OpenSpec | Spec Kit | 传统文档 |
|------|----------|----------|----------|
| **5 万行现有项目** | ✅ 只写新增/变更 | ⚠️ 需补全量规范 | ❌ 需大量文档 |
| **技术债务重** | ✅ 逐步改进 | ⚠️ 需理想状态 | ❌ 难以维护 |
| **遗留系统** | ✅ Delta 追踪变化 | ⚠️ 全量描述困难 | ❌ 文档过时 |
| **多团队协作** | ✅ 各改各的模块 | ⚠️ 易冲突 | ❌ 手动协调 |

#### 2.3.3 棕地项目实战案例

**案例：为 2 年老项目添加新支付方式**

**项目背景**：
- 电商平台运行 2 年，50 万行代码
- 现有支付：支付宝、微信支付
- 新需求：添加 Apple Pay
- 现有支付模块文档过时，与代码不一致

**使用 OpenSpec 的流程**：

```bash
# 1. 在现有项目中初始化 OpenSpec（不影响现有代码）
cd your-ecommerce-project
openspec init

# 2. 创建新变更（只针对这个功能）
/opsx:new add-apple-pay

# 3. AI 生成 Delta 规范（只描述新增和修改的部分）
AI 分析现有支付代码，生成：
```

```markdown
# Delta for Payment

## ADDED Requirements

### Requirement: Apple Pay Integration
The system SHALL support Apple Pay as a payment method.

#### Scenario: Apple Pay payment flow
- GIVEN user selects Apple Pay at checkout
- WHEN user authorizes payment via device
- THEN payment is processed through Apple Pay gateway
- AND order is confirmed

## MODIFIED Requirements

### Requirement: Payment Method Selection
The system SHALL display Apple Pay option when device supports it.
(Updated to include Apple Pay alongside existing Alipay and WeChat Pay)

#### Scenario: Payment method display
- GIVEN user is on checkout page
- WHEN device supports Apple Pay
- THEN Apple Pay button is shown
- AND existing payment methods remain available
```

**关键优势**：

✅ **无需描述整个支付系统**
- 不用写支付宝、微信支付的规范（已存在）
- 只写 Apple Pay 相关的新增和修改

✅ **不影响其他团队**
- 订单团队继续开发他们的功能
- 用户团队在做用户中心改版
- 三个团队并行工作，各自的 Delta 互不冲突

✅ **现有代码保持不变**
```
src/
├── payment/
│   ├── alipay.ts       # 不变
│   ├── wechat.ts       # 不变
│   └── applepay.ts     # 新增（AI 生成）
└── ...

openspec/
└── changes/
    └── add-apple-pay/  # 新增，独立管理
```

✅ **归档后自动合并规范**
```bash
/opsx:archive

# OpenSpec 自动：
# 1. 将 ADDED 需求追加到 openspec/specs/payment/spec.md
# 2. 将 MODIFIED 需求替换对应部分
# 3. 移动变更到 archive/2026-03-04-add-apple-pay/
# 4. 保留完整上下文供未来参考
```

**对比传统方式**：

| 步骤 | 传统文档方式 | OpenSpec 方式 |
|------|-------------|--------------|
| 1. 理解现有系统 | 📄 翻阅过时文档<br>💻 阅读代码<br>⏱️ 2-3 天 | 💬 问 AI "现有支付系统是怎样的"<br>⏱️ 30 分钟 |
| 2. 写规范 | 📝 复制粘贴整个支付规范<br>✏️ 手动标注变化<br>⏱️ 1 天 | ✨ AI 生成 Delta<br>⏱️ 10 分钟 |
| 3. 审查 | 👀 手动 diff<br>❓ 不确定改了啥<br>⏱️ 2 小时 | 👁️ 直接看 ADDED/MODIFIED<br>✅ 一目了然<br>⏱️ 20 分钟 |
| 4. 实施 | 💻 根据文档编码<br>⏱️ 3 天 | 🤖 AI 根据 Delta 生成代码<br>⏱️ 2 小时 |
| 5. 归档 | 📂 手动更新文档<br>⚠️ 容易忘记<br>⏱️ 1 小时 | 🔄 自动合并<br>⏱️ 1 命令 |

**总时间对比**：
- 传统方式：~7 天
- OpenSpec 方式：~1 天

**维护成本对比**：
- 传统方式：每次修改都要更新整个文档
- OpenSpec 方式：自动归档合并，零维护成本

---

## 3. 整体架构

### 3.1 系统架构图

```mermaid
graph TB
    subgraph userLayer[用户交互层]
        CLI[CLI 命令]
        Skills[Agent Skills]
        Commands[Slash Commands]
    end

    subgraph coreLayer[核心引擎层]
        Init[初始化系统]
        ArtifactGraph[Artifact Graph Engine]
        SchemaResolver[Schema Resolver]
        SpecsEngine[Delta Specs Engine]
        Archive[归档引擎]
    end

    subgraph dataLayer[数据层]
        ProjectSchemas[项目 Schemas]
        UserSchemas[用户 Schemas]
        BuiltinSchemas[内置 Schemas]
        ProjectConfig[项目配置]
        ChangeMetadata[变更元数据]
    end

    subgraph fsLayer[文件系统层]
        OpenspecDir[openspec/]
        SpecsDir[specs/]
        ChangesDir[changes/]
        ArchiveDir[archive/]
    end

    CLI --> Init
    Skills --> ArtifactGraph
    Commands --> ArtifactGraph
    
    Init --> SchemaResolver
    ArtifactGraph --> SchemaResolver
    ArtifactGraph --> SpecsEngine
    Archive --> SpecsEngine
    
    SchemaResolver --> ProjectSchemas
    SchemaResolver --> UserSchemas
    SchemaResolver --> BuiltinSchemas
    
    ArtifactGraph --> ProjectConfig
    ArtifactGraph --> ChangeMetadata
    
    Init --> OpenspecDir
    ArtifactGraph --> ChangesDir
    SpecsEngine --> SpecsDir
    Archive --> ArchiveDir
```

### 3.2 核心组件概览

| 组件 | 职责 | 关键文件 |
|------|------|----------|
| **Artifact Graph** | 管理制品依赖关系，计算构建顺序 | `src/core/artifact-graph/graph.ts` |
| **Schema System** | 加载和解析工作流 schema | `src/core/artifact-graph/resolver.ts` |
| **Delta Specs Engine** | 解析和合并 delta 规范 | `src/core/specs-apply.ts` |
| **Validator** | 验证规范和变更的正确性 | `src/core/validation/validator.ts` |
| **Init System** | 初始化项目，生成 AI 工具配置 | `src/core/init.ts` |
| **Archive** | 归档变更，合并 specs | `src/core/archive.ts` |

### 3.3 数据流图

```mermaid
sequenceDiagram
    participant User
    participant AI
    participant CLI
    participant Graph as Artifact Graph
    participant FS as File System
    participant Specs as Specs Engine

    User->>AI: /opsx:new add-feature
    AI->>CLI: openspec change new
    CLI->>FS: 创建 changes/add-feature/
    CLI->>User: Change created
    
    User->>AI: /opsx:continue
    AI->>CLI: openspec status --json
    CLI->>Graph: detectCompleted()
    Graph->>FS: 检查文件存在
    FS-->>Graph: completed = {proposal}
    Graph-->>CLI: next = [specs, design]
    CLI-->>AI: Ready: specs, design
    AI->>CLI: openspec instructions specs
    CLI->>Graph: getArtifact(specs)
    Graph-->>AI: template + dependencies
    AI->>FS: 写入 specs/feature/spec.md
    
    User->>AI: /opsx:archive
    AI->>CLI: openspec archive
    CLI->>Specs: findSpecUpdates()
    Specs->>FS: 读取 delta specs
    Specs->>Specs: buildUpdatedSpec()
    Specs->>FS: 写入更新的主 specs
    CLI->>FS: 移动到 archive/
```

---

## 4. Artifact Graph 系统

### 4.1 核心概念

Artifact Graph 是 OpenSpec 的心脏，负责管理制品之间的依赖关系。它基于 **有向无环图（DAG）** 模型。

```mermaid
graph TD
    proposal[proposal]
    specs[specs]
    design[design]
    tasks[tasks]
    apply[apply phase]
    
    proposal --> specs
    proposal --> design
    specs --> tasks
    design --> tasks
    tasks --> apply
    
    style proposal fill:#e1f5ff
    style specs fill:#fff3cd
    style design fill:#fff3cd
    style tasks fill:#d4edda
    style apply fill:#f8d7da
```

### 4.2 依赖图实现

**核心类**：`ArtifactGraph`（`src/core/artifact-graph/graph.ts`）

```typescript
export class ArtifactGraph {
  private artifacts: Map<string, Artifact>;
  private schema: SchemaYaml;

  // 使用 Kahn's algorithm 进行拓扑排序
  getBuildOrder(): string[] {
    const inDegree = new Map<string, number>();
    const dependents = new Map<string, string[]>();
    
    // 初始化入度
    for (const artifact of this.artifacts.values()) {
      inDegree.set(artifact.id, artifact.requires.length);
      dependents.set(artifact.id, []);
    }
    
    // 构建反向邻接表
    for (const artifact of this.artifacts.values()) {
      for (const req of artifact.requires) {
        dependents.get(req)!.push(artifact.id);
      }
    }
    
    // 从入度为 0 的节点开始
    const queue = [...this.artifacts.keys()]
      .filter(id => inDegree.get(id) === 0)
      .sort(); // 排序保证确定性
    
    const result: string[] = [];
    
    while (queue.length > 0) {
      const current = queue.shift()!;
      result.push(current);
      
      // 更新依赖节点的入度
      for (const dep of dependents.get(current)!) {
        const newDegree = inDegree.get(dep)! - 1;
        inDegree.set(dep, newDegree);
        if (newDegree === 0) {
          queue.push(dep);
        }
      }
    }
    
    return result;
  }
}
```

**关键方法**：

| 方法 | 功能 | 使用场景 |
|------|------|----------|
| `getBuildOrder()` | 计算拓扑排序的构建顺序 | 显示完整制品流程 |
| `getNextArtifacts(completed)` | 获取可创建的下一批制品 | `/opsx:continue` 命令 |
| `getBlocked(completed)` | 获取被阻塞的制品及其未满足依赖 | 诊断状态 |
| `isComplete(completed)` | 检查所有制品是否完成 | 归档前验证 |

### 4.3 状态检测

OpenSpec 使用 **文件系统作为状态存储**，通过检查文件是否存在来判断制品完成状态。

**实现**：`detectCompleted()`（`src/core/artifact-graph/state.ts`）

```typescript
export function detectCompleted(graph: ArtifactGraph, changeDir: string): CompletedSet {
  const completed = new Set<string>();
  
  for (const artifact of graph.getAllArtifacts()) {
    if (isArtifactComplete(artifact.generates, changeDir)) {
      completed.add(artifact.id);
    }
  }
  
  return completed;
}

function isArtifactComplete(generates: string, changeDir: string): boolean {
  const fullPattern = path.join(changeDir, generates);
  
  // 支持 glob 模式（如 specs/**/*.md）
  if (isGlobPattern(generates)) {
    return hasGlobMatches(fullPattern);
  }
  
  // 简单路径，检查文件存在
  return fs.existsSync(fullPattern);
}
```

**状态转换模型**：

```mermaid
stateDiagram-v2
    [*] --> BLOCKED: 创建变更
    BLOCKED --> READY: 依赖完成
    READY --> DONE: 创建制品
    DONE --> [*]: 所有制品完成
    
    note right of BLOCKED
        缺少依赖的制品
    end note
    
    note right of READY
        依赖已满足，可创建
    end note
    
    note right of DONE
        文件已存在于文件系统
    end note
```

### 4.4 依赖解析示例

假设 `spec-driven` schema 定义如下依赖：

```yaml
artifacts:
  - id: proposal
    requires: []
  - id: specs
    requires: [proposal]
  - id: design
    requires: [proposal]
  - id: tasks
    requires: [specs, design]
```

**场景 1：刚创建变更**

```typescript
completed = new Set()
graph.getNextArtifacts(completed)  // → ['proposal']
graph.getBlocked(completed)        // → {specs: [proposal], design: [proposal], tasks: [specs, design]}
```

**场景 2：proposal 已完成**

```typescript
completed = new Set(['proposal'])
graph.getNextArtifacts(completed)  // → ['specs', 'design']  ← 并行创建
graph.getBlocked(completed)        // → {tasks: [specs, design]}
```

**场景 3：proposal、specs、design 都完成**

```typescript
completed = new Set(['proposal', 'specs', 'design'])
graph.getNextArtifacts(completed)  // → ['tasks']
graph.getBlocked(completed)        // → {}
```

---

## 5. Schema 系统

### 5.1 Schema 定义

Schema 是 YAML 格式的工作流定义文件，描述了制品的类型、依赖关系和生成规则。

**文件结构**：

```
openspec/schemas/spec-driven/
├── schema.yaml              ← Schema 定义
└── templates/               ← 制品模板
    ├── proposal.md
    ├── spec.md
    ├── design.md
    └── tasks.md
```

**schema.yaml 示例**（`schemas/spec-driven/schema.yaml`）：

```yaml
name: spec-driven
version: 1
description: Default OpenSpec workflow - proposal → specs → design → tasks

artifacts:
  - id: proposal
    generates: proposal.md
    description: Initial proposal document
    template: proposal.md
    instruction: |
      Create the proposal document...
    requires: []

  - id: specs
    generates: "specs/**/*.md"      # ← 支持 glob 模式
    description: Detailed specifications
    template: spec.md
    instruction: |
      Create specification files...
    requires:
      - proposal                    # ← 依赖 proposal

  - id: design
    generates: design.md
    description: Technical design
    template: design.md
    instruction: |
      Create the design document...
    requires:
      - proposal                    # ← 与 specs 并行

  - id: tasks
    generates: tasks.md
    description: Implementation checklist
    template: tasks.md
    instruction: |
      Create the task list...
    requires:
      - specs                       # ← 需要 specs 和 design
      - design

apply:
  requires: [tasks]
  tracks: tasks.md
  instruction: |
    Read context files, work through tasks...
```

### 5.2 Schema 解析与验证

**类型定义**：`src/core/artifact-graph/types.ts`

```typescript
// 使用 Zod 进行运行时验证
export const ArtifactSchema = z.object({
  id: z.string().min(1),
  generates: z.string().min(1),
  description: z.string(),
  template: z.string().min(1),
  instruction: z.string().optional(),
  requires: z.array(z.string()).default([]),
});

export const SchemaYamlSchema = z.object({
  name: z.string().min(1),
  version: z.number().int().positive(),
  description: z.string().optional(),
  artifacts: z.array(ArtifactSchema).min(1),
  apply: ApplyPhaseSchema.optional(),
});

export type SchemaYaml = z.infer<typeof SchemaYamlSchema>;
```

**解析流程**：

```typescript
// src/core/artifact-graph/schema.ts
export function parseSchema(content: string): SchemaYaml {
  // 1. 解析 YAML
  const rawYaml = YAML.parse(content);
  
  // 2. Zod 验证
  const result = SchemaYamlSchema.safeParse(rawYaml);
  if (!result.success) {
    throw new SchemaValidationError('Schema validation failed', result.error);
  }
  
  // 3. 依赖循环检测
  detectCycles(result.data.artifacts);
  
  return result.data;
}
```

### 5.3 Schema 解析器

**三级解析优先级**（`src/core/artifact-graph/resolver.ts`）：

```
1. 项目本地 → openspec/schemas/<name>/schema.yaml
2. 用户全局 → ~/.local/share/openspec/schemas/<name>/schema.yaml
3. 包内置  → <package>/schemas/<name>/schema.yaml
```

```typescript
export function resolveSchema(name: string, projectRoot?: string): SchemaYaml {
  // 1. 项目本地优先
  if (projectRoot) {
    const projectSchemaPath = path.join(projectRoot, 'openspec/schemas', name, 'schema.yaml');
    if (fs.existsSync(projectSchemaPath)) {
      return parseSchema(fs.readFileSync(projectSchemaPath, 'utf-8'));
    }
  }
  
  // 2. 用户全局覆盖
  const userSchemaPath = path.join(getUserSchemasDir(), name, 'schema.yaml');
  if (fs.existsSync(userSchemaPath)) {
    return parseSchema(fs.readFileSync(userSchemaPath, 'utf-8'));
  }
  
  // 3. 包内置 schema
  const builtinSchemaPath = path.join(getPackageSchemasDir(), name, 'schema.yaml');
  if (fs.existsSync(builtinSchemaPath)) {
    return parseSchema(fs.readFileSync(builtinSchemaPath, 'utf-8'));
  }
  
  throw new Error(`Schema '${name}' not found`);
}
```

### 5.4 指令加载与注入

**指令加载器**（`src/core/artifact-graph/instruction-loader.ts`）负责：

1. 加载项目配置（`openspec/config.yaml`）
2. 提取 context 和 rules
3. 将 context 和 rules 注入到制品指令中

```typescript
export async function loadInstructions(
  artifact: Artifact,
  schemaDir: string,
  projectRoot?: string
): Promise<string> {
  // 1. 加载模板内容
  const templatePath = path.join(schemaDir, 'templates', artifact.template);
  const templateContent = fs.readFileSync(templatePath, 'utf-8');
  
  // 2. 加载项目配置
  const config = await loadProjectConfig(projectRoot);
  
  // 3. 构建指令
  let instruction = '';
  
  // 注入项目上下文
  if (config?.context) {
    instruction += `<context>\n${config.context}\n</context>\n\n`;
  }
  
  // 注入制品特定规则
  if (config?.rules?.[artifact.id]) {
    const rules = config.rules[artifact.id];
    instruction += `<rules>\n${rules.join('\n')}\n</rules>\n\n`;
  }
  
  // 添加制品指令
  if (artifact.instruction) {
    instruction += artifact.instruction + '\n\n';
  }
  
  // 添加模板
  instruction += '```markdown\n' + templateContent + '\n```';
  
  return instruction;
}
```

---

## 6. Delta Specs 机制

### 6.1 Delta 操作类型

Delta Specs 是 OpenSpec 的核心创新，支持四种操作：

| 操作 | Markdown 标记 | 语义 | 归档时的行为 |
|------|--------------|------|-------------|
| **ADDED** | `## ADDED Requirements` | 新增需求 | 追加到主规范末尾 |
| **MODIFIED** | `## MODIFIED Requirements` | 修改需求 | 完整替换匹配的需求块 |
| **REMOVED** | `## REMOVED Requirements` | 删除需求 | 从主规范中删除 |
| **RENAMED** | `## RENAMED Requirements` | 重命名需求 | 只改需求名称，保留内容 |

### 6.2 Delta Spec 格式

**示例**：为认证系统添加双因素认证

```markdown
# Delta for Auth

## ADDED Requirements

### Requirement: Two-Factor Authentication
The system MUST support TOTP-based two-factor authentication.

#### Scenario: 2FA enrollment
- **WHEN** user enables 2FA in settings
- **THEN** a QR code is displayed for authenticator app
- **AND** user must verify with a code before activation

#### Scenario: 2FA login
- **WHEN** user with 2FA submits valid credentials
- **THEN** an OTP challenge is presented
- **AND** login completes only after valid OTP

## MODIFIED Requirements

### Requirement: Session Expiration
The system MUST expire sessions after 15 minutes of inactivity.
(Previously: 30 minutes)

#### Scenario: Idle timeout
- **WHEN** 15 minutes pass without activity
- **THEN** the session is invalidated
- **AND** user must re-authenticate

## REMOVED Requirements

### Requirement: Remember Me
**Reason**: Deprecated in favor of 2FA security model
**Migration**: Users should re-authenticate each session

## RENAMED Requirements

### FROM: Login Validation
### TO: Credential Validation
```

### 6.3 Delta 解析算法

**核心函数**：`parseDeltaSpec()`（`src/core/parsers/requirement-blocks.ts`）

```typescript
export function parseDeltaSpec(content: string): DeltaPlan {
  // 1. 按二级标题分割内容
  const sections = splitTopLevelSections(content);
  
  // 2. 提取各个 delta 区域（不区分大小写）
  const addedSection = getSectionCaseInsensitive(sections, 'ADDED Requirements');
  const modifiedSection = getSectionCaseInsensitive(sections, 'MODIFIED Requirements');
  const removedSection = getSectionCaseInsensitive(sections, 'REMOVED Requirements');
  const renamedSection = getSectionCaseInsensitive(sections, 'RENAMED Requirements');
  
  // 3. 解析需求块
  const added = parseRequirementBlocksFromSection(addedSection.body);
  const modified = parseRequirementBlocksFromSection(modifiedSection.body);
  const removed = parseRemovedNames(removedSection.body);
  const renamed = parseRenamedPairs(renamedSection.body);
  
  return {
    added,
    modified,
    removed,
    renamed,
    sectionPresence: {
      added: addedSection.found,
      modified: modifiedSection.found,
      removed: removedSection.found,
      renamed: renamedSection.found,
    },
  };
}
```

**需求块解析**：

```typescript
export interface RequirementBlock {
  headerLine: string;  // 如 "### Requirement: Something"
  name: string;        // 如 "Something"
  raw: string;         // 完整内容（包括 header 和所有 scenarios）
}

function parseRequirementBlocksFromSection(sectionBody: string): RequirementBlock[] {
  const lines = sectionBody.split('\n');
  const blocks: RequirementBlock[] = [];
  let cursor = 0;
  
  while (cursor < lines.length) {
    const headerMatch = lines[cursor].match(/^###\s*Requirement:\s*(.+)\s*$/);
    if (!headerMatch) {
      cursor++;
      continue;
    }
    
    const name = normalizeRequirementName(headerMatch[1]);
    const headerLine = lines[cursor];
    const bodyLines = [headerLine];
    cursor++;
    
    // 收集到下一个 ### Requirement 或 ## Section 为止
    while (cursor < lines.length && 
           !/^###\s+Requirement:/.test(lines[cursor]) &&
           !/^##\s+/.test(lines[cursor])) {
      bodyLines.push(lines[cursor]);
      cursor++;
    }
    
    blocks.push({
      headerLine,
      name,
      raw: bodyLines.join('\n').trimEnd(),
    });
  }
  
  return blocks;
}
```

### 6.4 Delta 合并算法

**核心函数**：`buildUpdatedSpec()`（`src/core/specs-apply.ts`）

```typescript
export async function buildUpdatedSpec(
  update: SpecUpdate,
  changeName: string
): Promise<{ rebuilt: string; counts: {...} }> {
  // 1. 读取 delta 规范
  const changeContent = await fs.readFile(update.source, 'utf-8');
  const plan = parseDeltaSpec(changeContent);
  
  // 2. 读取现有主规范（如果存在）
  let existingContent = '';
  if (update.exists) {
    existingContent = await fs.readFile(update.target, 'utf-8');
  }
  
  // 3. 提取主规范的 Requirements 部分
  const parts = extractRequirementsSection(existingContent);
  const existingBlocks = new Map(
    parts.bodyBlocks.map(b => [normalizeRequirementName(b.name), b])
  );
  
  // 4. 应用 REMOVED 操作
  for (const removedName of plan.removed) {
    existingBlocks.delete(normalizeRequirementName(removedName));
  }
  
  // 5. 应用 RENAMED 操作
  for (const { from, to } of plan.renamed) {
    const fromNorm = normalizeRequirementName(from);
    const toNorm = normalizeRequirementName(to);
    const block = existingBlocks.get(fromNorm);
    if (block) {
      // 替换 header 中的名称
      block.headerLine = block.headerLine.replace(from, to);
      block.name = to;
      existingBlocks.delete(fromNorm);
      existingBlocks.set(toNorm, block);
    }
  }
  
  // 6. 应用 MODIFIED 操作（完整替换）
  for (const modBlock of plan.modified) {
    const normName = normalizeRequirementName(modBlock.name);
    existingBlocks.set(normName, modBlock);
  }
  
  // 7. 应用 ADDED 操作（追加到末尾）
  for (const addBlock of plan.added) {
    const normName = normalizeRequirementName(addBlock.name);
    if (existingBlocks.has(normName)) {
      throw new Error(`Requirement "${addBlock.name}" already exists`);
    }
    existingBlocks.set(normName, addBlock);
  }
  
  // 8. 重建规范文件
  const rebuiltBlocks = Array.from(existingBlocks.values())
    .map(b => b.raw)
    .join('\n\n');
  
  const rebuilt = parts.before +
    parts.headerLine + '\n\n' +
    (parts.preamble ? parts.preamble + '\n\n' : '') +
    rebuiltBlocks +
    parts.after;
  
  return {
    rebuilt,
    counts: {
      added: plan.added.length,
      modified: plan.modified.length,
      removed: plan.removed.length,
      renamed: plan.renamed.length,
    },
  };
}
```

### 6.5 合并流程图

```mermaid
sequenceDiagram
    participant Archive as Archive Command
    participant Finder as findSpecUpdates()
    participant Builder as buildUpdatedSpec()
    participant Parser as parseDeltaSpec()
    participant Extractor as extractRequirementsSection()
    participant FS as File System

    Archive->>Finder: 查找 delta specs
    Finder->>FS: 扫描 changes/xxx/specs/
    FS-->>Finder: delta spec 文件列表
    
    loop 每个 delta spec
        Archive->>Builder: 构建更新的规范
        Builder->>FS: 读取 delta spec
        Builder->>Parser: 解析 delta 操作
        Parser-->>Builder: {added, modified, removed, renamed}
        
        Builder->>FS: 读取主规范（如果存在）
        Builder->>Extractor: 提取 Requirements 部分
        Extractor-->>Builder: {bodyBlocks, ...}
        
        Builder->>Builder: 应用 REMOVED
        Builder->>Builder: 应用 RENAMED
        Builder->>Builder: 应用 MODIFIED
        Builder->>Builder: 应用 ADDED
        Builder->>Builder: 重建规范内容
        Builder-->>Archive: 更新后的规范文本
        
        Archive->>FS: 写入主规范
    end
```

---

## 7. 工作流实现

### 7.1 OPSX 新工作流

OPSX（OpenSpec eXperimental）是当前的标准工作流，基于 **Agent Skills** 驱动。

#### 7.1.1 核心特性

**Actions, not phases（动作而非阶段）**：

```
传统阶段锁定：
  PLANNING ──► IMPLEMENTING ──► DONE
      │              │
      └──────────────┘  无法返回

OPSX 流畅动作：
  proposal ◄──► specs ◄──► design ◄──► tasks ◄──► implement
      任何时候都可更新任何制品
```

**Skill-based（基于技能）**：

- 每个命令对应一个 Skill 文件（`.cursor/skills/openspec-*/SKILL.md`）
- AI 工具自动检测并提供斜杠命令
- Skill 通过 CLI 查询获取动态状态

#### 7.1.2 命令列表

| 命令 | 功能 | 对应 Skill | CLI 命令 |
|------|------|-----------|----------|
| `/opsx:explore` | 探索模式：思考想法，调研问题 | `openspec-explore` | 无（纯 Skill 逻辑） |
| `/opsx:new` | 创建新变更 | `openspec-new-change` | `openspec new change` |
| `/opsx:continue` | 创建下一个制品 | `openspec-continue-change` | `openspec status` + `openspec instructions` |
| `/opsx:ff` | 快进：一次创建所有规划制品 | `openspec-ff-change` | `openspec status` + `openspec instructions` |
| `/opsx:apply` | 实施任务 | `openspec-apply-change` | `openspec status` + `openspec instructions` |
| `/opsx:sync` | 同步 delta specs 到主规范 | `openspec-sync-specs` | `openspec specs apply` |
| `/opsx:archive` | 归档变更 | `openspec-archive-change` | `openspec archive` |

**命令定义位置**：

**Skill 模板定义**（生成到 AI 工具配置目录）：
- `src/core/templates/workflows/*.ts` - 每个工作流的 Skill 模板
- `src/core/profile-sync-drift.ts` - 命令到 Skill 目录的映射

**CLI 命令实现**（底层实际执行）：
- `src/cli/index.ts` - 主 CLI 入口（使用 Commander.js）
- `src/commands/workflow/*.ts` - 工作流相关命令实现
- `src/core/archive.ts` - 归档命令实现

**调用链**：
```
用户: /opsx:new add-feature
  ↓
AI 工具检测到 Skill
  ↓
Skill 文件: .cursor/skills/openspec-new-change/SKILL.md
  ↓
调用 CLI: openspec new change "add-feature"
  ↓
CLI 命令: src/commands/workflow/new-change.ts
  ↓
执行并返回结果
```

#### 7.1.3 典型工作流

**快速功能开发**：

```
User: /opsx:new add-dark-mode
AI:   Created openspec/changes/add-dark-mode/
      Ready to create: proposal

User: /opsx:ff
AI:   ✓ proposal.md
      ✓ specs/ui/spec.md
      ✓ design.md
      ✓ tasks.md
      Ready for implementation!

User: /opsx:apply
AI:   Working through tasks...
      ✓ 1.1 Create ThemeContext
      ✓ 1.2 Add CSS variables
      ✓ 2.1 Create ThemeToggle component
      ✓ 2.2 Wire up localStorage
      All tasks complete!

User: /opsx:archive
AI:   ✓ Merged delta specs to openspec/specs/ui/spec.md
      ✓ Archived to archive/2026-03-04-add-dark-mode/
```

**探索式开发**：

```
User: /opsx:explore
AI:   What would you like to explore?

User: 我想优化页面加载性能，但不确定瓶颈在哪

AI:   [分析代码库，识别性能问题]
      发现三个主要瓶颈：
      1. 未优化的大图片
      2. ProductList 组件中的同步数据获取
      3. Context 变化导致的不必要重渲染
      
      建议优先处理图片优化（最大收益）

User: /opsx:new optimize-images
AI:   Created openspec/changes/optimize-images/
      
User: /opsx:continue
AI:   Creating proposal.md...
      [根据探索结果生成提案]
```

### 7.2 Legacy 旧工作流

Legacy 工作流是早期的实现，现在仍然支持但不推荐使用。

#### 7.2.1 特点对比

| 维度 | Legacy | OPSX |
|------|--------|------|
| **工作流定义** | 硬编码在 TypeScript 中 | 外部 YAML schema |
| **制品创建** | 一次性创建所有制品 | 逐个或批量创建 |
| **迭代方式** | 难以返回修改 | 随时更新任何制品 |
| **自定义** | 需修改源码 | 编辑 schema.yaml |
| **AI 集成** | 命令文件（18+ 配置器） | 统一 Skill 目录 |

#### 7.2.2 命令列表

| 命令 | 功能 |
|------|------|
| `/openspec:proposal` | 一次性创建所有制品 |
| `/openspec:apply` | 实施变更 |
| `/openspec:archive` | 归档变更 |

### 7.3 命令系统架构

#### 7.3.1 两层架构设计

OpenSpec 的命令系统采用**两层架构**，将 AI 交互层和执行层分离：

```mermaid
graph TB
    subgraph skillLayer[Skill 层 - AI 工具可见]
        SkillFile[Skill 文件<br/>.cursor/skills/openspec-*/SKILL.md]
        SkillTemplate[Skill 模板<br/>src/core/templates/workflows/*.ts]
        SkillGen[Skill 生成器<br/>src/core/shared/skill-generation.ts]
    end
    
    subgraph cliLayer[CLI 层 - 实际执行]
        CLIMain[CLI 主入口<br/>src/cli/index.ts]
        WorkflowCmd[工作流命令<br/>src/commands/workflow/*.ts]
        CoreCmd[核心命令<br/>src/core/archive.ts, etc.]
    end
    
    User[用户: /opsx:new] --> AITool[AI 工具]
    AITool --> SkillFile
    SkillFile --> CLIMain
    CLIMain --> WorkflowCmd
    CLIMain --> CoreCmd
    
    SkillTemplate -.初始化时生成.-> SkillFile
    SkillGen -.使用.-> SkillTemplate
    
    style skillLayer fill:#e1f5ff
    style cliLayer fill:#fff3cd
```

#### 7.3.2 Skill 模板示例

**文件**：`src/core/templates/workflows/new-change.ts`

```typescript
export function getNewChangeSkillTemplate(): SkillTemplate {
  return {
    name: 'openspec-new-change',
    description: 'Start a new OpenSpec change',
    instructions: `
**Steps**

1. **Ask what they want to build** (if not provided)
   Use AskUserQuestion tool...

2. **Determine the workflow schema**
   Use default schema unless user requests specific one...

3. **Create the change directory**
   \`\`\`bash
   openspec new change "<name>"
   \`\`\`

4. **Show artifact status**
   \`\`\`bash
   openspec status --change "<name>"
   \`\`\`

5. **Get first artifact instructions**
   \`\`\`bash
   openspec instructions <artifact-id> --change "<name>"
   \`\`\`

6. **STOP and wait for user**
    `,
    license: 'MIT',
    compatibility: 'Requires openspec CLI.',
    metadata: { author: 'openspec', version: '1.0' },
  };
}
```

**生成的 Skill 文件**：`.cursor/skills/openspec-new-change/SKILL.md`

```markdown
---
name: openspec-new-change
description: Start a new OpenSpec change
license: MIT
compatibility: Requires openspec CLI.
metadata:
  author: openspec
  version: "1.0"
  generatedBy: "1.2.0"
---

**Steps**

1. **Ask what they want to build** (if not provided)
   ...

2. **Create the change directory**
   ```bash
   openspec new change "<name>"
   ```
   ...
```

#### 7.3.3 CLI 命令实现

**主入口**：`src/cli/index.ts`（使用 Commander.js）

```typescript
import { Command } from 'commander';
import { newChangeCommand } from '../commands/workflow/index.js';

const program = new Command();

program
  .command('new')
  .description('Create new OpenSpec artifacts')
  .command('change <name>')
  .description('Create a new change')
  .option('--schema <name>', 'Workflow schema to use')
  .action(async (name: string, options) => {
    await newChangeCommand(name, options);
  });
```

**命令实现**：`src/commands/workflow/new-change.ts`

```typescript
export async function newChangeCommand(
  name: string,
  options: NewChangeOptions
): Promise<void> {
  // 1. 验证变更名称
  if (!isValidChangeName(name)) {
    throw new Error(`Invalid change name: ${name}`);
  }
  
  // 2. 解析 schema
  const schema = resolveSchema(
    options.schema || DEFAULT_SCHEMA,
    projectRoot
  );
  
  // 3. 创建变更目录
  const changeDir = path.join(projectRoot, 'openspec/changes', name);
  await fs.mkdir(changeDir, { recursive: true });
  
  // 4. 写入变更元数据
  const metadata = {
    schema: schema.name,
    created: new Date().toISOString().split('T')[0],
  };
  await fs.writeFile(
    path.join(changeDir, '.openspec.yaml'),
    YAML.stringify(metadata)
  );
  
  console.log(`✓ Created change: ${name}`);
  console.log(`  Schema: ${schema.name}`);
  console.log(`  Location: ${changeDir}`);
}
```

#### 7.3.4 命令注册表

**映射定义**：`src/core/profile-sync-drift.ts`

```typescript
export const WORKFLOW_TO_SKILL_DIR: Record<WorkflowId, string> = {
  'explore': 'openspec-explore',
  'new': 'openspec-new-change',
  'continue': 'openspec-continue-change',
  'apply': 'openspec-apply-change',
  'ff': 'openspec-ff-change',
  'sync': 'openspec-sync-specs',
  'archive': 'openspec-archive-change',
  'bulk-archive': 'openspec-bulk-archive-change',
  'verify': 'openspec-verify-change',
  'onboard': 'openspec-onboard',
  'propose': 'openspec-propose',
};
```

**Skill 生成**：`src/core/shared/skill-generation.ts`

```typescript
export function getSkillTemplates(
  workflowFilter?: readonly string[]
): SkillTemplateEntry[] {
  const all: SkillTemplateEntry[] = [
    { 
      template: getExploreSkillTemplate(), 
      dirName: 'openspec-explore', 
      workflowId: 'explore' 
    },
    { 
      template: getNewChangeSkillTemplate(), 
      dirName: 'openspec-new-change', 
      workflowId: 'new' 
    },
    // ... 其他模板
  ];
  
  if (!workflowFilter) return all;
  
  const filterSet = new Set(workflowFilter);
  return all.filter(entry => filterSet.has(entry.workflowId));
}

export function generateSkillContent(
  template: SkillTemplate,
  generatedByVersion: string
): string {
  return `---
name: ${template.name}
description: ${template.description}
metadata:
  generatedBy: "${generatedByVersion}"
---

${template.instructions}
`;
}
```

#### 7.3.5 初始化时的 Skill 生成

**初始化流程**：`src/core/init.ts`

```typescript
export class InitCommand {
  async execute(projectRoot: string) {
    // 1. 选择 AI 工具
    const tools = await selectTools();
    
    // 2. 选择工作流
    const workflows = await selectWorkflows();
    
    // 3. 为每个工具生成 Skills
    for (const tool of tools) {
      const skillTemplates = getSkillTemplates(workflows);
      
      for (const { template, dirName } of skillTemplates) {
        const skillDir = path.join(
          projectRoot, 
          tool.skillsDir, 
          dirName
        );
        
        const skillContent = generateSkillContent(
          template,
          OPENSPEC_VERSION
        );
        
        await fs.mkdir(skillDir, { recursive: true });
        await fs.writeFile(
          path.join(skillDir, 'SKILL.md'),
          skillContent
        );
      }
    }
  }
}
```

#### 7.3.6 为什么采用两层架构？

| 优势 | 说明 |
|------|------|
| **解耦** | AI 交互逻辑与执行逻辑分离 |
| **可测试** | CLI 命令可独立测试 |
| **可复用** | 同一 CLI 命令可被多个 Skill 调用 |
| **多工具支持** | 同一套 CLI，不同工具使用不同 Skill 格式 |
| **可升级** | 更新 Skill 模板不影响 CLI 实现 |
| **灵活性** | Skill 可包含 AI 特定的交互逻辑（如 AskQuestion） |

### 7.4 信息流对比

#### 7.4.1 Legacy 工作流信息流

**Legacy 工作流**：

```mermaid
sequenceDiagram
    participant User
    participant AI
    participant StaticCmd as Static Command File

    User->>AI: /openspec:proposal
    AI->>StaticCmd: 读取硬编码指令
    StaticCmd-->>AI: 静态指令文本
    Note over AI: 一次性创建所有制品<br/>无状态感知
    AI->>User: 生成 proposal, specs, design, tasks
```

#### 7.4.2 OPSX 工作流信息流

**OPSX 工作流**：

```mermaid
sequenceDiagram
    participant User
    participant AI
    participant Skill as Agent Skill
    participant CLI as OpenSpec CLI

    User->>AI: /opsx:continue
    AI->>Skill: 执行 Skill
    Skill->>CLI: openspec status --change xxx --json
    CLI-->>Skill: {"artifacts": [{"id": "proposal", "status": "done"}, ...]}
    Skill->>CLI: openspec instructions specs --change xxx
    CLI-->>Skill: {template, instruction, dependencies, unlocks}
    Skill->>AI: 动态生成的上下文指令
    AI->>User: 创建 specs 制品
```

---

## 8. 关键实现细节

### 8.1 初始化系统

**入口**：`InitCommand`（`src/core/init.ts`）

#### 8.1.1 初始化流程

```mermaid
flowchart TD
    Start[openspec init] --> Detect[检测遗留配置]
    Detect --> Clean{需要清理?}
    Clean -->|是| Cleanup[清理旧配置]
    Clean -->|否| SelectTools[选择 AI 工具]
    Cleanup --> SelectTools
    
    SelectTools --> Profile{使用 Profile?}
    Profile -->|是| LoadProfile[加载预设工具]
    Profile -->|否| CustomTools[自定义工具]
    
    LoadProfile --> GenSkills[生成 Agent Skills]
    CustomTools --> GenSkills
    
    GenSkills --> CreateDirs[创建目录结构]
    CreateDirs --> ProjectConfig{创建项目配置?}
    ProjectConfig -->|是| GenConfig[生成 config.yaml]
    ProjectConfig -->|否| End[初始化完成]
    GenConfig --> End
```

#### 8.1.2 多工具适配

OpenSpec 支持 20+ AI 编码工具，通过 **适配器模式** 实现：

```typescript
// src/core/config.ts
export const AI_TOOLS: Record<string, AIToolOption> = {
  'claude-code': {
    id: 'claude-code',
    name: 'Claude Code',
    paths: ['.claude'],  // Skills 目录
  },
  'cursor': {
    id: 'cursor',
    name: 'Cursor',
    paths: ['.cursor/skills', '.cursorrules'],
  },
  'windsurf': {
    id: 'windsurf',
    name: 'Windsurf',
    paths: ['.windsurf'],
  },
  // ... 更多工具
};
```

**Skill 生成**：

```typescript
async function generateSkills(tools: string[], projectRoot: string) {
  for (const tool of tools) {
    const toolConfig = AI_TOOLS[tool];
    for (const skillPath of toolConfig.paths) {
      const skillDir = path.join(projectRoot, skillPath);
      
      // 为每个工作流命令生成 Skill
      for (const [workflow, skillDirName] of Object.entries(WORKFLOW_TO_SKILL_DIR)) {
        const skillContent = generateSkillContent(workflow, projectRoot);
        const targetPath = path.join(skillDir, skillDirName, 'SKILL.md');
        await fs.writeFile(targetPath, skillContent);
      }
    }
  }
}
```

### 8.2 归档机制

**入口**：`ArchiveCommand`（`src/core/archive.ts`）

#### 8.2.1 归档流程

```mermaid
flowchart TD
    Start[openspec archive] --> SelectChange[选择变更]
    SelectChange --> Validate{验证规范?}
    
    Validate -->|是| ValidateSpecs[验证 delta specs]
    Validate -->|否| FindUpdates[查找 spec 更新]
    ValidateSpecs --> CheckErrors{有错误?}
    CheckErrors -->|是| ShowErrors[显示错误]
    CheckErrors -->|否| FindUpdates
    ShowErrors --> End[归档失败]
    
    FindUpdates --> HasSpecs{有 specs 更新?}
    HasSpecs -->|是| ApplyDeltas[应用 delta 合并]
    HasSpecs -->|否| MoveToArchive[移动到 archive/]
    
    ApplyDeltas --> ValidateRebuild[验证重建的规范]
    ValidateRebuild --> CheckRebuild{验证通过?}
    CheckRebuild -->|是| WriteSpecs[写入主规范]
    CheckRebuild -->|否| ShowErrors
    
    WriteSpecs --> MoveToArchive
    MoveToArchive --> AddDatePrefix[添加日期前缀]
    AddDatePrefix --> Success[归档成功]
```

#### 8.2.2 归档实现

```typescript
export class ArchiveCommand {
  async execute(changeName?: string, options = {}) {
    const changeDir = path.join('openspec/changes', changeName);
    const mainSpecsDir = 'openspec/specs';
    
    // 1. 验证（可选）
    if (!options.skipValidation) {
      await this.validateChangeAndSpecs(changeDir);
    }
    
    // 2. 查找需要更新的 specs
    const updates = await findSpecUpdates(changeDir, mainSpecsDir);
    
    if (updates.length > 0) {
      // 3. 应用 delta 合并
      for (const update of updates) {
        const { rebuilt, counts } = await buildUpdatedSpec(update, changeName);
        
        // 4. 验证重建的规范
        const validator = new Validator();
        const report = await validator.validateSpecContent(
          path.basename(path.dirname(update.target)),
          rebuilt
        );
        
        if (report.hasErrors) {
          throw new Error(`Rebuilt spec validation failed: ${report.summary}`);
        }
        
        // 5. 写入主规范
        await writeUpdatedSpec(update, rebuilt);
      }
    }
    
    // 6. 移动到归档目录
    const archiveDir = 'openspec/changes/archive';
    const datestamp = new Date().toISOString().split('T')[0];  // YYYY-MM-DD
    const archiveName = `${datestamp}-${changeName}`;
    const archivePath = path.join(archiveDir, archiveName);
    
    await moveDirectory(changeDir, archivePath);
    
    console.log(`✓ Archived to ${archivePath}`);
  }
}
```

#### 8.2.3 Windows 兼容性

归档时移动目录在 Windows 上可能失败（`EPERM` 错误），OpenSpec 实现了降级策略：

```typescript
async function moveDirectory(src: string, dest: string): Promise<void> {
  try {
    // 尝试原子重命名
    await fs.rename(src, dest);
  } catch (err: any) {
    const code = err?.code;
    if (code === 'EPERM' || code === 'EXDEV') {
      // Windows 或跨设备，降级为复制+删除
      await copyDirRecursive(src, dest);
      await fs.rm(src, { recursive: true, force: true });
    } else {
      throw err;
    }
  }
}
```

### 8.3 配置管理

#### 8.3.1 项目配置结构

**文件**：`openspec/config.yaml`

```yaml
schema: spec-driven                    # 默认 schema

context: |                             # 项目上下文（注入所有制品）
  Tech stack: TypeScript, React, Node.js
  API conventions: RESTful, JSON
  Testing: Vitest for unit, Playwright for e2e
  Style: ESLint + Prettier, strict TypeScript

rules:                                 # 按制品类型的规则
  proposal:
    - Include rollback plan
    - Identify affected teams
  specs:
    - Use Given/When/Then for scenarios
    - Every requirement must have scenarios
  design:
    - Include sequence diagrams for complex flows
    - Document alternatives considered
```

#### 8.3.2 配置优先级

**Schema 选择优先级**（从高到低）：

```typescript
function determineSchema(
  cliFlag?: string,
  changeMetadata?: ChangeMetadata,
  projectConfig?: ProjectConfig
): string {
  // 1. CLI 参数最高优先级
  if (cliFlag) return cliFlag;
  
  // 2. 变更元数据
  if (changeMetadata?.schema) return changeMetadata.schema;
  
  // 3. 项目配置
  if (projectConfig?.schema) return projectConfig.schema;
  
  // 4. 默认值
  return 'spec-driven';
}
```

#### 8.3.3 配置注入

**Context 和 Rules 注入**（`src/core/artifact-graph/instruction-loader.ts`）：

```typescript
export async function loadInstructions(
  artifact: Artifact,
  schemaDir: string,
  projectRoot?: string
): Promise<string> {
  const config = await loadProjectConfig(projectRoot);
  let instruction = '';
  
  // 1. 注入全局上下文
  if (config?.context) {
    instruction += `<context>\n${config.context}\n</context>\n\n`;
  }
  
  // 2. 注入制品特定规则
  if (config?.rules?.[artifact.id]) {
    const rules = config.rules[artifact.id];
    instruction += `<rules>\n`;
    for (const rule of rules) {
      instruction += `- ${rule}\n`;
    }
    instruction += `</rules>\n\n`;
  }
  
  // 3. Schema 指令
  if (artifact.instruction) {
    instruction += artifact.instruction + '\n\n';
  }
  
  // 4. 模板内容
  const templatePath = path.join(schemaDir, 'templates', artifact.template);
  const templateContent = fs.readFileSync(templatePath, 'utf-8');
  instruction += '```markdown\n' + templateContent + '\n```';
  
  return instruction;
}
```

**注入效果示例**：

```markdown
<context>
Tech stack: TypeScript, React, Node.js
API conventions: RESTful, JSON
Testing: Vitest for unit, Playwright for e2e
</context>

<rules>
- Use Given/When/Then for scenarios
- Every requirement must have scenarios
</rules>

Create specification files that define WHAT the system should do.

Delta operations (use ## headers):
- **ADDED Requirements**: New capabilities
- **MODIFIED Requirements**: Changed behavior
...

```markdown
# Delta for <Capability>

## ADDED Requirements

### Requirement: <Name>
...
```
```

---

## 9. 扩展性与定制

### 9.1 自定义 Schema

#### 9.1.1 创建自定义 Schema

**方式 1：从零开始**

```bash
openspec schema init research-first
```

交互式创建 schema：
- 输入 schema 名称
- 定义制品列表
- 配置依赖关系

**方式 2：Fork 现有 Schema**

```bash
openspec schema fork spec-driven my-workflow
```

复制并修改现有 schema。

#### 9.1.2 自定义 Schema 示例

**研究优先工作流**：

```yaml
# openspec/schemas/research-first/schema.yaml
name: research-first
version: 1
description: Research-driven workflow with exploration phase

artifacts:
  - id: research
    generates: research.md
    description: Research and investigation
    template: research.md
    instruction: |
      Investigate the problem space...
    requires: []                    # 起点

  - id: proposal
    generates: proposal.md
    description: Proposal based on research
    template: proposal.md
    instruction: |
      Based on research findings...
    requires: [research]            # 依赖研究

  - id: tasks
    generates: tasks.md
    description: Implementation tasks
    template: tasks.md
    instruction: |
      Break down implementation...
    requires: [proposal]            # 跳过 specs 和 design

apply:
  requires: [tasks]
  tracks: tasks.md
```

**依赖图**：

```mermaid
graph LR
    research[research] --> proposal[proposal]
    proposal --> tasks[tasks]
    tasks --> apply[apply phase]
    
    style research fill:#e1f5ff
    style proposal fill:#fff3cd
    style tasks fill:#d4edda
    style apply fill:#f8d7da
```

### 9.2 模板定制

#### 9.2.1 模板结构

每个 schema 包含模板目录：

```
openspec/schemas/my-workflow/
├── schema.yaml
└── templates/
    ├── research.md          # 自定义制品模板
    ├── proposal.md
    └── tasks.md
```

#### 9.2.2 模板语法

模板是纯 Markdown 文件，可包含占位符和指导性注释：

```markdown
# Research: {{ changeName }}

## Problem Space

<!-- Describe the problem domain -->

## Investigation

### Current State
<!-- What exists today? -->

### Pain Points
<!-- What's not working? -->

### Alternatives Considered
<!-- What other solutions exist? -->

## Findings

### Key Insights
<!-- What did you learn? -->

### Recommendations
<!-- What should we do? -->
```

### 9.3 多工具适配

#### 9.3.1 适配器注册

**命令适配器注册表**（`src/core/command-generation/index.ts`）：

```typescript
export const CommandAdapterRegistry: Record<string, CommandAdapter> = {
  'claude-code': new ClaudeCodeAdapter(),
  'cursor': new CursorAdapter(),
  'windsurf': new WindsurfAdapter(),
  'cline': new ClineAdapter(),
  'continue': new ContinueAdapter(),
  // ... 更多适配器
};

interface CommandAdapter {
  getInstallPaths(projectRoot: string): string[];
  generateCommandFiles(workflows: string[], projectRoot: string): void;
  generateSkillFiles(workflows: string[], projectRoot: string): void;
}
```

#### 9.3.2 适配器示例

**Cursor 适配器**：

```typescript
class CursorAdapter implements CommandAdapter {
  getInstallPaths(projectRoot: string): string[] {
    return [
      path.join(projectRoot, '.cursor/skills'),
      path.join(projectRoot, '.cursorrules'),
    ];
  }
  
  generateSkillFiles(workflows: string[], projectRoot: string): void {
    const skillsDir = path.join(projectRoot, '.cursor/skills');
    
    for (const workflow of workflows) {
      const skillDir = path.join(skillsDir, `openspec-${workflow}`);
      const skillPath = path.join(skillDir, 'SKILL.md');
      
      const content = this.generateSkillContent(workflow);
      fs.mkdirSync(skillDir, { recursive: true });
      fs.writeFileSync(skillPath, content);
    }
  }
  
  private generateSkillContent(workflow: string): string {
    return `# ${workflow} Skill
    
When the user says /opsx:${workflow}, execute:
\`\`\`bash
openspec ${workflow}
\`\`\`

Then follow the instructions in the CLI output.
`;
  }
}
```

---

## 10. 技术栈

### 10.1 核心技术

| 技术 | 版本 | 用途 |
|------|------|------|
| **TypeScript** | 5.9.3 | 类型安全的核心实现 |
| **Node.js** | ≥20.19.0 | 运行时环境 |
| **Zod** | 4.0.17 | 运行时 schema 验证 |
| **YAML** | 2.8.2 | Schema 和配置解析 |

### 10.2 主要依赖

#### 10.2.1 CLI 框架

```json
{
  "commander": "^14.0.0",      // CLI 命令定义和解析
  "inquirer": "^7.8.0",        // 交互式提示
  "ora": "^8.2.0"              // 进度指示器
}
```

#### 10.2.2 文件系统

```json
{
  "fast-glob": "^3.3.3"        // 高性能 glob 匹配
}
```

#### 10.2.3 UI 渲染

```json
{
  "chalk": "^5.5.0"            // 终端着色
}
```

#### 10.2.4 遥测（可选）

```json
{
  "posthog-node": "^5.20.0"    // 匿名使用统计
}
```

**遥测说明**：

- 仅收集命令名称和版本号
- 不收集参数、路径、内容或 PII
- 自动在 CI 环境中禁用
- 可通过环境变量退出：`export OPENSPEC_TELEMETRY=0`

### 10.3 构建系统

#### 10.3.1 构建脚本

**文件**：`build.js`

```javascript
import { build } from 'esbuild';

build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  outdir: 'dist',
  format: 'esm',
  // 保留动态 import 用于模板加载
  external: ['./templates/*'],
});
```

#### 10.3.2 发布流程

```json
{
  "scripts": {
    "build": "node build.js",
    "test": "vitest run",
    "prepare": "pnpm run build",
    "prepublishOnly": "pnpm run build",
    "release": "pnpm run release:ci",
    "release:ci": "pnpm run check:pack-version && pnpm exec changeset publish"
  }
}
```

**使用 Changesets 管理版本**：

```bash
# 创建 changeset
pnpm changeset

# 发布新版本
pnpm release
```

### 10.4 测试框架

```json
{
  "vitest": "^3.2.4",          // 测试运行器
  "@vitest/ui": "^3.2.4"       // 测试 UI
}
```

**测试配置**：`vitest.config.ts`

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: './vitest.setup.ts',
  },
});
```

---

## 11. 实现亮点与启示

### 11.1 设计模式应用

#### 11.1.1 适配器模式

**应用场景**：多 AI 工具适配

```typescript
// 统一接口
interface CommandAdapter {
  getInstallPaths(projectRoot: string): string[];
  generateSkillFiles(workflows: string[], projectRoot: string): void;
}

// 具体适配器
class CursorAdapter implements CommandAdapter { ... }
class ClaudeCodeAdapter implements CommandAdapter { ... }
class WindsurfAdapter implements CommandAdapter { ... }

// 注册表
const registry: Record<string, CommandAdapter> = {
  'cursor': new CursorAdapter(),
  'claude-code': new ClaudeCodeAdapter(),
  // ...
};
```

**优势**：

- 新增 AI 工具只需实现接口
- 工具特定逻辑封装在适配器内
- 核心逻辑无需修改

#### 11.1.2 策略模式

**应用场景**：Schema 解析优先级

```typescript
// 解析策略
class SchemaResolver {
  resolve(name: string, projectRoot?: string): SchemaYaml {
    // 1. 项目本地策略
    const projectSchema = this.tryProjectLocal(name, projectRoot);
    if (projectSchema) return projectSchema;
    
    // 2. 用户全局策略
    const userSchema = this.tryUserGlobal(name);
    if (userSchema) return userSchema;
    
    // 3. 包内置策略
    const builtinSchema = this.tryBuiltin(name);
    if (builtinSchema) return builtinSchema;
    
    throw new Error(`Schema not found: ${name}`);
  }
}
```

#### 11.1.3 模板方法模式

**应用场景**：验证流程

```typescript
abstract class Validator {
  async validate(filePath: string): Promise<ValidationReport> {
    const issues: ValidationIssue[] = [];
    
    try {
      // 1. 读取内容
      const content = this.readFile(filePath);
      
      // 2. 解析（子类实现）
      const parsed = this.parse(content);
      
      // 3. Schema 验证
      const schemaResult = this.validateSchema(parsed);
      issues.push(...schemaResult);
      
      // 4. 业务规则验证（子类实现）
      const ruleResult = this.applyRules(parsed, content);
      issues.push(...ruleResult);
      
    } catch (error) {
      issues.push(this.handleError(error));
    }
    
    return this.createReport(issues);
  }
  
  abstract parse(content: string): any;
  abstract applyRules(parsed: any, content: string): ValidationIssue[];
}
```

### 11.2 架构权衡

#### 11.2.1 状态存储：文件系统 vs 数据库

**OpenSpec 选择**：文件系统

**理由**：

- ✅ **零配置**：无需数据库安装
- ✅ **版本控制友好**：所有状态都是文件，可 git 跟踪
- ✅ **透明性**：用户可直接查看和编辑
- ✅ **跨平台**：只依赖 Node.js
- ⚠️ **并发限制**：不适合高并发场景（但规范开发不需要高并发）

#### 11.2.2 指令存储：硬编码 vs 外部文件

**Legacy 方式**：硬编码在 TypeScript 中

```typescript
const PROPOSAL_INSTRUCTION = `
Create a proposal with the following sections...
`;
```

**OPSX 方式**：外部 YAML + 模板

```yaml
# schema.yaml
instruction: |
  Create a proposal with...
template: proposal.md
```

**OPSX 优势**：

- ✅ **可定制**：用户无需修改源码
- ✅ **可测试**：独立测试每个制品指令
- ✅ **可迭代**：快速试验新指令
- ✅ **多语言支持**：模板可翻译

#### 11.2.3 Delta vs 全量规范

**OpenSpec 选择**：Delta（增量）

**对比**：

| 维度 | 全量规范 | Delta 规范 |
|------|---------|-----------|
| **可读性** | 需要 diff 对比 | 一目了然 |
| **冲突** | 多个变更易冲突 | 修改不同需求不冲突 |
| **审查** | 审查完整文档 | 只审查变化 |
| **合并** | 手动合并 | 自动合并算法 |
| **棕地** | 需复制大量现有内容 | 只描述变化 |

### 11.3 可借鉴之处

#### 11.3.1 渐进式采用策略

OpenSpec 的设计支持渐进式采用：

1. **最小化起步**：`openspec init` 秒级完成
2. **可选配置**：项目配置、自定义 schema 都是可选的
3. **兼容现有**：不强制目录结构，与现有项目和谐共存
4. **轻量级规范**：规范可以从简单的需求列表开始

#### 11.3.2 人机协作模式

**OpenSpec 不是让 AI 完全自主**，而是建立人机协作契约：

```
人类：定义"要什么"（WHY 和 WHAT）
  ↓
规范：双方的契约
  ↓
AI：实现"怎么做"（HOW）
  ↓
人类：审查和归档
```

这种模式平衡了：
- **AI 的生产力**：自动生成代码
- **人类的控制**：明确的需求和审查

#### 11.3.3 外部化配置哲学

**硬编码的问题**：

- 修改需要重新编译
- 无法 A/B 测试不同方法
- 用户无法定制

**OpenSpec 的解决**：

- Schema 是 YAML 文件
- 模板是 Markdown 文件
- 配置是 YAML 文件
- 指令可动态生成

**启示**：框架应该提供机制而非策略，让用户定制策略。

#### 11.3.4 基于文件系统的状态机

**传统做法**：内存或数据库存储状态

**OpenSpec 做法**：文件存在性即状态

```typescript
// 无需状态数据库
const completed = detectCompleted(graph, changeDir);

function detectCompleted(graph, changeDir) {
  const completed = new Set();
  for (const artifact of graph.getAllArtifacts()) {
    if (fs.existsSync(path.join(changeDir, artifact.generates))) {
      completed.add(artifact.id);
    }
  }
  return completed;
}
```

**优势**：

- 状态与数据一致（文件即状态）
- 无需同步机制
- 可版本控制
- 人类可理解

#### 11.3.5 依赖图驱动工作流

**核心思想**：不要硬编码工作流步骤，而是定义依赖关系，让引擎计算可执行动作。

```yaml
# 不要这样：
steps:
  - name: step1
  - name: step2
  - name: step3

# 而是这样：
artifacts:
  - id: step1
    requires: []
  - id: step2
    requires: [step1]
  - id: step3
    requires: [step1, step2]
```

**优势**：

- 自动计算构建顺序
- 支持并行（step2 和 step3 可同时进行）
- 易于扩展（添加新制品只需声明依赖）
- 灵活迭代（随时更新任何制品）

---

## 12. 规范驱动工具横向对比

本章节从多个维度对比 OpenSpec 与其他主流规范驱动开发工具。

### 12.1 对比工具概览

| 工具 | 开发者 | 发布时间 | 开源状态 | 定位 |
|------|--------|----------|----------|------|
| **OpenSpec** | Fission AI | 2025 | 开源 (MIT) | 轻量级规范框架，AI 工具无关 |
| **Spec Kit** | GitHub | 2025-09 | 开源 (MIT) | 完整的规范驱动开发工具包 |
| **Kiro** | AWS | 2025 | 开源 + 商业 | 规范驱动的集成 IDE |
| **Cursor Rules** | Cursor | 2024 | 内置功能 | IDE 内置的项目规则系统 |
| **Aider** | Paul Gauthier | 2023 | 开源 (Apache 2.0) | AI 辅助编码工具，支持规范 |

### 12.2 维度 1：核心理念与目标

#### 12.2.1 OpenSpec

**理念**：
- 流畅而非僵化（Fluid not rigid）
- 迭代而非瀑布（Iterative not waterfall）
- 面向棕地（Brownfield-first）

**目标**：
- 人机协作的行为契约
- 轻量级规范层
- 工具无关的标准

#### 12.2.2 Spec Kit (GitHub)

**理念**：
- 规范反转（Specification inversion）：规范生成代码，而非代码生成文档
- 分阶段工作流（Specify → Plan → Tasks → Implement）
- 明确的意图和实现分离

**目标**：
- 解决 "vibe-coding" 问题
- 把 AI 当作需要明确指令的结对程序员
- 支持 greenfield 和 legacy 项目

#### 12.2.3 Kiro (AWS)

**理念**：
- 代理化 IDE（Agentic IDE）
- 从原型到生产的完整路径
- 结构化的规范驱动开发

**目标**：
- 快速原型转生产级代码
- 自主代理执行
- 持久化项目知识

#### 12.2.4 对比表

| 维度 | OpenSpec | Spec Kit | Kiro |
|------|----------|----------|------|
| **核心价值** | 人机协作契约 | 规范即代码生成器 | 自主代理执行 |
| **设计哲学** | 灵活迭代 | 结构化阶段 | 智能自动化 |
| **主要问题域** | AI 编码的可预测性 | Vibe-coding 的不可靠 | 原型到生产的鸿沟 |

### 12.3 维度 2：工作流模式

#### 12.3.1 工作流对比图

```mermaid
graph LR
    subgraph OpenSpec工作流
        O1[探索] --> O2[创建变更]
        O2 --> O3[生成制品]
        O3 --> O4[实施]
        O4 --> O5[归档]
        O3 -.可随时更新.-> O3
    end
    
    subgraph SpecKit工作流
        S1[Specify] --> S2[Plan]
        S2 --> S3[Tasks]
        S3 --> S4[Implement]
        S1 -.Constitution.-> S2
    end
    
    subgraph Kiro工作流
        K1[Requirements] --> K2[Design]
        K2 --> K3[Implementation Plan]
        K3 --> K4[Agentic Execution]
        K4 -.Agent Hooks.-> K4
    end
```

#### 12.3.2 工作流特性对比

| 特性 | OpenSpec | Spec Kit | Kiro |
|------|----------|----------|------|
| **阶段数** | 灵活（4-5 个制品） | 固定 4 阶段 | 固定 3 阶段 + 执行 |
| **阶段门控** | ❌ 无门控，可随时更新 | ⚠️ 有门控但可跳过 | ✅ 严格阶段顺序 |
| **迭代方式** | 任意制品随时更新 | 分阶段迭代 | 在执行阶段迭代 |
| **并行工作** | ✅ 支持（依赖允许时） | ⚠️ 部分支持 | ❌ 串行执行 |
| **快进模式** | ✅ `/opsx:ff` 一键生成所有 | ⚠️ 需逐阶段执行 | ⚠️ 自动但不可跳过 |
| **自定义流程** | ✅ 通过 Schema 自定义 | ❌ 固定流程 | ❌ 固定流程 |

#### 12.3.3 制品/文档结构对比

**OpenSpec**：
```
openspec/changes/feature-x/
├── proposal.md          # 为什么、做什么
├── specs/               # Delta 规范（变化）
│   └── auth/spec.md
├── design.md            # 怎么做（技术方案）
└── tasks.md             # 实施清单
```

**Spec Kit**：
```
.spec/feature-x/
├── constitution.yaml    # 项目守护规则
├── specification.md     # 用户需求规范
├── plan.md              # 技术实现计划
└── tasks.md             # 任务分解
```

**Kiro**：
```
.kiro/projects/feature-x/
├── requirements.md      # EARS 格式需求
├── design.md            # 架构设计
├── implementation.md    # 实施计划
└── .hooks/              # Agent Hooks 配置
```

### 12.4 维度 3：AI 工具集成

#### 12.4.1 支持的 AI 工具

| AI 工具 | OpenSpec | Spec Kit | Kiro |
|---------|----------|----------|------|
| **Claude Code** | ✅ | ✅ | ✅ (内置，基于 Claude) |
| **Claude Desktop** | ✅ | ✅ | ❌ |
| **Cursor** | ✅ | ✅ | ❌ |
| **Windsurf** | ✅ | ✅ | ❌ |
| **GitHub Copilot** | ✅ | ✅ | ❌ |
| **Cline** | ✅ | ⚠️ | ❌ |
| **Continue** | ✅ | ⚠️ | ❌ |
| **Gemini CLI** | ✅ | ✅ | ❌ |
| **其他工具** | ✅ 20+ 工具 | ⚠️ 部分支持 | ❌ 仅 Kiro IDE |

**支持度说明**：
- ✅ 官方支持
- ⚠️ 社区支持或部分支持
- ❌ 不支持

#### 12.4.2 集成方式

| 特性 | OpenSpec | Spec Kit | Kiro |
|------|----------|----------|------|
| **集成机制** | Agent Skills | Python Commands | 内置 IDE |
| **配置位置** | `.cursor/skills/` 等 | `.spec/` + Python env | Kiro IDE 配置 |
| **命令格式** | `/opsx:*` 斜杠命令 | `/spec:*` 斜杠命令 | UI 驱动 + 命令 |
| **跨工具迁移** | ✅ 配置可移植 | ⚠️ 需 Python 环境 | ❌ 绑定 IDE |
| **自定义扩展** | ✅ 修改 Skill 模板 | ⚠️ 修改 Python 脚本 | ❌ 不可扩展 |

#### 12.4.3 工具无关性对比

```mermaid
graph TD
    subgraph OpenSpec架构
        O_User[用户] --> O_Tool1[Cursor]
        O_User --> O_Tool2[Claude Code]
        O_User --> O_Tool3[Windsurf]
        O_Tool1 --> O_Skill[Skill 文件]
        O_Tool2 --> O_Skill
        O_Tool3 --> O_Skill
        O_Skill --> O_CLI[OpenSpec CLI]
    end
    
    subgraph SpecKit架构
        S_User[用户] --> S_Tool1[Cursor]
        S_User --> S_Tool2[Copilot]
        S_Tool1 --> S_Py[Python 脚本]
        S_Tool2 --> S_Py
        S_Py --> S_Core[Spec Kit 核心]
    end
    
    subgraph Kiro架构
        K_User[用户] --> K_IDE[Kiro IDE Only]
        K_IDE --> K_Core[Kiro 核心]
    end
    
    style O_CLI fill:#90EE90
    style S_Py fill:#FFD700
    style K_IDE fill:#FFB6C1
```

### 12.5 维度 4：技术架构

#### 12.5.1 核心技术栈

| 技术 | OpenSpec | Spec Kit | Kiro |
|------|----------|----------|------|
| **主语言** | TypeScript | Python | TypeScript (VS Code OSS) |
| **运行时** | Node.js ≥20.19 | Python ≥3.10 | Electron |
| **CLI 框架** | Commander.js | Click / Typer | 内置 |
| **配置格式** | YAML | YAML | JSON |
| **规范格式** | Markdown (Delta) | Markdown | Markdown (EARS) |
| **依赖管理** | npm/pnpm | pip/poetry | 内置 |
| **打包方式** | npm package | PyPI package | 独立应用 |

#### 12.5.2 架构模式

**OpenSpec**：
- 轻量级 CLI + 文件系统状态
- Artifact Graph 依赖管理
- 适配器模式支持多工具
- Schema 驱动的工作流引擎

**Spec Kit**：
- Python 脚本 + Markdown 文档
- Constitution 全局规则
- 模板生成系统
- 阶段式流水线

**Kiro**：
- 完整 IDE（基于 VS Code OSS）
- Agent Hooks 事件系统
- Project Steering 持久化知识
- Amazon Bedrock 集成

#### 12.5.3 状态管理

| 方式 | OpenSpec | Spec Kit | Kiro |
|------|----------|----------|------|
| **状态存储** | 文件系统存在性 | 文件内容 + 元数据 | IDE 内部状态 |
| **进度跟踪** | 检查文件存在 | Markdown checkbox | Agent 执行日志 |
| **版本控制** | ✅ Git 友好 | ✅ Git 友好 | ⚠️ 部分可控 |
| **并发安全** | ⚠️ 文件锁 | ⚠️ 文件锁 | ✅ IDE 管理 |

### 12.6 维度 5：安装与配置

#### 12.6.1 安装复杂度

| 步骤 | OpenSpec | Spec Kit | Kiro |
|------|----------|----------|------|
| **前置依赖** | Node.js 20+ | Python 3.10+ | 无（独立应用） |
| **安装命令** | `npm i -g @fission-ai/openspec` | `pip install spec-kit` | 下载 dmg/exe |
| **初始化** | `openspec init` (秒级) | `spec init` (分钟级) | 首次启动配置 |
| **配置复杂度** | ⭐ (最简) | ⭐⭐ (中等) | ⭐⭐⭐ (需注册) |
| **环境隔离** | 无需虚拟环境 | 推荐 venv/conda | IDE 内置 |

#### 12.6.2 初始化后的目录结构

**OpenSpec**：
```
project/
├── openspec/
│   ├── specs/               # 主规范
│   ├── changes/             # 变更
│   └── config.yaml          # 项目配置
└── .cursor/skills/          # AI 工具配置
    └── openspec-*/
```

**Spec Kit**：
```
project/
├── .spec/
│   ├── constitution.yaml    # 全局规则
│   ├── templates/           # 模板
│   └── [feature-name]/      # 各个功能
└── .speckit/                # 元数据
```

**Kiro**：
```
project/
├── .kiro/
│   ├── projects/            # 项目知识
│   ├── .hooks/              # Agent Hooks
│   └── config.json          # IDE 配置
└── src/                     # 源码（Kiro 管理）
```

### 12.7 维度 6：规范格式与管理

#### 12.7.1 规范表示方法

| 特性 | OpenSpec | Spec Kit | Kiro |
|------|----------|----------|------|
| **规范格式** | Delta Markdown | Full Markdown | EARS Markdown |
| **变更描述** | ADDED/MODIFIED/REMOVED | 完整重写 | 迭代追加 |
| **需求标记** | `### Requirement:` | 自由格式 | EARS 模板 |
| **场景格式** | GIVEN/WHEN/THEN | 自由格式 | EARS 模板 |
| **版本管理** | Archive 归档 | Git history | IDE 内置版本 |

**EARS 格式示例**（Kiro 使用）：
```
WHEN <trigger>
IF <optional precondition>
THE SYSTEM SHALL <system response>
```

**Delta 格式示例**（OpenSpec 使用）：
```markdown
## ADDED Requirements
### Requirement: New Feature
The system SHALL...

## MODIFIED Requirements
### Requirement: Existing Feature
(Updated behavior...)

## REMOVED Requirements
### Requirement: Deprecated Feature
```

#### 12.7.2 变更管理方式

**OpenSpec - Delta 模式**：
```
优势：
✅ 清晰显示变化
✅ 减少冲突
✅ 易于审查
✅ 棕地友好

劣势：
⚠️ 需要归档合并
⚠️ 学习曲线（理解 Delta）
```

**Spec Kit - 完整模式**：
```
优势：
✅ 概念简单
✅ 完整上下文

劣势：
❌ 变化不直观
❌ 多人协作易冲突
❌ 审查需手动 diff
```

**Kiro - 迭代模式**：
```
优势：
✅ IDE 自动管理
✅ 版本可追溯

劣势：
❌ 依赖 IDE
❌ 难以外部审查
```

### 12.8 维度 7：扩展性与定制

#### 12.8.1 可定制性对比

| 可定制项 | OpenSpec | Spec Kit | Kiro |
|----------|----------|----------|------|
| **工作流定义** | ✅ Schema YAML | ❌ 固定 | ❌ 固定 |
| **制品类型** | ✅ 自定义 artifacts | ❌ 固定 | ❌ 固定 |
| **模板内容** | ✅ Markdown 模板 | ⚠️ Python 模板 | ❌ 内置 |
| **命令扩展** | ✅ 添加 Skill | ⚠️ 写 Python 插件 | ❌ 不可扩展 |
| **AI 指令** | ✅ 项目 context/rules | ⚠️ Constitution | ✅ Project Steering |
| **集成第三方** | ✅ CLI 可调用 | ⚠️ Python API | ❌ 封闭系统 |

#### 12.8.2 自定义工作流示例

**OpenSpec - 研究优先工作流**：
```yaml
name: research-first
artifacts:
  - id: research
    generates: research.md
    requires: []
  - id: proposal
    requires: [research]
  - id: tasks
    requires: [proposal]
```

**Spec Kit - 固定流程**：
```
Specify → Plan → Tasks → Implement
(不可调整顺序或添加阶段)
```

**Kiro - 固定流程**：
```
Requirements → Design → Implementation
(不可调整)
```

### 12.9 维度 8：团队协作

#### 12.9.1 多人协作支持

| 特性 | OpenSpec | Spec Kit | Kiro |
|------|----------|----------|------|
| **并行变更** | ✅ 多个 changes/ 目录 | ⚠️ 需手动协调 | ❌ IDE 内单用户 |
| **冲突处理** | ✅ Delta 减少冲突 | ❌ 全量易冲突 | ⚠️ IDE 冲突检测 |
| **代码审查** | ✅ PR 包含 Delta specs | ✅ PR 包含完整 specs | ⚠️ IDE 内审查 |
| **权限控制** | Git 权限 | Git 权限 | Kiro 账户权限 |
| **跨团队共享** | ✅ 规范可导出 | ✅ 规范可导出 | ⚠️ 需 Kiro 账户 |

#### 12.9.2 CI/CD 集成

| 集成点 | OpenSpec | Spec Kit | Kiro |
|--------|----------|----------|------|
| **验证规范** | ✅ `openspec validate` | ✅ `spec validate` | ⚠️ API 调用 |
| **自动归档** | ✅ CLI 命令 | ⚠️ 需脚本 | ❌ 手动 |
| **生成文档** | ✅ Markdown 导出 | ✅ Markdown 导出 | ⚠️ IDE 导出 |
| **Git Hooks** | ✅ 易集成 | ✅ 易集成 | ❌ 不适用 |

### 12.10 维度 9：学习曲线

#### 12.10.1 概念复杂度

```mermaid
graph LR
    A[概念复杂度] --> B[OpenSpec: 中等]
    A --> C[Spec Kit: 低]
    A --> D[Kiro: 高]
    
    B --> B1[Delta Specs]
    B --> B2[Artifact Graph]
    B --> B3[Schema 系统]
    
    C --> C1[4-Phase 流程]
    C --> C2[Constitution]
    
    D --> D1[EARS 格式]
    D --> D2[Agent Hooks]
    D --> D3[Project Steering]
    D --> D4[IDE 操作]
```

#### 12.10.2 上手时间估算

| 阶段 | OpenSpec | Spec Kit | Kiro |
|------|----------|----------|------|
| **安装配置** | 5-10 分钟 | 10-20 分钟 | 15-30 分钟 |
| **基础使用** | 30 分钟 | 1 小时 | 2-3 小时 |
| **熟练使用** | 1-2 天 | 2-3 天 | 1 周 |
| **高级定制** | 3-5 天 | 1 周 | 不适用 |

#### 12.10.3 文档质量

| 维度 | OpenSpec | Spec Kit | Kiro |
|------|----------|----------|------|
| **官方文档** | ⭐⭐⭐⭐ 完善 | ⭐⭐⭐⭐⭐ 优秀 | ⭐⭐⭐ 基础 |
| **示例项目** | ⭐⭐⭐ 有 | ⭐⭐⭐⭐⭐ 丰富 | ⭐⭐ 少 |
| **社区教程** | ⭐⭐⭐ 增长中 | ⭐⭐⭐⭐ 多 | ⭐⭐ 少 |
| **视频教程** | ⭐⭐ 少 | ⭐⭐⭐ 有 | ⭐⭐ 少 |

### 12.11 维度 10：性能与规模

#### 12.11.1 性能对比

| 指标 | OpenSpec | Spec Kit | Kiro |
|------|----------|----------|------|
| **初始化速度** | ⚡ 秒级 | ⚠️ 分钟级 | ⚠️ 分钟级 |
| **命令响应** | ⚡ 即时 | ⚠️ Python 启动开销 | ⚡ IDE 缓存 |
| **大型项目** | ✅ 良好 | ⚠️ 文件多时慢 | ✅ IDE 优化 |
| **内存占用** | 低（CLI） | 中（Python） | 高（Electron） |
| **磁盘占用** | ~5MB | ~50MB (含依赖) | ~500MB (完整 IDE) |

#### 12.11.2 可扩展规模

| 维度 | OpenSpec | Spec Kit | Kiro |
|------|----------|----------|------|
| **并发变更数** | ✅ 无限制 | ⚠️ 建议 <10 | ⚠️ IDE 单任务 |
| **规范文件数** | ✅ 数百个 | ⚠️ 性能下降 | ✅ IDE 管理 |
| **团队规模** | ✅ 10-100+ 人 | ⚠️ 5-20 人 | ⚠️ 1-5 人 |
| **项目类型** | ✅ 全栈、微服务 | ✅ 全栈 | ⚠️ 中小项目 |

### 12.12 维度 11：成本与许可

#### 12.12.1 成本对比

| 项目 | OpenSpec | Spec Kit | Kiro |
|------|----------|----------|------|
| **软件成本** | 🆓 免费 | 🆓 免费 | 🆓 免费层 + 💰 付费层 |
| **AI 成本** | 用户自备 API | 用户自备 API | ✅ 含 50 次/月 + 💰 额外购买 |
| **基础设施** | 无 | 无 | AWS Bedrock |
| **企业支持** | 💰 社区 + 商业 | 💰 GitHub 企业 | 💰 AWS 支持 |

**Kiro 定价**（2026）：
- 免费层：50 AI 交互/月
- 付费层：按使用量计费（AWS Bedrock）

#### 12.12.2 开源许可

| 工具 | 许可证 | 源码可用性 | 商业友好 |
|------|--------|------------|----------|
| **OpenSpec** | MIT | ✅ 完全开源 | ✅ 商业友好 |
| **Spec Kit** | MIT | ✅ 完全开源 | ✅ 商业友好 |
| **Kiro** | Apache 2.0 + 专有 | ⚠️ 部分开源 | ⚠️ 需 AWS 账户 |

### 12.13 维度 12：社区与生态

#### 12.13.1 社区活跃度

| 指标 | OpenSpec | Spec Kit | Kiro |
|------|----------|----------|------|
| **GitHub Stars** | ~400 | ~2,500 | ~1,800 |
| **Contributors** | 10-20 | 30+ | AWS 团队 |
| **Issues/讨论** | 活跃 | 非常活跃 | 中等 |
| **Discord/Slack** | ✅ Discord | ✅ Discussions | ⚠️ AWS 论坛 |
| **更新频率** | 每月 | 每周 | 每月 |

#### 12.13.2 生态系统

**OpenSpec**：
- 20+ AI 工具适配器
- 社区 Schema 库（增长中）
- 插件生态（计划中）

**Spec Kit**：
- GitHub 官方支持
- 丰富的模板库
- GitHub Copilot 深度集成
- 企业级工作流集成

**Kiro**：
- AWS 生态集成
- VS Code 扩展兼容
- Amazon Bedrock 模型
- 较封闭生态

### 12.14 适用场景推荐

#### 12.14.1 选择 OpenSpec 的场景

✅ **最适合**：
- 团队使用不同 AI 工具（Cursor、Claude Code、Windsurf 等）
- 需要灵活的工作流定制
- 现有项目迭代开发（棕地）
- 重视轻量级和快速启动
- 多个并行功能开发
- 需要清晰的变更历史

⚠️ **不太适合**：
- 需要完整 IDE 集成的场景
- 团队不熟悉 CLI 工具
- 极度简单的原型项目

#### 12.14.2 选择 Spec Kit 的场景

✅ **最适合**：
- GitHub 深度用户
- 需要严格的阶段式流程
- greenfield 项目
- 团队熟悉 Python
- 需要 Constitution 全局规则
- 使用 GitHub Copilot

⚠️ **不太适合**：
- 需要频繁迭代的敏捷项目
- 不想安装 Python 环境
- 需要自定义工作流

#### 12.14.3 选择 Kiro 的场景

✅ **最适合**：
- 需要完整的 IDE 体验
- 原型到生产的快速开发
- 单人或小团队
- 愿意使用 AWS 服务
- 需要自主 AI 代理
- 喜欢 GUI 而非 CLI

⚠️ **不太适合**：
- 大型团队协作
- 需要工具灵活性
- 不想绑定特定 IDE
- 预算敏感的项目

### 12.15 综合评分

#### 12.15.1 多维度评分表

| 维度（满分 5 分） | OpenSpec | Spec Kit | Kiro |
|------------------|----------|----------|------|
| **易用性** | ⭐⭐⭐⭐ 4 | ⭐⭐⭐⭐ 4 | ⭐⭐⭐ 3 |
| **灵活性** | ⭐⭐⭐⭐⭐ 5 | ⭐⭐⭐ 3 | ⭐⭐ 2 |
| **工具支持** | ⭐⭐⭐⭐⭐ 5 | ⭐⭐⭐⭐ 4 | ⭐⭐ 2 |
| **性能** | ⭐⭐⭐⭐⭐ 5 | ⭐⭐⭐ 3 | ⭐⭐⭐⭐ 4 |
| **扩展性** | ⭐⭐⭐⭐⭐ 5 | ⭐⭐⭐ 3 | ⭐⭐ 2 |
| **团队协作** | ⭐⭐⭐⭐ 4 | ⭐⭐⭐ 3 | ⭐⭐ 2 |
| **文档质量** | ⭐⭐⭐⭐ 4 | ⭐⭐⭐⭐⭐ 5 | ⭐⭐⭐ 3 |
| **社区活跃** | ⭐⭐⭐ 3 | ⭐⭐⭐⭐⭐ 5 | ⭐⭐⭐ 3 |
| **学习曲线** | ⭐⭐⭐⭐ 4 | ⭐⭐⭐⭐⭐ 5 | ⭐⭐ 2 |
| **成本** | ⭐⭐⭐⭐⭐ 5 | ⭐⭐⭐⭐⭐ 5 | ⭐⭐⭐⭐ 4 |
| **总分** | **44/50** | **40/50** | **27/50** |

#### 12.15.2 雷达图对比

```mermaid
---
config:
  themeVariables:
    quadrant1Fill: "#90EE90"
    quadrant2Fill: "#FFD700"
    quadrant3Fill: "#FFB6C1"
    quadrant4Fill: "#87CEEB"
---
%%{init: {'theme': 'base'}}%%
graph TD
    subgraph 能力雷达图
        易用性 --> OpenSpec易用性["OpenSpec: 4"]
        易用性 --> SpecKit易用性["Spec Kit: 4"]
        易用性 --> Kiro易用性["Kiro: 3"]
        
        灵活性 --> OpenSpec灵活性["OpenSpec: 5"]
        灵活性 --> SpecKit灵活性["Spec Kit: 3"]
        灵活性 --> Kiro灵活性["Kiro: 2"]
        
        工具支持 --> OpenSpec工具["OpenSpec: 5"]
        工具支持 --> SpecKit工具["Spec Kit: 4"]
        工具支持 --> Kiro工具["Kiro: 2"]
        
        性能 --> OpenSpec性能["OpenSpec: 5"]
        性能 --> SpecKit性能["Spec Kit: 3"]
        性能 --> Kiro性能["Kiro: 4"]
        
        扩展性 --> OpenSpec扩展["OpenSpec: 5"]
        扩展性 --> SpecKit扩展["Spec Kit: 3"]
        扩展性 --> Kiro扩展["Kiro: 2"]
    end
```

### 12.16 迁移路径

#### 12.16.1 从其他工具迁移到 OpenSpec

**从 Spec Kit 迁移**：
```bash
# 1. 保留现有 specs
mv .spec/feature-x/specification.md openspec/changes/feature-x/proposal.md
mv .spec/feature-x/plan.md openspec/changes/feature-x/design.md
mv .spec/feature-x/tasks.md openspec/changes/feature-x/tasks.md

# 2. 转换为 Delta 格式
# (手动或脚本处理 ADDED/MODIFIED/REMOVED)

# 3. 初始化 OpenSpec
openspec init

# 4. 验证迁移
openspec validate
```

**从 Kiro 迁移**：
```bash
# 1. 导出 Kiro 项目文档
# (在 Kiro IDE 中导出)

# 2. 转换为 OpenSpec 格式
# requirements.md → specs/
# design.md → design.md
# implementation.md → tasks.md

# 3. 初始化 OpenSpec
openspec init
```

#### 12.16.2 OpenSpec 迁移到其他工具

**迁移到 Spec Kit**：
- Delta specs 需合并为完整规范
- 添加 Constitution 文件
- 调整目录结构

**迁移到 Kiro**：
- 合并所有 Delta specs
- 转换为 EARS 格式
- 导入 Kiro IDE

### 12.17 总结建议

#### 12.17.1 快速选择指南

```
Q1: 团队使用多种 AI 工具？
  ├─ 是 → OpenSpec
  └─ 否 → Q2

Q2: 需要完整 IDE 体验？
  ├─ 是 → Kiro
  └─ 否 → Q3

Q3: 深度使用 GitHub 生态？
  ├─ 是 → Spec Kit
  └─ 否 → OpenSpec

Q4: 需要灵活的工作流定制？
  ├─ 是 → OpenSpec
  └─ 否 → Spec Kit

Q5: 原型到生产快速开发？
  ├─ 是 → Kiro
  └─ 否 → OpenSpec
```

#### 12.17.2 核心差异总结

| 核心特征 | OpenSpec | Spec Kit | Kiro |
|----------|----------|----------|------|
| **定位** | 轻量级工具无关框架 | GitHub 生态工具包 | AWS 完整 IDE |
| **最大优势** | 灵活性 + 多工具支持 | 成熟度 + GitHub 集成 | 自动化 + IDE 体验 |
| **最大限制** | 需理解 Delta 概念 | 固定工作流 | 绑定 IDE + AWS |
| **目标用户** | 灵活敏捷团队 | GitHub 企业用户 | 独立开发者 |
| **技术债务** | 低 | 中（Python 依赖） | 高（IDE 绑定） |

---

## 总结

OpenSpec 是一个设计精良的 **AI 原生规范框架**，通过以下创新解决了 AI 编程的核心问题：

### 核心创新

1. **Delta Specs**：增量规范机制，让变更描述更清晰，审查更高效
2. **Artifact Graph**：依赖图驱动的工作流，支持灵活迭代
3. **Schema 系统**：外部化的工作流定义，用户可自定义
4. **文件系统状态**：零配置，版本控制友好
5. **多工具适配**：适配器模式支持 20+ AI 工具

### 设计理念

- **流畅而非僵化**：Actions not phases
- **迭代而非瀑布**：任何时候都可更新
- **简单而非复杂**：秒级初始化，最小仪式感
- **棕地优先**：Delta 机制天然适配现有项目

### 技术亮点

- **拓扑排序算法**：Kahn's algorithm 计算构建顺序
- **适配器模式**：统一接口适配多种 AI 工具
- **策略模式**：灵活的 Schema 解析优先级
- **Zod 验证**：运行时类型安全
- **跨平台兼容**：处理 Windows 文件系统特性

### 适用场景

✅ **适合**：
- AI 辅助开发项目
- 需要明确需求文档的团队协作
- 需要变更历史追溯的项目
- 现有代码库的迭代开发

⚠️ **不适合**：
- 单人快速原型项目（引入规范的开销大于收益）
- 需求极度模糊的探索性项目
- 不使用 AI 编程助手的传统开发流程

---

**参考资源**：

- 官方仓库：https://github.com/Fission-AI/OpenSpec
- 官方文档：https://github.com/Fission-AI/OpenSpec/tree/main/docs
- Discord 社区：https://discord.gg/YctCnvvshC
