# 贡献指南

本项目主要由 AI 代理维护，但也欢迎人类贡献者！

## 规范管理流程（OpenSpec）

本项目使用 [OpenSpec](https://openspec.dev/) 管理需求和架构变更。在开始编码前，请先创建规范：

### 快速流程

```bash
# 1. 创建变更和提议
/opsx:propose "你的功能描述"
# 或使用 CLI：npx openspec new change "feature-name"

# 2. AI 自动生成完整的工件
# - proposal.md（为什么）
# - design.md（如何）
# - specs/（功能规范）
# - tasks.md（实施任务）

# 3. 在 openspec/changes/[name]/ 中审核并完善工件

# 4. 按规范实现功能
/opsx:apply

# 5. 完成后归档
/opsx:archive
```

详见 [docs/OPENSPEC_QUICKSTART.md](docs/OPENSPEC_QUICKSTART.md) 和 [docs/OPENSPEC_INTEGRATION.md](docs/OPENSPEC_INTEGRATION.md) 了解详情。

## 面向 AI 代理

### 做出更改之前

1. 从 `.skills/` 阅读相关技能
2. 理解 `.cursor/AGENTS.md` 中的当前代理角色
3. 检查 `docs/technical/OPENSPEC.md` 了解技术规范
4. 审查现有代码结构

### 实现功能时

1. 遵循可扩展性模式
2. 更新相关文档
3. 如果引入新功能则添加示例
4. 在声明完成前用 examples/ 测试

### 修复 Bug 时

1. 理解问题上下文
2. 定位根本原因
3. 修复而不破坏现有功能
4. 用示例文档测试
5. 如果错误处理变更则更新日志

## 面向人类贡献者

### 开始

1. Fork 仓库
2. 安装依赖：`npm install`
3. 构建项目：`npm run build`
4. 阅读 [ARCHITECTURE.md](ARCHITECTURE.md) 和 [docs/technical/OPENSPEC.md](docs/technical/OPENSPEC.md) 理解架构

### 开发工作流

1. 创建功能分支
2. 进行更改
3. 用示例测试：处理 `examples/sample-input.md`
4. 验证日志已脱敏
5. 更新文档
6. 提交 pull request

### 代码规范

- 使用严格模式的 TypeScript
- 遵循现有代码风格
- 为所有公共 API 添加类型
- 用注释记录复杂逻辑
- 使用描述性的变量名

### 测试您的更改

1. 运行示例任务：
   ```bash
   npm run build
   # 然后使用 AI 执行 examples/sample-requirement.yaml
   ```

2. 验证：
   - 所有敏感信息已脱敏
   - 日志不包含敏感数据
   - 文档结构已保留
   - execution.log 中无错误

### 文档

添加功能时，更新：
- README.md - 面向用户的文档
- docs/technical/OPENSPEC.md - 技术规范
- USAGE.md - 使用示例
- .skills/ 中的相关技能

### Pull Request 指南

**标题**：清晰简洁的描述

**描述应包括**：
- 解决了什么问题？
- 做了哪些更改？
- 如何测试这些更改？
- 有破坏性变更吗？

**示例**：

```markdown
## 添加 PDF 支持

添加了脱敏 PDF 文档的能力。

### 更改
- 在 src/processors/ 中新增 PdfProcessor
- 添加了 pdf-parse 依赖
- 更新了 README 中的 PDF 示例

### 测试
- 用 examples/sample.pdf 测试
- 验证文本提取和脱敏
- 确认日志清洁

### 破坏性变更
无
```

## 欢迎的贡献类型

### 高优先级

- 新的文档类型处理器
- 额外的默认脱敏规则
- 性能改进
- Bug 修复
- 文档改进

### 中优先级

- 新的规则类型
- CLI 增强
- 更好的错误消息
- 更多示例

### 未来增强

- Web UI 界面
- 并行处理
- AI 建议的规则
- 与版本控制集成
- 支持更多语言

## 代码审查流程

所有贡献将被审查：
1. **安全性**：无敏感数据泄露
2. **隐私**：日志正确脱敏
3. **质量**：代码遵循项目标准
4. **兼容性**：与现有任务兼容
5. **文档**：更改已记录

## 有疑问？

- 查看 [USAGE.md](USAGE.md) 了解使用问题
- 查看 [docs/technical/OPENSPEC.md](docs/technical/OPENSPEC.md) 了解技术问题
- 查看 [docs/project/PROJECT_STATUS.md](docs/project/PROJECT_STATUS.md) 了解当前状态
- 为 Bug 或功能请求开启 issue
- 向 AI 代理询问工作流说明

## 致谢

贡献者将在以下位置获得认可：
- CONTRIBUTORS.md（待创建）
- 发布说明
- 相关文档

感谢您为使文档脱敏更简单、更安全做出贡献！
