# OpenSpec 快速开始

本文档展示如何在文档脱敏工具中使用 OpenSpec。

> **验证状态**: ✅ 已通过完整工作流验证（2026-03-02）  
> **OpenSpec 版本**: @fission-ai/openspec v1.2.0  
> **Schema**: spec-driven

## 第一步：验证安装

OpenSpec 已经安装并配置好了。验证：

```bash
# 检查 OpenSpec 版本
npx openspec --version

# 查看帮助
npx openspec --help

# 查看现有变更
npx openspec list
```

## 第二步：使用 Slash Commands（推荐）

在 Cursor 中使用以下命令：

```
/opsx:propose "添加 PDF 文档支持"
/opsx:explore "查找 DocumentProcessor 相关代码"
/opsx:apply
/opsx:archive
```

**注意**: 
- `/opsx:propose` - 创建完整的提案（包含 proposal/design/specs/tasks）
- `/opsx:apply` - 执行 tasks.md 中的任务
- `/opsx:archive` - 归档完成的变更

## 第三步：使用 CLI 命令

如果不使用 slash commands，可以直接使用 CLI：

```bash
# 创建新变更
npx openspec new change "feature-name"

# 获取工件创建指令
npx openspec instructions proposal --change "feature-name" --json

# 查看变更状态
npx openspec status --change "feature-name"

# 获取实施指令
npx openspec instructions apply --change "feature-name" --json
```

## 示例工作流

### 场景：添加 PDF 文档支持

#### 1. 创建提案（Propose）

```bash
/opsx:propose "添加 PDF 文档支持"
```

