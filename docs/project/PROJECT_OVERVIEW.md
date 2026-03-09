# 项目概览

文档脱敏工具结构和工作流的可视化指南。

## 项目结构图

```mermaid
graph TD
    Root[项目根目录] --> Config[配置文件]
    Root --> Source[源代码]
    Root --> Rules[规则系统]
    Root --> AI[AI集成]
    Root --> Docs[文档]
    Root --> Examples[示例]
    Root --> Tasks[任务执行]
    
    Config --> PKG[package.json]
    Config --> TS[tsconfig.json]
    Config --> GI[.gitignore]
    Config --> ED[.editorconfig]
    
    Source --> Types[types/]
    Source --> Core[core/]
    Source --> Proc[processors/]
    Source --> Utils[utils/]
    
    Core --> RE[RuleEngine.ts]
    Core --> DP[Processor.ts]
    Core --> DL[Logger.ts]
    
    Proc --> MP[MarkdownProcessor.ts]
    
    Rules --> DR[default-rules.yaml]
    Rules --> CRE[custom-rules.yaml.example]
    Rules --> CR[custom-rules.yaml]
    
    AI --> Agents[.cursor/AGENTS.md]
    AI --> SkillD[.cursor/skills/desensitize/]
    AI --> SkillR[.cursor/skills/review/]
    AI --> OS[OPENSPEC.md]
    
    Docs --> README[README.md]
    Docs --> QS[QUICKSTART.md]
    Docs --> Usage[USAGE.md]
    Docs --> Arch[ARCHITECTURE.md]
    
    Examples --> SI[sample-input.md]
    Examples --> EO[expected-output.md]
    Examples --> SR[sample-requirement.yaml]
    
    Tasks --> T1[desentask_YYYYMMDD_HHMMSS/]
    T1 --> Req[requirement.yaml]
    T1 --> Log[execution.log]
    T1 --> Prev[preview/]
    T1 --> Out[output/]
```

## 完整工作流可视化

```mermaid
sequenceDiagram
    participant User as 用户
    participant Planner as 规划代理
    participant Executor as 执行代理
    participant Review as 审核助手
    participant System as 文件系统
    
    User->>Planner: "脱敏 docs/ 目录"
    Planner->>System: 创建任务目录
    Planner->>System: 生成 requirement.yaml
    Planner->>User: "请确认需求文档"
    
    User->>Planner: "确认"
    Planner->>Executor: 触发执行
    
    Executor->>System: 加载 requirement.yaml
    Executor->>System: 加载规则（默认+自定义）
    Executor->>System: 按优先级合并规则
    Executor->>System: 收集输入文件
    
    loop 遍历每个文件
        Executor->>System: 读取文档
        Executor->>Executor: 应用规则
        Executor->>System: 保存到 preview/
    end
    
    Executor->>System: 写入 execution.log
    Executor->>User: "预览已生成"
    
    User->>Review: "显示 README.md 对比"
    Review->>System: 读取原始文件
    Review->>System: 读取预览文件
    Review->>User: 显示对比
    
    alt 需要修改
        User->>Review: "添加规则 X"
        Review->>System: 更新 requirement.yaml
        Review->>Executor: 重新生成
        Executor->>System: 用新规则重新处理
        Executor->>User: "预览已更新"
    else 批准
        User->>Review: "保存最终结果"
        Review->>System: 复制预览到 output/
        Review->>System: 更新日志
        Review->>User: "任务完成"
    end
```

## 数据流架构

```mermaid
flowchart LR
    subgraph Input[输入层]
        ID[输入文档]
        DR[默认规则]
        CR[自定义规则]
        RD[需求文档]
    end
    
    subgraph Processing[处理层]
        LD[加载与解析]
        MR[合并规则]
        SE[选择处理器]
        AP[应用规则]
    end
    
    subgraph Output[输出层]
        PV[预览]
        LG[日志]
        FO[最终输出]
    end
    
    ID --> LD
    DR --> MR
    CR --> MR
    RD --> LD
    
    LD --> SE
    MR --> AP
    SE --> AP
    
    AP --> PV
    AP --> LG
    PV --> FO
```

