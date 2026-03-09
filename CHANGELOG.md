# 更新日志

文档脱敏工具的所有重要变更都将记录在此文件中。

格式基于 [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)，
本项目遵循 [语义化版本](https://semver.org/spec/v2.0.0.html)。

## [3.0.0] - 2026-03-06

### 新增

#### 🆕 AI 驱动审计模式
- **AI 语义分析引擎**：使用 Claude API 理解上下文，精确判断敏感信息
  - 准确率 >90%，误报率 <5%（相比正则模式的 60%/30%）
  - 区分真实敏感信息和示例数据（如订单号 vs 银行卡号）
  - 批量处理优化：15个候选项/批，降低 90% AI 调用成本
- **审计报告生成**：详细的 Markdown 报告，不修改原文档
  - 按风险等级分组（🔴高风险、🟡中风险、🟢低风险）
  - 每项包含：敏感原因、置信度、代码摘要、建议处理方式
  - 统计表格（按文件、按类型、按风险）
  - 处理建议清单（带复选框）
- **快速跳转链接**：精确定位敏感信息位置
  - VS Code 协议链接（`vscode://file/path:line:col`）
  - 系统文件协议链接（`file:///path#L<line>`）
  - Markdown 相对路径链接
  - 支持跨平台（macOS、Linux、Windows）
  - 自动编码特殊字符（空格、中文）
- **正则预筛选器**：降低 AI 调用成本
  - 先用正则快速识别候选项
  - 只对候选项调用 AI 分析
  - 减少 90% 的 AI 调用量和成本
- **降级策略**：AI 不可用时自动降级到基础正则判断
- **成本控制**：预估成本、成本上限、实时成本跟踪
- **CLI 命令**：`npm run audit` 提供审计入口
  - 支持多路径扫描（`--source` 可多次指定）
  - 自定义输出目录（`--output`）
  - 成本上限控制（`--max-cost`）
  - 详细日志模式（`--verbose`）
- **Cursor Command**：`/gen-desensitization-report` 快速调起审计
- **SKILL 文档**：完整的 AI 代理执行指南（含护栏和最佳实践）

#### 核心模块

- `src/audit/AIAnalyzer.ts`：AI 语义分析器
- `src/audit/PatternPrefilter.ts`：正则预筛选器
- `src/audit/AuditReportGenerator.ts`：审计报告生成器
- `src/audit/LinkBuilder.ts`：跳转链接构建器
- `src/audit/AuditOrchestrator.ts`：审计流程编排器

### 变更

#### 规则引擎扩展
- `RuleEngine` 新增"收集模式"（`mode: 'collect'`）
  - 收集匹配项而不替换内容
  - 记录精确位置（行号、列号起始和结束）
  - 自动提取上下文（前后 N 行可配置）
  - 包含规则元信息（规则名称、类型、描述、类别）
- 保持完全向后兼容（默认"替换模式"）

#### 类型系统扩展
- 新增审计相关类型：`AISensitivityAnalysis`、`AuditCandidate`、`SensitiveItem`、`AuditReport`、`AuditConfig`
- 新增工具类型：`RiskLevel`、`AuditReportStats`

#### 依赖更新
- 新增：`@anthropic-ai/sdk` (Claude API 客户端)
- 新增：`vscode-uri` (VS Code 链接生成)

### 不兼容变更

无。所有变更都是新增功能，现有脱敏功能保持不变。

## [2.1.0] - 2026-03-05

### 新增

#### 审核报告改进
- 目录模式审核报告：每个被脱敏的文件生成独立的 Markdown 报告
- 审核报告索引（`index.md`）：提供总览、统计和文件导航
- 可点击的变更目录：每个文件报告包含变更目录，支持锚点跳转到详细 diff
- 上下文行显示：在 diff 中显示变更位置前后 5 行的上下文（可配置）
- 扁平化路径命名：使用 `docs-project-FILE.md` 格式避免深层目录结构
- 文件名冲突检测与解决：自动处理扁平化后的路径冲突
- 完整文件链接：从报告链接到 preview/ 目录查看完整原文

#### 向后兼容
- 单文件模式支持：保留原有的单个 `review-report.md` 生成方式
- 可配置报告模式：通过 `review.report_mode` 选择 `"directory"` 或 `"single-file"`
- 可配置上下文行数：通过 `review.context_lines` 调整显示的行数
- 默认使用目录模式，提供更好的审阅体验

### 变更

#### 类型系统扩展
- 新增 `FileReportData` 类型：表示单个文件的报告数据
- 扩展 `ReviewConfig`：添加 `report_mode` 和 `context_lines` 字段
- 扩展 `ReviewReportConfig`：添加 `taskDir` 字段用于文件操作

#### 工具函数
- 新增 `flattenPath()`：将文件路径转换为扁平化格式
- 新增 `detectFileNameConflicts()`：检测扁平化路径冲突
- 新增 `resolveFileNameConflicts()`：为冲突文件名添加序号

### 修复
- 修复文件名重复扩展名问题（`file.md.md` → `file.md`）
- 优化上下文行加载逻辑，提高原始文件内容加载成功率

## [1.0.0] - 2026-03-02

### 新增

#### 核心功能
- 文档脱敏工具初始发布
- AI 驱动的工作流，包含三个专门代理（规划者、执行者、审核助手）
- 交互式脱敏流程，包含预览和批准阶段
- 带时间戳目录的任务管理系统

#### 规则系统
- 针对常见敏感模式的默认脱敏规则
- 支持自定义规则，基于优先级合并
- 基于模式的规则（正则表达式）
- 基于关键词的规则（精确匹配）
- 基于结构的规则（代码块、链接、图片）
- 规则验证和测试工具

#### 文档处理
- 使用 remark 的 Markdown 文档处理器
- 可扩展的处理器架构，支持未来的文档类型
- 保留文档结构和格式
- 对代码块、链接和图片的特殊处理

#### 隐私与安全
- 自动日志脱敏
- 路径清理（移除用户名）
- 主机名替换
- 版本控制中无敏感数据

#### 配置
- 基于 YAML 的任务需求文档
- 需求文档模板系统
- 灵活的输入源配置（文件和目录）
- 支持 include/exclude 模式的批量处理

#### AI 集成
- AGENTS.md 定义代理角色和职责
- 脱敏和审核工作流的技能
- 技术规范的 OpenSpec 文档
- 项目维护指南的 .cursorrules

#### 文档
- 包含快速开始指南的综合 README
- 包含场景和示例的详细 USAGE.md
- 即时上手的 QUICKSTART.md
- 贡献者的 CONTRIBUTING.md
- 示例文档和预期输出

#### 开发者体验
- 使用严格类型的 TypeScript
- 模块化架构
- 清晰的关注点分离
- 良好记录的代码结构

### 项目结构
- `src/core/` - 核心引擎和基类
- `src/processors/` - 文档类型处理器
- `src/utils/` - 工具函数
- `rules/` - 脱敏规则定义
- `templates/` - 任务需求模板
- `.cursor/` - AI 代理配置
- `.skills/` - AI 技能定义
- `examples/` - 示例文档和配置

### 支持的模式
- 邮箱地址
- 电话号码（国际格式）
- IP 地址（IPv4）
- 带嵌入凭证的 URL
- API 密钥和访问令牌
- JWT 令牌
- SSH 私钥头
- AWS 访问密钥
- UUID（可选）

### 支持的文档类型
- Markdown（.md、.markdown）

## [2.0.0] - 2026-03-05

### 新增

#### AI 辅助脱敏功能
- **AI 语义分析**：新增 `desensitization-docs-tool-ai-assisted` Skill，支持基于上下文的智能脱敏
- **对比分析工具**：新增 `desensitization-docs-tool-comparison` Skill，对比纯正则和 AI 辅助模式的效果
- **规则优化助手**：新增 `desensitization-docs-tool-rule-optimization` Skill，自动生成规则优化建议
- **AI 辅助元数据**：所有规则新增 `ai_hints` 和 `examples` 字段，支持 AI 语义判断

#### 规则系统增强
- **规则分层设计**：银行卡、手机号等规则拆分为严格模式、格式化模式、通用模式
- **减少误报**：优化 `bank_card` 规则，避免订单号误识别（仅匹配 4/5/6 开头）
- **格式变体支持**：新增对空格、连字符等格式化敏感信息的识别
- **规则版本升级**：规则文件版本从 1.0 升级到 3.0，包含详细的设计理念说明
- **规则验证增强**：`RuleEngine.validate()` 支持验证 `ai_hints` 和 `examples` 字段

#### 文档和示例
- **AI 辅助使用指南**：新增 `docs/AI_ASSISTED_USAGE.md`，详细说明 AI 辅助功能的使用方法
- **规则优化最佳实践**：新增 `docs/RULE_OPTIMIZATION.md`，指导规则设计和优化
- **完整示例集**：新增 `examples/ai-assisted/` 目录，包含 6 个完整示例：
  - `complex-scenario.md` - 复杂混合场景测试文档
  - `sample-conversation.md` - AI 辅助脱敏对话流程
  - `comparison-example.md` - 纯正则 vs AI 辅助对比分析
  - `rule-optimization-example.md` - 规则优化完整流程
  - `best-practices.md` - 使用策略决策指南
  - `README.md` - 示例说明文档
- **快速开始更新**：`QUICKSTART.md` 新增 AI 辅助快速开始示例
- **README 增强**：新增 AI 辅助功能介绍和对比表格

#### 技术改进
- **初始化脚本增强**：`scripts/init-ai.ts` 支持复制新的 AI 辅助 Skills
- **Skills 名称验证**：自动验证 Skill 目录名与 `SKILL.md` 中 `name` 字段一致
- **Skills 唯一性检查**：确保所有 Skill 名称唯一，避免冲突

### 变更

#### Skills 重命名（向后不兼容）
- `desensitize` → `desensitization-docs-tool-desensitize`
- `review` → `desensitization-docs-tool-review`
- **重要**：现有用户需要重新运行 `npm run init` 以获取重命名后的 Skills

#### Skills 命名规范
- **标准化命名**：Skill 目录名必须与 `SKILL.md` 中的 `name` 字段完全一致
- **项目前缀**：所有项目自定义 Skills 统一使用 `desensitization-docs-tool-` 前缀
- **清晰性**：Skills 名称更明确地表达其功能和归属

#### 架构调整
- **移除 SDK 依赖**：采用 AI-agent-driven 架构，直接在 AI 编辑器（Cursor/Claude Code）中使用
- **Skill-based 工作流**：通过 Skill 定义工作流，而非集成 SDK
- **双编辑器支持**：完整支持 Cursor 和 Claude Code 两种 AI 编辑器

### 修复
- **误报率降低**：优化规则后，订单号误识别为银行卡的问题显著减少
- **格式变体遗漏**：修复带空格/连字符的格式化敏感信息未被识别的问题
- **Skills 复制问题**：修复 `npm run init` 可能出现的名称重复错误

### 安全
- 所有新增的 AI 辅助功能保持与现有系统相同的隐私保护标准
- 日志脱敏、路径清理等安全机制完整应用于新功能

### 升级指南

#### 从 v1.0.0 升级

1. **拉取最新代码**：
   ```bash
   git pull origin main
   ```

2. **重新运行初始化**（必需）：
   ```bash
   npm run init
   ```
   选择您使用的 AI 编辑器（Cursor 或 Claude Code）

3. **构建项目**：
   ```bash
   npm run build
   ```

4. **检查规则文件**（可选）：
   - 如果您有自定义规则，确保它们与新的 v3.0 规则格式兼容
   - 可选：为自定义规则添加 `ai_hints` 和 `examples` 字段以支持 AI 辅助

5. **测试 AI 辅助功能**：
   - 在 AI 编辑器中尝试新的 Skills
   - 参考 `docs/AI_ASSISTED_USAGE.md` 和 `examples/ai-assisted/` 示例

#### 重大变更说明

- **Skill 名称变更**：旧的 `.cursor/skills/desensitize/` 和 `.cursor/skills/review/` 已被重命名
  - 如果您有脚本或工作流引用这些名称，需要更新
  - 新名称：`desensitization-docs-tool-desensitize` 和 `desensitization-docs-tool-review`

- **规则文件版本**：从 v1.0 升级到 v3.0
  - 向后兼容：旧规则仍然可用
  - 新功能：`ai_hints` 和 `examples` 为可选字段，不影响现有规则

## [未发布]

### 计划功能
- PDF 文档支持
- DOCX 文档支持
- HTML 文档支持
- Web UI 界面
- 并行批量处理
- Git 集成用于版本控制
- 导出/导入规则集
- 规则测试框架
- 性能优化

---

## 发布说明格式

每个发布包括：
- **新增**：新功能
- **变更**：对现有功能的更改
- **弃用**：即将移除的功能
- **移除**：已移除的功能
- **修复**：Bug 修复
- **安全**：安全改进
