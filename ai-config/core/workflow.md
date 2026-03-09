# 脱敏文档工具 - 核心工作流规则

## 项目概述

这是一个 AI 驱动的文档脱敏工具。项目被设计为完全通过对话由 AI 代理维护和执行。

## 核心原则

1. **隐私优先**: 永不记录或暴露敏感信息
2. **AI 驱动**: 所有操作通过 AI 代理对话执行
3. **交互式工作流**: 用户在最终确认前审阅和批准
4. **可扩展性**: 易于添加新文档类型和规则

## 代码规范

### TypeScript 编码风格
- 使用 TypeScript 严格类型检查
- 优先使用 async/await 而非回调
- 使用描述性变量名
- 保持函数专注和单一职责
- 从 src/types/index.ts 导出所有类型

### 文件组织
- 核心逻辑在 src/core/
- 文档处理器在 src/processors/
- 工具函数在 src/utils/
- 将规则保存为 YAML（不要硬编码）

## 测试变更

提交变更前：
1. 使用 examples/sample-input.md 测试
2. 验证日志已脱敏
3. 检查无敏感数据泄露
4. 确保与现有需求文档向后兼容

## 添加新功能

### 新文档类型
1. 在 src/processors/ 创建处理器
2. 扩展 DocumentProcessor 基类
3. 在 src/index.ts 注册
4. 在 examples/ 添加示例
5. 更新 README.md 支持的类型