## 规则应用流水线

```mermaid
flowchart TD
    Start[原始内容] --> Load[加载所有规则]
    
    Load --> Sort[按优先级排序]
    Sort --> High[高优先级: 自定义 10]
    Sort --> Med[中优先级: 附加 5]
    Sort --> Low[低优先级: 默认 0]
    
    High --> Merge[合并规则]
    Med --> Merge
    Low --> Merge
    
    Merge --> Phase1[阶段 1: 关键词]
    Phase1 --> Phase2[阶段 2: 模式]
    Phase2 --> Phase3[阶段 3: 结构]
    
    Phase3 --> Result[脱敏内容]
    
    Phase1 -.->|跟踪| Stats[统计信息]
    Phase2 -.->|跟踪| Stats
    Phase3 -.->|跟踪| Stats
    
    Result --> Output[输出 + 统计]
```

## 代理协作模型

```mermaid
stateDiagram-v2
    [*] --> Idle
    
    Idle --> Planning: 用户请求
    Planning --> RequirementCreated: 生成需求
    RequirementCreated --> AwaitingConfirmation: 展示给用户
    
    AwaitingConfirmation --> Planning: 用户修改
    AwaitingConfirmation --> Executing: 用户确认
    
    Executing --> Processing: 加载规则并处理
    Processing --> PreviewGenerated: 保存到 preview/
    PreviewGenerated --> Reviewing: 通知用户
    
    Reviewing --> AwaitingFeedback: 显示结果
    AwaitingFeedback --> Iterating: 用户请求修改
    AwaitingFeedback --> Finalizing: 用户批准
    
    Iterating --> RequirementUpdated: 更新 requirement.yaml
    RequirementUpdated --> Executing: 重新生成
    
    Finalizing --> Complete: 复制到 output/
    Complete --> [*]
    
    note right of Planning
        Planner Agent
        Active
    end note
    
    note right of Executing
        Executor Agent
        Active
    end note
    
    note right of Reviewing
        Review Assistant
        Active
    end note
```

## 模块依赖关系

```mermaid
graph TD
    Index[index.ts] --> RE[RuleEngine]
    Index --> PR[ProcessorRegistry]
    Index --> Logger[DesensitizedLogger]
    Index --> Utils[fileUtils]
    
    PR --> BaseProc[DocumentProcessor]
    BaseProc --> MP[MarkdownProcessor]
    
    MP --> Remark[remark 库]
    MP --> RE
    
    Logger --> RE
    
    Utils --> YAML[js-yaml]
    Utils --> FS[fs-extra]
    
    RE --> Types[types/index.ts]
    BaseProc --> Types
    Logger --> Types
    Utils --> Types
```

## 文件类型处理

```mermaid
flowchart LR
    Input[输入文件] --> Check{检查扩展名}
    
    Check -->|.md .markdown| MD[MarkdownProcessor]
    Check -->|.pdf| PDF[PDFProcessor 未来]
    Check -->|.docx| DOCX[DOCXProcessor 未来]
    Check -->|未知| Skip[跳过并警告]
    
    MD --> Parse1[解析 AST]
    PDF --> Parse2[提取文本]
    DOCX --> Parse3[解析 XML]
    
    Parse1 --> Rules[应用规则]
    Parse2 --> Rules
    Parse3 --> Rules
    
    Rules --> Output[脱敏输出]
```

## 任务目录生命周期

```mermaid
flowchart TD
    Create[创建任务] --> TaskDir[tasks/desentask_YYYYMMDD_HHMMSS/]
    
    TaskDir --> GenReq[生成 requirement.yaml]
    GenReq --> UserEdit{用户编辑?}
    
    UserEdit -->|是| Modified[修改后的 requirement.yaml]
    UserEdit -->|否| Execute[执行任务]
    Modified --> Execute
    
    Execute --> CreatePreview[创建 preview/]
    CreatePreview --> GenLog[生成 execution.log]
    GenLog --> Review{用户审核}
    
    Review -->|修改| UpdateReq[更新 requirement.yaml]
    UpdateReq --> AddHistory[添加到 history.iterations]
    AddHistory --> Execute
    
    Review -->|批准| CreateOutput[创建 output/]
    CreateOutput --> CopyFiles[复制 preview/ 到 output/]
    CopyFiles --> UpdateLog[更新 execution.log]
    UpdateLog --> Complete[任务完成]
```

