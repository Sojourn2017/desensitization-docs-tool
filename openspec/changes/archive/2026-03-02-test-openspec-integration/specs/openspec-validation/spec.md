## ADDED Requirements

### Requirement: OpenSpec CLI 命令可执行
系统必须能够通过 npx 成功执行 OpenSpec CLI 命令，包括创建变更、获取状态、生成指令等核心功能。

#### Scenario: 创建新变更
- **WHEN** 执行 `npx openspec new change <name>` 命令
- **THEN** 系统应在 `openspec/changes/<name>/` 目录下创建变更结构
- **AND** 创建 `.openspec.yaml` 配置文件

#### Scenario: 获取变更状态
- **WHEN** 执行 `npx openspec status --change <name> --json` 命令
- **THEN** 系统应返回有效的 JSON 格式状态信息
- **AND** JSON 包含 `artifacts` 数组和 `applyRequires` 字段

#### Scenario: 生成工件指令
- **WHEN** 执行 `npx openspec instructions <artifact-id> --change <name> --json` 命令
- **THEN** 系统应返回工件的创建指令 JSON
- **AND** JSON 包含 `template`、`instruction`、`outputPath` 和 `dependencies` 字段

### Requirement: 工件依赖关系正确追踪
系统必须正确管理工件之间的依赖关系，确保工件按正确顺序生成，依赖未满足时阻止创建。

#### Scenario: 初始状态仅 proposal 可创建
- **WHEN** 新创建一个变更
- **THEN** proposal 工件状态应为 "ready"
- **AND** 其他工件状态应为 "blocked" 并列出缺失依赖

#### Scenario: 依赖满足后工件变为可创建
- **WHEN** proposal 工件创建完成
- **THEN** design 和 specs 工件状态应变为 "ready"
- **AND** tasks 工件仍应保持 "blocked" 状态

#### Scenario: 所有依赖满足后 tasks 可创建
- **WHEN** design 和 specs 工件都创建完成
- **THEN** tasks 工件状态应变为 "ready"
- **AND** 变更可进入实施阶段

### Requirement: 工件模板和指令可解析
AI 代理必须能够正确解析 OpenSpec 返回的工件模板和创建指令，并按要求生成符合规范的工件文件。

#### Scenario: 解析 proposal 模板
- **WHEN** AI 获取 proposal 工件的指令
- **THEN** AI 应能识别模板中的各个部分（Why、What Changes、Capabilities、Impact）
- **AND** AI 应能根据用户需求填充各部分内容

#### Scenario: 解析 specs 模板
- **WHEN** AI 获取 specs 工件的指令
- **THEN** AI 应能正确使用四个井号标记场景（`#### Scenario:`）
- **AND** AI 应能为每个需求创建至少一个场景

#### Scenario: 理解工件间引用
- **WHEN** AI 创建依赖其他工件的新工件
- **THEN** AI 应先读取依赖工件的内容
- **AND** AI 应基于依赖工件内容生成新工件

### Requirement: 工作流状态正确反馈
系统必须准确反馈工作流的完成状态，明确指示何时可以进入实施阶段。

#### Scenario: 工件未完成时不可实施
- **WHEN** tasks 工件尚未创建
- **THEN** 变更的 `isComplete` 字段应为 false
- **AND** 状态信息应指示缺失的工件

#### Scenario: 必需工件完成后可实施
- **WHEN** `applyRequires` 中列出的所有工件都已完成
- **THEN** 变更的 `isComplete` 字段应为 true
- **AND** 系统应允许执行实施操作

#### Scenario: 工件创建成功确认
- **WHEN** 工件文件被写入正确路径
- **THEN** 下次获取状态时该工件应显示为 "done"
- **AND** 依赖该工件的其他工件应解除阻塞
