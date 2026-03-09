## Why

验证 OpenSpec 工作流在脱敏文档工具项目中的集成是否正常运作。这是首次使用 OpenSpec 提案-设计-实施流程，需要确保所有环节（提案创建、工件生成、任务追踪）都能顺利执行。

## What Changes

- 通过创建一个完整的测试变更来验证 OpenSpec CLI 工具的功能
- 测试工件生成流程（proposal → design → specs → tasks）
- 验证 AI 代理与 OpenSpec 工作流的集成
- 为未来真实的功能开发建立工作流模板

## Capabilities

### New Capabilities
- `openspec-validation`: 验证 OpenSpec 工作流集成，包括变更创建、工件生成、依赖追踪和状态管理功能

### Modified Capabilities
<!-- 无需修改现有能力 -->

## Impact

- 影响范围：仅限于 OpenSpec 测试和验证
- 新增文件：在 `openspec/changes/test-openspec-integration/` 下创建测试工件
- 无代码变更：此变更仅用于验证工作流，不涉及实际代码修改
- 文档更新：可能产生 OpenSpec 使用示例和最佳实践文档
