# 架构文档

本文档描述文档脱敏工具的架构和设计决策。

## 系统架构

```mermaid
graph TB
    User[用户] -->|对话| AI[AI 代理]
    AI -->|读取| Skills[.skills/]
    AI -->|承担角色| Agents[.cursor/AGENTS.md]
    
    AI -->|创建| ReqDoc[requirement.yaml]
    AI -->|执行| Tool[DesensitizationTool]
    
    Tool -->|加载| DefaultRules[default-rules.yaml]
    Tool -->|加载| CustomRules[custom-rules.yaml]
    Tool -->|合并| RuleEngine[RuleEngine]
    
    Tool -->|读取| InputDocs[输入文档]
    Tool -->|选择| Processor[DocumentProcessor]
    
    Processor -->|应用| RuleEngine
    Processor -->|生成| Preview[预览输出]
    
    User -->|审核| Preview
    User -->|批准| Final[最终输出]
    
    Tool -->|写入| Logs[执行日志]
    RuleEngine -->|脱敏| Logs
```

## 组件架构

```mermaid
graph LR
    subgraph Core[核心模块]
        RE[RuleEngine]
        DP[DocumentProcessor]
        DL[DesensitizedLogger]
    end
    
    subgraph Processors[处理器]
        MP[MarkdownProcessor]
        FP[未来: PDFProcessor]
        HP[未来: HTMLProcessor]
    end
    
    subgraph Utils[工具函数]
        FU[fileUtils]
        PU[pathUtils]
    end
    
    RE --> DP
    DP --> MP
    DP --> FP
    DP --> HP
    MP --> FU
    DL --> RE
```

## 数据流

```mermaid
flowchart TD
    Start[开始任务] --> LoadReq[加载 requirement.yaml]
    LoadReq --> LoadRules[加载规则]
    
    LoadRules --> MergeRules{合并规则}
    MergeRules -->|优先级 10| Custom[自定义规则]
    MergeRules -->|优先级 5| Additional[附加关键词]
    MergeRules -->|优先级 0| Default[默认规则]
    
    Custom --> Merged[合并后的规则]
    Additional --> Merged
    Default --> Merged
    
    Merged --> CollectFiles[收集输入文件]
    CollectFiles --> Loop{遍历每个文件}
    
    Loop -->|下一个| SelectProc[选择处理器]
    SelectProc --> Parse[解析文档]
    Parse --> ApplyRules[应用规则]
    
    ApplyRules -->|关键词| KW[关键词规则]
    ApplyRules -->|模式| PT[模式规则]
    ApplyRules -->|结构| ST[结构规则]
    
    KW --> Generate[生成输出]
    PT --> Generate
    ST --> Generate
    
    Generate --> SavePreview[保存到预览]
    SavePreview --> LogStats[记录统计]
    LogStats --> Loop
    
    Loop -->|完成| Review[用户审核]
    Review -->|需要修改| UpdateReq[更新需求]
    UpdateReq --> LoadReq
    
    Review -->|批准| Finalize[复制到最终输出]
    Finalize --> Complete[任务完成]
```

## AI 代理工作流

```mermaid
stateDiagram-v2
    [*] --> Planning: 用户请求
    
    Planning --> RequirementCreated: 生成 requirement.yaml
    RequirementCreated --> UserReview: 展示给用户
    
    UserReview --> Planning: 需要修改
    UserReview --> Execution: 用户确认
    
    Execution --> Processing: 加载规则并处理
    Processing --> PreviewReady: 生成预览
    
    PreviewReady --> UserReview2: 显示结果
    UserReview2 --> Iteration: 请求修改
    UserReview2 --> Finalization: 批准
    
    Iteration --> UpdateReq: 更新 requirement.yaml
    UpdateReq --> Execution: 重新生成
    
    Finalization --> Complete: 复制到输出
    Complete --> [*]
```

## 模块职责

### 核心模块

#### RuleEngine
**用途**：管理和应用脱敏规则

**职责**：
- 从 YAML 文件加载规则
- 按优先级合并规则
- 应用关键词规则（精确匹配）
- 应用模式规则（正则表达式）
- 应用结构规则（上下文感知）
- 验证规则语法