AI 会自动创建完整的变更结构：
- **proposal.md**: 说明为什么需要这个功能
- **design.md**: 技术设计和架构决策
- **specs/**: 详细的功能规范（需求和测试场景）
- **tasks.md**: 实施任务清单

变更存储在：`openspec/changes/add-pdf-support/`

#### 2. 审核工件

打开生成的文件，查看和完善内容：

**proposal.md** 示例：
```markdown
## Why

当前工具只支持 Markdown 文档，用户需要处理 PDF 格式的技术文档。

## What Changes

- 添加 PDFProcessor 类处理 PDF 文档
- 支持文本提取和脱敏
- 支持 PDF 结构保持

## Capabilities

### New Capabilities
- `pdf-processing`: 处理 PDF 文档的脱敏能力

## Impact

- 新增依赖：pdf-parse
- 影响文件：src/processors/
```

**tasks.md** 示例：
```markdown
## 1. 依赖安装

- [ ] 1.1 添加 pdf-parse 到 package.json
- [ ] 1.2 安装依赖

## 2. 处理器实现

- [ ] 2.1 创建 PDFProcessor 类
- [ ] 2.2 实现文本提取逻辑
- [ ] 2.3 集成脱敏规则
```

#### 3. 检查状态

```bash
npx openspec status --change "add-pdf-support"
```

输出：
```
Change: add-pdf-support
Schema: spec-driven
Progress: 4/4 artifacts complete

[x] proposal
[x] design
[x] specs
[x] tasks

All artifacts complete!
```

#### 4. 执行实施（Apply）

```bash
/opsx:apply
```

AI 会：
1. 读取所有工件（proposal、design、specs、tasks）
2. 逐个执行 tasks.md 中的任务
3. 标记完成的任务（`- [ ]` → `- [x]`）
4. 实际修改代码文件

#### 5. 测试验证

```bash
npm run build
npm test
# 手动测试 PDF 处理功能
```

#### 6. 归档（Archive）

功能完成并测试通过后：

```bash
/opsx:archive
```

变更会被移动到 `openspec/changes/archive/`。

## 目录结构

OpenSpec v1.2.0 使用以下目录结构：

```
openspec/
├── changes/              # 当前活动的变更
│   ├── add-pdf-support/
│   │   ├── .openspec.yaml
│   │   ├── proposal.md
│   │   ├── design.md
│   │   ├── tasks.md
│   │   └── specs/
│   │       └── pdf-processing/
│   │           └── spec.md
│   ├── another-feature/
│   └── archive/          # 已完成的变更（归档子目录）
│       └── 2026-03-02-feature-name/
└── specs/                # 已归档的功能规范
```

浏览命令：

```bash
# 查看所有变更
npx openspec list

# 查看特定变更的状态
npx openspec status --change "add-pdf-support"

# 浏览变更目录
ls -la openspec/changes/
```

## 工件说明

每个变更包含 4 个核心工件：

### 1. proposal.md
- **目的**: 说明"为什么"需要这个变更
- **内容**: Why、What Changes、Capabilities、Impact
- **依赖**: 无
- **解锁**: design、specs

### 2. design.md
- **目的**: 说明"如何"实现这个变更
- **内容**: Context、Goals/Non-Goals、Decisions、Risks/Trade-offs
- **依赖**: proposal
- **解锁**: tasks

### 3. specs/
- **目的**: 定义"什么"功能需求和测试场景
- **内容**: Requirements、Scenarios (WHEN/THEN 格式)
- **依赖**: proposal
- **解锁**: tasks

### 4. tasks.md
- **目的**: 分解实施步骤
- **内容**: 按组织的可勾选任务清单
- **依赖**: design、specs
- **解锁**: 无（用于 apply 阶段）

## 常用场景

### 新增文档类型

```bash
/opsx:propose "支持 Word 文档（.docx）脱敏"
```

### 性能优化

```bash
/opsx:propose "优化规则引擎，提升处理速度 10 倍"
```

### API 变更

```bash
/opsx:propose "重构 DocumentProcessor 接口，支持流式处理"
```

### 架构重构

```bash
/opsx:propose "迁移到 微服务架构"
```

## OpenSpec vs 脱敏任务

### 脱敏任务（日常使用）

```
用户: "脱敏 docs/ 目录"
AI: 创建 requirement.yaml
用户: 确认
AI: 执行脱敏
```

- **不使用 OpenSpec**
- 目的：处理用户数据
- 工作目录：`tasks/<task_id>/`

### 项目功能开发（OpenSpec）

```
开发者: /opsx:propose "添加新功能"
AI: 生成 proposal/design/specs/tasks
开发者: /opsx:apply
AI: 执行 tasks 并实现代码
开发者: /opsx:archive
```

- **使用 OpenSpec**
- 目的：开发新功能或修改架构
- 工作目录：`openspec/changes/<change-name>/`

## 技巧

### 1. 探索代码库

在写提议前，先探索相关代码：

```bash
/opsx:explore "DocumentProcessor 的实现"
/opsx:explore "规则引擎如何合并规则"
```

### 2. 小步迭代

不要一次提议太多功能，分解为小的、独立的变更：

```bash
# ✅ 好的做法
/opsx:propose "为 MarkdownProcessor 添加表格支持"
/opsx:propose "为 MarkdownProcessor 添加图片处理"

# ❌ 不好的做法
/opsx:propose "重写整个 MarkdownProcessor"
```

### 3. 保持规范最新

如果实现过程中发现设计需要调整，更新 specs/ 中的规范文档。

### 4. 详细的任务清单

在提议中列出详细、可验证的任务：

```markdown
- [ ] 创建 PDFProcessor 类继承 DocumentProcessor
- [ ] 添加 pdf-parse 依赖
- [ ] 实现 parse() 方法
- [ ] 实现 process() 方法
- [ ] 注册处理器到 ProcessorRegistry
- [ ] 编写单元测试（至少 80% 覆盖率）
- [ ] 更新 README.md 的支持列表
- [ ] 添加 PDF 脱敏示例
```

## 实际验证结果

我们已经完成了完整的 OpenSpec 工作流验证：

### ✅ 验证通过的功能

1. **CLI 命令**
   - `npx openspec new change` - 创建变更 ✅
   - `npx openspec status` - 获取状态 ✅
   - `npx openspec instructions` - 获取工件指令 ✅

2. **工件生成**
   - proposal.md - 自动生成 ✅
   - design.md - 自动生成 ✅
   - specs/ - 正确使用四级标题 ✅
   - tasks.md - 正确的复选框格式 ✅

3. **依赖追踪**
   - 初始状态仅 proposal 为 ready ✅
   - proposal 完成后 design/specs 变为 ready ✅
   - design/specs 完成后 tasks 变为 ready ✅
   - 所有工件完成后 isComplete=true ✅

4. **AI 集成**
   - 解析 JSON 指令 ✅
   - 使用模板生成内容 ✅
   - 处理工件依赖 ✅
   - 追踪任务状态 ✅

**详细报告**: 参见 `openspec/changes/test-openspec-integration/VALIDATION_REPORT.md`

## 故障排除

### Q: 执行命令时提示 "command not found: openspec"

**A**: 使用 `npx openspec` 而不是 `openspec`，或者确保已安装依赖：

```bash
npm install
```

### Q: 找不到 openspec/ 目录

**A**: 运行你的第一个 propose 命令，OpenSpec 会自动创建目录结构：

```bash
/opsx:propose "测试功能"
```

### Q: 工件应该写多详细？

**A**: 
- **proposal**: 1-2 页，说明问题和影响
- **design**: 2-3 页，重点说明技术决策
- **specs**: 详细的需求和场景，每个需求至少 1 个场景
- **tasks**: 具体可执行的步骤，每个任务应该能在一次会话中完成

### Q: 可以手动编辑工件吗？

**A**: 可以！生成后可以手动完善任何工件。OpenSpec 会自动检测文件更新。

## 更多资源

- [OpenSpec 官方文档](https://openspec.dev/)
- [OpenSpec GitHub](https://github.com/Fission-AI/OpenSpec) - OpenSpec 源代码
- [docs/OPENSPEC_INTEGRATION.md](OPENSPEC_INTEGRATION.md) - 集成说明
- [验证报告](../openspec/changes/archive/2026-03-02-test-openspec-integration/VALIDATION_REPORT.md) - 完整的工作流验证

## 实际案例参考

查看已完成的测试变更作为参考：

```bash
# 查看测试变更的所有工件
ls -R openspec/changes/test-openspec-integration/

# 阅读各个工件
cat openspec/changes/test-openspec-integration/proposal.md
cat openspec/changes/test-openspec-integration/design.md
cat openspec/changes/test-openspec-integration/specs/openspec-validation/spec.md
cat openspec/changes/test-openspec-integration/tasks.md
```

## 开始你的第一个变更

准备好了吗？创建你的第一个变更：

```bash
/opsx:propose "你想要添加或改进的功能"
```

AI 会自动生成所有必需的工件，然后你可以使用 `/opsx:apply` 开始实施。

祝好运！🚀
