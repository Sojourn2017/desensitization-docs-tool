# Rule Optimization

## Purpose

支持正则规则的持续优化，减少误报、提高识别率，并提供 AI 友好的元数据和规则优化建议能力。

## Requirements

### Requirement: 正则规则优化
系统必须优化现有正则规则以减少误报和提高识别率。

#### Scenario: 银行卡规则优化
- **WHEN** 更新 bank_card 规则
- **THEN** 必须使用更严格的模式（如以4/5/6开头）以减少订单号误报

#### Scenario: 格式化变体规则
- **WHEN** 添加新的银行卡规则
- **THEN** 必须支持格式化变体（带空格、连字符的卡号）

#### Scenario: 规则注释增强
- **WHEN** 优化任何规则
- **THEN** 必须添加详细的描述、示例和误报说明

### Requirement: AI 友好元数据
规则文件必须包含 AI 友好的元数据以辅助判断。

#### Scenario: 上下文关键词
- **WHEN** 定义规则的 ai_hints
- **THEN** 必须列出有助于识别的上下文关键词（如"卡号"、"银行卡"）

#### Scenario: 误报指示器
- **WHEN** 定义规则的 ai_hints
- **THEN** 必须列出常见误报的上下文标记（如"订单"、"商品ID"）

#### Scenario: 正负样本示例
- **WHEN** 定义规则
- **THEN** 必须提供正样本（应该匹配）和负样本（不应该匹配）示例

### Requirement: 规则优化建议 Skill
系统必须提供 Skill 指导 AI 生成规则优化建议。

#### Scenario: 模式发现
- **WHEN** AI 辅助脱敏发现正则遗漏的模式
- **THEN** AI 必须收集这些案例并分析共同特征

#### Scenario: 规则生成建议
- **WHEN** AI 识别到重复的遗漏模式（5次以上）
- **THEN** AI 必须生成新的正则规则建议，包括模式、描述、示例

#### Scenario: 规则测试
- **WHEN** AI 生成规则建议
- **THEN** 必须提供测试用例验证规则的准确性

#### Scenario: 建议记录
- **WHEN** 规则建议生成后
- **THEN** AI 必须将建议记录到文档中供用户审阅

### Requirement: 规则最佳实践文档
系统必须提供规则优化的最佳实践文档。

#### Scenario: 常见问题解决方案
- **WHEN** 创建 RULE_OPTIMIZATION.md
- **THEN** 必须包含常见误报场景及解决方案

#### Scenario: 规则编写指南
- **WHEN** 文档指导规则编写
- **THEN** 必须说明如何平衡准确度和召回率

#### Scenario: 测试方法
- **WHEN** 文档说明规则测试
- **THEN** 必须提供测试用例编写和验证方法

### Requirement: 规则版本管理
系统必须支持规则的渐进式优化。

#### Scenario: 向后兼容
- **WHEN** 优化现有规则
- **THEN** 必须保持向后兼容或提供迁移指南

#### Scenario: 规则注释
- **WHEN** 修改规则
- **THEN** 必须在注释中说明修改原因和影响

#### Scenario: 测试覆盖
- **WHEN** 添加新规则
- **THEN** 必须添加相应的测试用例到示例文件