**关键方法**：
- `merge(...configs)` - 按优先级合并多个规则配置
- `applyKeywordRules(content)` - 快速精确匹配
- `applyPatternRules(content)` - 正则表达式匹配
- `applyAllRules(content)` - 完整脱敏

#### DocumentProcessor
**用途**：文档类型处理器的抽象基类

**职责**：
- 定义处理器接口
- 验证文档内容
- 使用规则处理文档
- 返回包含统计信息的结果

**关键方法**：
- `validate(content)` - 检查内容是否有效
- `process(content, rules)` - 脱敏内容
- `supportsFile(path)` - 检查文件是否支持

#### DesensitizedLogger
**用途**：自动脱敏的日志记录

**职责**：
- 记录所有操作
- 自动脱敏日志消息
- 清理文件路径
- 跟踪统计信息
- 永不暴露敏感数据

**关键方法**：
- `info/warn/error/debug(message)` - 自动脱敏的日志记录
- `logStatistics(stats)` - 记录结构化统计信息
- `desensitize(message)` - 内部脱敏处理

### 处理器

#### MarkdownProcessor
**用途**：处理 Markdown 文档

**职责**：
- 将 Markdown 解析为 AST
- 遍历节点并应用规则
- 处理文本、代码块、链接、图片
- 保留 Markdown 结构
- 序列化回 Markdown

**特殊处理**：
- 代码块：语言感知的掩码处理
- 行内代码：模式匹配
- 链接：URL 脱敏
- 图片：路径清理
- 标题：文本脱敏

### 工具函数

#### fileUtils
**用途**：文件系统操作和辅助函数

**关键函数**：
- `loadRulesFromFile()` - 加载 YAML 规则
- `loadTaskRequirement()` - 加载任务配置
- `collectFiles()` - 按模式收集文件
- `buildOutputPath()` - 计算输出路径
- `desensitizePath()` - 清理文件路径
- `generateTaskId()` - 创建唯一任务 ID

## 设计模式

### 策略模式（Strategy Pattern）
为不同文档类型提供不同的处理器：
```typescript
interface DocumentProcessor {
  process(content: string, rules: Rules): ProcessResult;
}

class MarkdownProcessor implements DocumentProcessor { }
class PDFProcessor implements DocumentProcessor { }
```

### 责任链模式（Chain of Responsibility）
按优先级顺序应用规则：
```
自定义规则 → 附加规则 → 默认规则
```

### 工厂模式（Factory Pattern）
处理器注册表选择合适的处理器：
```typescript
const processor = registry.getProcessor(filePath);
```

### 模板方法模式（Template Method）
基类定义通用工作流：
```typescript
abstract class DocumentProcessor {
  process(content, rules) {
    validate() → parse() → applyRules() → serialize()
  }
}
```

## 安全架构

### 纵深防御

1. **输入验证**
   - 加载前验证规则语法
   - 处理前检查文件路径
   - 清理所有用户输入

2. **处理层**
   - 在隔离上下文中应用规则
   - 日志中永不暴露原始内容
   - 跟踪所有转换

3. **输出层**
   - 脱敏所有日志
   - 清理所有文件路径
   - 最终确认前预览

4. **存储层**
   - Git 忽略敏感目录
   - 预览与最终输出分离
   - 保留迭代历史

### 脱敏保证

每个输出路径都经过脱敏：

```
原始内容 → 应用规则 → 脱敏内容
                          ↓
                    预览文件
                          ↓
                    用户审核
                          ↓
                    最终文件
                                    
日志：原始路径 → desensitizePath() → [USER]/[REDACTED]
```

## 扩展点

### 1. 新文档类型

添加实现 `DocumentProcessor` 的处理器：

```typescript
export class PDFProcessor extends DocumentProcessor {
  supportedExtensions = ['.pdf'];
  // 实现必需的方法
}
```

在 `src/index.ts` 中注册。

### 2. 新规则类型

添加到类型定义：

```typescript
export interface YourRuleType {
  // 定义结构
}
```

在 `RuleEngine.ts` 中实现：

```typescript
applyYourRules(content: string): Result {
  // 实现逻辑
}
```

### 3. 自定义输出格式

扩展处理器以支持多种输出格式：

```typescript
process(content, rules, outputFormat?) {
  // 生成不同格式
}
```