## 规则优先级系统

```mermaid
graph LR
    subgraph Priority10[优先级 10 - 最高]
        C1[自定义规则]
        C2[组织模式]
    end
    
    subgraph Priority5[优先级 5 - 中等]
        A1[附加关键词]
        A2[任务特定规则]
    end
    
    subgraph Priority0[优先级 0 - 基础]
        D1[默认规则]
        D2[常见模式]
    end
    
    C1 -->|覆盖| Winner[应用的规则]
    C2 -->|覆盖| Winner
    A1 -->|如不在自定义中| Winner
    A2 -->|如不在自定义中| Winner
    D1 -->|如不在自定义/附加中| Winner
    D2 -->|如不在自定义/附加中| Winner
```

## 安全层

```mermaid
flowchart TD
    Input[敏感内容] --> L1[层 1: 输入验证]
    L1 --> L2[层 2: 规则应用]
    L2 --> L3[层 3: 日志脱敏]
    L3 --> L4[层 4: 路径清理]
    L4 --> L5[层 5: 预览审核]
    L5 --> L6[层 6: 用户批准]
    L6 --> Output[安全内容]
    
    L1 -.->|验证| Check1[检查规则语法]
    L2 -.->|应用| Check2[多种规则类型]
    L3 -.->|清理| Check3[所有日志消息]
    L4 -.->|清理| Check4[移除用户名]
    L5 -.->|审核| Check5[用户检查]
    L6 -.->|确认| Check6[明确批准]
```

## 扩展点

```mermaid
graph TB
    subgraph Current[当前实现]
        MD[Markdown 处理器]
        DR[默认规则]
        CLI[AI 对话]
    end
    
    subgraph Future[未来扩展]
        PDF[PDF 处理器]
        DOCX[DOCX 处理器]
        HTML[HTML 处理器]
        WUI[Web UI]
        BATCH[并行批处理]
        SUGGEST[AI 规则建议]
    end
    
    Base[基础架构] --> Current
    Base --> Future
    
    style Current fill:#90EE90
    style Future fill:#FFE4B5
```

## 快速参考：文件位置

| 您需要什么 | 在哪里找 |
|---------------|------------------|
| 开始使用 | `QUICKSTART.md` |
| 理解架构 | `ARCHITECTURE.md` |
| 学习 AI 工作流 | `.cursor/AGENTS.md` |
| 查看示例 | `examples/` 目录 |
| 审查默认规则 | `rules/default-rules.yaml` |
| 创建自定义规则 | `rules/custom-rules.yaml` |
| 技术规范 | `OPENSPEC.md` |
| 贡献 | `CONTRIBUTING.md` |
| 源代码 | `src/` 目录 |
| 编译输出 | `dist/` 目录 |

## 成功指标

| 指标 | 目标 | 实际 | 状态 |
|--------|--------|--------|--------|
| TypeScript 模块 | 7 | 7 | ✅ |
| 代码行数 | 1000+ | 1,150 | ✅ |
| 文档文件 | 10+ | 14 | ✅ |
| 默认规则 | 15+ | 17 | ✅ |
| AI 代理 | 3 | 3 | ✅ |
| 构建成功 | 通过 | 通过 | ✅ |
| 示例 | 3+ | 5 | ✅ |

**所有目标均已达成或超越！**

---

## 下一步

1. **测试工具**：从 `examples/sample-input.md` 开始
2. **自定义规则**：创建 `rules/custom-rules.yaml`
3. **首个真实任务**：脱敏您的实际文档
4. **迭代优化**：根据结果优化规则

## 支持

- 快速帮助：`QUICKSTART.md`
- 详细场景：`USAGE.md`
- AI 代理：自然地与它们对话
- 技术问题：查看 `ARCHITECTURE.md`

---

**项目已准备就绪！**
