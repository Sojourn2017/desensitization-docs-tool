# OpenSpec Validation

## Purpose

验证 Skills 命名规范、Skill 文件完整性和规则文件格式，确保 AI 配置与规则定义符合项目标准。

## Requirements

### Requirement: Skill 命名规范验证
系统必须验证所有 Skill 的命名符合规范。

#### Scenario: 现有 Skills 命名规范化
- **WHEN** 验证现有 Skills
- **THEN** 必须确保目录名与 SKILL.md 的 name 一致：
  - `desensitize-documents/` 对应 `name: desensitize-documents`
  - `review-desensitized-documents/` 对应 `name: review-desensitized-documents`

#### Scenario: 新增 Skills 命名规范
- **WHEN** 验证新增 Skills
- **THEN** 必须确保：
  - 目录名与 SKILL.md 中的 name 字段一致
  - 项目自定义 Skill 以 `desensitization-docs-tool-` 为前缀
  - 所有新 Skill 源文件存在：
    - `ai-config/skills/desensitization-docs-tool-ai-assisted/SKILL.md`
    - `ai-config/skills/desensitization-docs-tool-comparison/SKILL.md`
    - `ai-config/skills/desensitization-docs-tool-rule-optimization/SKILL.md`

#### Scenario: 初始化脚本路径一致性
- **WHEN** 验证 `scripts/init-ai.ts`
- **THEN** 必须确保所有复制路径使用规范化后的目录名

### Requirement: Skill 文件验证
系统必须验证 AI 辅助 Skill 文件的完整性和格式。

#### Scenario: Skill 内容验证
- **WHEN** 验证 SKILL.md 文件
- **THEN** 必须包含有效的 YAML front matter 和 name 字段

#### Scenario: Skill 内容完整性
- **WHEN** 验证 Skill 文件
- **THEN** 必须检查包含：工作流定义、步骤说明、示例对话

#### Scenario: Markdown 格式验证
- **WHEN** Skill 文件被创建或修改
- **THEN** 必须验证为有效的 Markdown 格式

### Requirement: 规则文件增强验证
系统必须验证优化后的规则文件格式。

#### Scenario: AI 元数据验证
- **WHEN** 规则包含 ai_hints 字段
- **THEN** 必须验证字段格式：context_keywords（数组）、false_positive_indicators（数组）

#### Scenario: 示例验证
- **WHEN** 规则包含 examples 字段
- **THEN** 必须验证包含 positive 和 negative 示例

#### Scenario: 向后兼容性
- **WHEN** 验证规则文件
- **THEN** ai_hints 和 examples 字段必须为可选，不影响现有规则