### 4. 插件系统（未来）

```typescript
export interface DesensitizationPlugin {
  name: string;
  install(tool: DesensitizationTool): void;
}
```

## 性能考量

### 当前方案

- 顺序文件处理
- 内存中文档处理
- 单线程执行

**适用于**：
- 小到中型文档集（< 1000 个文件）
- 单文件 < 10MB
- 交互式工作流

### 未来优化

在需要时：
1. **并行处理**：并发处理多个文件
2. **流式处理**：处理大文件无需完全加载
3. **增量更新**：仅重新处理变更的文件
4. **规则缓存**：缓存编译后的正则表达式模式

### 内存使用

当前内存概况：
- 每个文件完全加载到内存
- 为解析创建 AST
- 每个任务加载一次规则

预期使用量：典型任务约 100MB

## 错误处理策略

### 优雅降级

```
文件处理错误 → 记录错误 → 跳过文件 → 继续
规则加载错误 → 使用默认规则 → 警告用户
日志写入错误 → 控制台回退 → 继续
```

### 错误恢复

- 出错时保留任务目录
- 部分结果可用
- 日志显示成功内容
- 用户可修复问题并重试

## 配置理念

### 为什么使用 YAML？

- 人类可读可编辑
- 支持注释作为文档
- 结构化但灵活
- 广泛的工具支持

### 为什么分离文件？

- `default-rules.yaml` - 版本控制，社区维护
- `custom-rules.yaml` - 私密，组织特定
- `requirement.yaml` - 按任务，用户可编辑

分离确保：
- 轻松更新默认规则
- 自定义规则的隐私
- 任务可重现性

## AI 代理设计

### 角色分离

每个代理都有专注的角色：

1. **规划者**：用户交互，需求生成
2. **执行者**：规则应用，文档处理
3. **审核者**：对比，迭代，最终确认

**优势**：
- 职责清晰
- 更易维护
- 更好的用户体验
- 可预测的工作流

### 基于技能的方法

技能提供分步说明：
- 一致的执行
- 可维护的工作流
- 易于更新
- 自文档化

## 测试策略

### 当前测试

手动测试包括：
- 示例文档
- 各种规则配置
- sample-input.md 中的边界情况

### 未来测试

- 每个模块的单元测试
- 完整工作流的集成测试
- 规则变更的回归测试
- 性能基准测试

## 部署

### 当前部署

本地执行：
- 用户本地安装
- AI 代理在 Cursor 中运行
- 所有数据保持本地

### 未来部署选项

- NPM 包用于 CLI 使用
- Docker 容器用于隔离
- 云服务用于团队共享
- GitHub Action 用于自动化脱敏

## 监控与可观测性

### 当前可观测性

- 包含统计信息的执行日志
- 规则命中计数
- 处理时间跟踪
- 错误和警告日志

### 未来增强

- 指标仪表板
- 规则有效性分析
- 处理时间趋势
- 错误率监控

## 决策日志

### 为什么选择 TypeScript？

- 强类型防止错误
- 优秀的 IDE 支持
- 现代的 async/await
- 庞大的生态系统

### 为什么使用 Remark 处理 Markdown？

- 基于 AST 的处理保留结构
- 可扩展的插件系统
- 活跃的维护
- 标准合规

### 为什么配置使用 YAML？

- 比 JSON 更易读
- 支持注释
- 比 XML 更简洁
- DevOps 工具的标准

### 为什么采用预览优先的工作流？

- 用户保持控制
- 防止意外数据丢失
- 允许迭代优化
- 建立对工具的信任

## 迁移路径

对于未来的破坏性变更：

1. 版本化需求文档 schema
2. 支持多个 schema 版本
3. 提供迁移工具
4. 记录迁移过程

## 相关资源

- [docs/technical/OPENSPEC.md](docs/technical/OPENSPEC.md) - 技术规范
- [.cursor/AGENTS.md](.cursor/AGENTS.md) - 代理定义
- [.cursor/AI_README.md](.cursor/AI_README.md) - AI 快速参考
- [.skills/](.skills/) - 详细工作流
- [README.md](README.md) - 用户文档
- [docs/project/PROJECT_STATUS.md](docs/project/PROJECT_STATUS.md) - 项目状态