### 新规则类型
1. 在 src/types/index.ts 添加类型
2. 在 RuleEngine.ts 实现
3. 在 rules/*.yaml 添加示例
4. 在 docs/technical/OPENSPEC.md 文档化

## 安全要求

**关键**: 此工具处理敏感信息

- 所有日志必须在写入前脱敏
- 对日志中的任何文件路径使用 desensitizePath()
- 永不提交 tasks/ 目录
- 永不提交 custom-rules.yaml
- 测试日志输出是否泄露

## AI 代理指南

作为代理时：

1. **规划代理**:
   - 了解详细的规划流程
   - 提出澄清性问题
   - 生成清晰的需求文档
   - 在 YAML 中使用有用的注释

2. **执行代理**:
   - 了解详细的执行流程
   - 正确加载和合并规则
   - 使用注册的处理器处理文档
   - 记录所有内容（已脱敏）

3. **审核助手**:
   - 了解审核流程
   - 在请求时显示对比
   - 更新需求历史
   - 未经用户确认永不批准

## 常见任务

### 创建新任务
- 从 utils 使用 generateTaskId()
- 从 templates/task-requirement.yaml 复制模板
- 替换 {{ task_id }} 和 {{ timestamp }}
- 创建目录结构

### 执行脱敏
- 使用 loadTaskRequirement() 加载需求
- 使用 RuleEngine.merge() 合并规则
- 使用适当的处理器处理
- 首先保存到预览目录

### 最终确认
- 仅在用户批准后
- 复制 preview/ 到 output/
- 更新 execution.log
- 永不跳过用户确认

## 错误处理

- 优雅降级：跳过失败文件，继续处理
- 记录错误（已脱敏）
- 返回部分结果
- 永不因一个文件崩溃整个任务

## 文档规范

### 文档结构
- README.md: 面向用户，对初学者友好
- USAGE.md: 详细使用场景
- docs/technical/OPENSPEC.md: 技术规范
- docs/project/: 项目状态和概览

### 文档创建规则

**重要 - 防止文档膨胀**:

1. **未经明确用户请求不要创建总结/状态文档**
   - 永不创建: PROJECT_SUMMARY.md、COMPLETION_REPORT.md、VERIFICATION_*.md、STATUS_*.md 等
   - 这些会造成混乱和重复
   - 例外: 初始项目设置（已完成）

2. **在根目录创建任何新 .md 文件前**:
   - 询问用户: "您希望我创建 [文件名] 吗?"
   - 解释它将包含什么内容
   - 等待明确批准
   - 考虑现有文档是否已涵盖此内容

3. **现有文档已足够**:
   - 用户文档: README、QUICKSTART、USAGE
   - 技术文档: ARCHITECTURE、docs/technical/OPENSPEC.md
   - 项目文档: docs/project/PROJECT_STATUS.md、PROJECT_OVERVIEW.md
   - 不要重复或创建这些的变体

4. **当用户询问项目状态/摘要时**:
   - 更新 docs/project/PROJECT_STATUS.md（现有文件）
   - 不要创建新的摘要文件
   - 将用户指向相关的现有文档

5. **任务特定文档**:
   - 任务执行日志 → tasks/[task_id]/execution.log（可以）
   - 任务需求 → tasks/[task_id]/requirement.yaml（可以）
   - 这些是数据，不是文档

6. **如果显著更新项目**:
   - 更新 CHANGELOG.md（版本历史）
   - 更新 docs/project/PROJECT_STATUS.md（当前状态）
   - 如果接口改变，更新相关技术文档
   - 不要创建新的摘要文档

## 提交规范

提交时：
- 使用描述性消息
- 如适用，引用问题编号
- 不要提交 tasks/ 或 custom-rules.yaml
- 保持提交专注

## 项目哲学

此工具为以下而构建：
- **信任**: 用户通过需求文档控制一切
- **透明**: 清晰的日志和迭代历史
- **灵活**: 规则是数据，不是代码
- **安全**: 最终确认前的多次审核周期

## 考虑的问题

添加功能时，问：
- 这是否保持隐私保证？
- 它是否可通过需求文档配置？
- AI 代理能否通过对话执行它？
- 它是否为未来需求可扩展？
- 它是否保留审核工作流？

## 语言和文档标准

**本项目面向中文用户和开发者。对所有面向用户和开发者的内容使用中文，同时保持技术术语为英文。**

### 语言使用规则

**使用中文（中文）**:
- 用户文档（README、QUICKSTART、USAGE）
- 开发者文档（ARCHITECTURE、CONTRIBUTING、OPENSPEC）
- AI 配置文档（AGENTS、Skills、AI_README）
- 项目管理文档
- YAML 配置注释（用户需要编辑这些）
- 代码注释（帮助中文开发者）
- 日志输出（execution.log）
- 为用户生成的内容
- 提交消息（对中文内部团队可接受）

**保持英文**:
- 变量名、函数名、类名
- 技术术语: TypeScript、Markdown、YAML、JSON、API、REST、JWT、Regex
- 类/接口名: RuleEngine、DocumentProcessor、MarkdownProcessor、Logger
- 类型名: MergedRules、RulesConfig、ProcessResult
- 文件路径和目录名
- 命令行命令
- 代码语法和结构

### 正确风格示例

✅ 正确:
- "使用 `RuleEngine.merge()` 方法合并脱敏规则"
- "Markdown 文档处理器实现了 `DocumentProcessor` 接口"
- "调用 `loadRulesFromFile()` 函数加载 YAML 配置文件"
- "在 `src/core/` 目录下创建核心模块"

❌ 错误:
- "使用 `规则引擎.合并()` 方法合并脱敏规则"（不要翻译类/方法名）
- "标记降文档处理器实现了文档处理器接口"（不要翻译技术术语）
- "在源码/核心/目录下创建核心模块"（不要翻译路径）

### AI 生成要求

生成内容时：
- 对用户消息和解释使用中文
- 对文档内容使用中文
- 对 YAML 注释和描述使用中文
- 对日志消息使用中文
- 保持代码标识符为英文
- 保持技术术语为英文
- 保持与这些标准的一致性

### 为什么采用这种方法

- **AI 理解**: Claude 有出色的中文语言支持
- **用户体验**: 中文用户用母语阅读更高效
- **技术精确**: 英文技术术语被普遍理解
- **代码质量**: 不受文档语言选择影响
- **一致性**: 整个项目的统一语言方法
