# AI Assisted Skill

## Purpose

定义 AI 辅助脱敏 Skill，引导 AI 代理执行语义分析、误报过滤和对比分析，支持高精度脱敏场景。

## Requirements

### Requirement: AI 辅助脱敏 Skill 定义
系统必须提供清晰的 AI 辅助脱敏 Skill，引导 AI 代理执行语义分析和误报过滤。

#### Scenario: Skill 源文件存在
- **WHEN** 开发者检查项目结构
- **THEN** 必须存在 `ai-config/skills/desensitization-docs-tool-ai-assisted/SKILL.md` 源文件

#### Scenario: 目录名与 name 一致
- **WHEN** 检查 Skill 配置
- **THEN** 目录名 `desensitization-docs-tool-ai-assisted` 必须与 SKILL.md 中的 `name` 字段一致

#### Scenario: 初始化后 Skill 可用
- **WHEN** 用户运行 `npm run init` 后
- **THEN** Skill 必须被复制到 `.cursor/skills/` 或 `.claude/skills/`（根据选择）

#### Scenario: 工作流完整定义
- **WHEN** AI 代理读取 Skill 文件
- **THEN** Skill 必须包含：触发条件、执行步骤、输出格式、示例对话

#### Scenario: 上下文分析指导
- **WHEN** Skill 指导 AI 分析匹配
- **THEN** 必须说明如何提取上下文、判断误报、评估置信度

### Requirement: 语义分析工作流
Skill 必须定义清晰的语义分析工作流程。

#### Scenario: 正则匹配分析
- **WHEN** 正则引擎返回匹配结果
- **THEN** AI 必须对每个匹配分析：周围上下文、是否为真实敏感信息、置信度评分

#### Scenario: 误报识别
- **WHEN** AI 分析匹配到的"订单号 1234567890123456"
- **THEN** AI 必须识别"订单号"关键词并判断为误报

#### Scenario: 格式变体识别
- **WHEN** 文档包含"6222 0212 3456 7890"（未被正则匹配）
- **THEN** AI 必须识别为银行卡的格式化变体并建议脱敏

#### Scenario: 置信度评分
- **WHEN** AI 完成分析
- **THEN** 每个判断必须附带置信度（高/中/低）和理由

### Requirement: 用户交互工作流
Skill 必须定义清晰的用户交互流程。

#### Scenario: 分析报告生成
- **WHEN** AI 完成语义分析
- **THEN** 必须生成结构化报告：确认脱敏的匹配、建议过滤的误报、新发现的敏感信息

#### Scenario: 用户确认环节
- **WHEN** 生成分析报告后
- **THEN** AI 必须等待用户确认后再执行脱敏

#### Scenario: 执行脱敏
- **WHEN** 用户确认分析结果
- **THEN** AI 必须调用正则引擎执行脱敏并生成日志

### Requirement: 对比分析 Skill
系统必须提供对比分析 Skill，帮助用户评估 AI 辅助的效果。

#### Scenario: 双模式处理
- **WHEN** 用户请求对比分析
- **THEN** AI 必须使用纯正则和 AI 辅助两种模式处理同一文档

#### Scenario: 差异报告
- **WHEN** 双模式处理完成
- **THEN** AI 必须生成对比报告：匹配数差异、误报差异、遗漏差异、准确度评估

#### Scenario: 决策建议
- **WHEN** 对比报告生成
- **THEN** AI 必须根据差异提供使用建议（何时用纯正则、何时用 AI 辅助）

### Requirement: Skill 可移植性
Skills 必须适用于不同的 AI 编辑器。

#### Scenario: 标准 Markdown 格式
- **WHEN** Skill 文件被创建
- **THEN** 必须使用标准 Markdown 格式，避免特定平台语法

#### Scenario: 清晰的步骤说明
- **WHEN** AI 代理读取 Skill
- **THEN** 每个步骤必须清晰、具体、可执行

#### Scenario: 示例和测试用例
- **WHEN** Skill 定义复杂逻辑
- **THEN** 必须提供示例对话和测试用例帮助 AI 理解

### Requirement: 错误处理指导
Skill 必须定义错误处理和边界情况。

#### Scenario: 无法判断的情况
- **WHEN** AI 无法确定某个匹配是否为敏感信息
- **THEN** Skill 必须指导采取保守策略（保留匹配）

#### Scenario: 工具调用失败
- **WHEN** 正则引擎调用失败
- **THEN** Skill 必须指导 AI 报告错误并提供解决建议

#### Scenario: 大型文档处理
- **WHEN** 文档过大导致分析耗时
- **THEN** Skill 必须指导 AI 分段处理并显示进度
