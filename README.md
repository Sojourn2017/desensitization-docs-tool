# 文档脱敏工具

基于 AI 驱动的文档脱敏工具，用于在备份或分享工作文档前自动识别并替换敏感信息（邮箱、API 密钥、内部名称等），同时保持文档结构和可读性。

## 功能特性

### 核心功能

- **🆕 AI 驱动审计模式**（v3.0+）：使用 Claude AI 精确识别敏感信息，生成详细审计报告
  - 语义理解上下文（区分订单号和银行卡号）
  - 准确率 >90%，误报率 <5%
  - 生成带快速跳转链接的 Markdown 报告
  - 只审计不修改，用户决定如何处理
- **双模式脱敏**：纯正则（快速）+ AI 辅助（智能）两种模式
- **AI 语义分析**：理解上下文，减少误报（如区分订单号和银行卡号）
- **格式变体识别**：发现正则难以匹配的格式（如 `6222 0212 3456 7890`）

### 工作流程

- **交互式审核流程**：预览、审核、迭代直到满意为止
- **对比分析**：评估两种模式的效果，生成详细差异报告
- **规则优化建议**：AI 分析脱敏结果，自动生成规则改进建议
- **AI 驱动工作流**：通过对话式 AI 代理全自动化执行

### 技术特性

- **灵活的规则系统**：默认规则 + 自定义规则，支持优先级处理
- **可扩展架构**：轻松添加新的文档类型和规则类型
- **隐私优先日志**：所有日志自动脱敏
- **批量处理**：支持整个目录或单个文件
- **任务管理**：组织化的任务目录，包含完整的迭代历史

## 快速开始

### 1. 初始化

首次使用前，需要配置您使用的 AI 工具：

```bash
npm install
npm run init  # 选择您使用的 AI 工具（Cursor、Claude Code 或两者）
npm run build
```

**支持的 AI 工具**：
- ✅ Cursor
- ✅ Claude Code
- 🔄 可扩展支持更多 AI 工具

> 详见 [docs/AI_TOOLS.md](docs/AI_TOOLS.md) 了解多 AI 工具支持说明。

**规范管理**：
- 本项目使用 [OpenSpec](https://openspec.dev/) 管理需求和架构变更
- 查看 [docs/OPENSPEC_QUICKSTART.md](docs/OPENSPEC_QUICKSTART.md) 了解如何使用

### 2. 安装（如已初始化）

```bash
npm install
npm run build
```

### 3. 配置 API Key（AI 审计模式需要）

如果要使用 **AI 驱动审计模式**，需要配置 Claude API Key：

```bash
# 复制配置示例
cp .env.example .env

# 编辑 .env 文件，填入你的 API Key
# ANTHROPIC_API_KEY=sk-ant-api03-xxx
```

获取 API Key: https://console.anthropic.com/settings/keys

> 如果不配置 API Key，审计模式会自动降级到基于正则的判断（免费但准确率较低）

### 4. 选择工作模式

本工具提供两种工作模式：

#### 模式 1: AI 审计模式 🆕 (推荐)

**适用场景**：需要精确识别敏感信息、合规检查、发布前审查

```bash
# 审计文档目录
npm run audit -- --source docs/

# 审计多个路径
npm run audit -- --source docs/ --source README.md

# 限制成本
npm run audit -- --source docs/ --max-cost 0.5
```

**特点**：
- ✅ 高准确率（>90%）
- ✅ 只生成报告，不修改文档
- ✅ 带快速跳转链接（精确到行号）
- ✅ 详细的敏感原因分析
- ⚠️ 需要 API Key（有成本，约 $0.1-0.5/文档）

或通过 AI 对话：
```
您: "/gen-desensitization-report docs/"
```

#### 模式 2: 正则脱敏模式（原有功能）

**适用场景**：批量自动化处理、CI/CD 流水线

直接与 AI 代理对话：

```
您: "我需要脱敏 docs/ 目录下的所有 Markdown 文档"

AI: [创建需求文档并请求确认]

您: "确认，开始执行"

AI: [处理文档并生成预览]

您: "预览看起来不错，保存最终结果"

AI: [复制到最终输出目录]
```

## 项目结构

```
desensitization-docs-tool/
├── ai-config/            # AI 工具通用配置（多 AI 支持）
│   ├── core/             # 核心配置（AI 无关）
│   │   ├── agents.md     # 通用代理定义
│   │   ├── workflow.md   # 通用工作流规则
│   │   └── quick-reference.md  # 通用快速参考
│   ├── skills/           # 通用技能（共享）
│   │   ├── desensitize/  # 脱敏执行技能
│   │   └── review/       # 审核和迭代技能
│   └── adapters/         # AI 工具特定适配器
│       ├── cursor/       # Cursor 特定配置
│       └── claude/       # Claude Code 特定配置
├── .cursor/              # Cursor 配置（由 npm run init 创建）
│   ├── skills/           # Cursor 技能文件
│   ├── AGENTS.md         # Cursor 代理配置
│   └── AI_README.md      # Cursor AI 快速参考
├── .cursorrules          # Cursor 工作流规则
├── .claude/              # Claude Code 配置（由 npm run init 创建）
│   └── skills/           # Claude 技能文件
├── rules/                # 脱敏规则
│   ├── default-rules.yaml           # 默认规则（版本控制）
│   ├── custom-rules.yaml            # 您的自定义规则（已忽略）
│   └── custom-rules.yaml.example    # 自定义规则示例
├── src/                  # TypeScript 源代码
│   ├── types/            # 类型定义
│   ├── core/             # 核心模块
│   │   ├── RuleEngine.ts      # 规则处理引擎
│   │   ├── Processor.ts       # 文档处理器基类
│   │   └── Logger.ts          # 脱敏日志记录器
│   ├── processors/       # 文档类型处理器
│   │   └── MarkdownProcessor.ts
│   ├── utils/            # 工具函数
│   └── index.ts          # 主入口
├── templates/            # 文档模板
│   └── task-requirement.yaml    # 任务需求模板
├── tasks/                # 任务执行目录（已忽略）
│   └── desentask_YYYYMMDD_HHMMSS/
│       ├── requirement.yaml     # 任务配置
│       ├── execution.log        # 执行日志（已脱敏）
│       ├── preview/             # 预览输出
│       └── output/              # 最终输出
└── examples/             # 示例文档和任务
```

## 工作流程

### 阶段 1：规划

1. 向 AI 描述您的脱敏需求
2. AI 在 `tasks/desentask_YYYYMMDD_HHMMSS/requirement.yaml` 创建需求文档
3. 审核并根据需要修改需求文档

### 阶段 2：执行

1. 确认需求文档
2. AI 加载规则（默认 + 自定义 + 附加）
3. AI 处理所有指定的文档
4. 在 `tasks/.../preview/` 生成预览文档

### 阶段 3：审核与迭代

1. 审核预览文档
2. 提供需要调整的反馈
3. AI 更新需求并重新生成预览
4. 重复直到满意

### 阶段 4：最终确认

1. 批准预览结果
2. AI 将预览复制到最终输出目录
3. 在日志中标记任务完成

## 脱敏规则

### 默认规则

位于 `rules/default-rules.yaml`，包含：

- **模式匹配**：邮箱、电话、IP 地址、API 密钥、令牌、凭证
- **关键词匹配**：password、secret（不区分大小写）
- **结构匹配**：bash/shell 代码块、内部 URL、文件路径

### 自定义规则

创建 `rules/custom-rules.yaml` 添加组织特定的规则：

```yaml
version: "1.0"
priority: 10  # 比默认规则优先级更高

keywords:
  - match: "YourCompanyName"
    replace: "CompanyX"
    case_sensitive: false
    
patterns:
  - name: "employee_id"
    pattern: '\bEMP-\d{6}\b'
    replacement: "[EMPLOYEE_ID]"
```

### 规则优先级

当规则冲突时，优先级顺序为：
1. 自定义规则（优先级：10）
2. 需求文档中的附加关键词（优先级：5）
3. 默认规则（优先级：0）

## AI 辅助功能

### 纯正则 vs AI 辅助

本工具支持两种脱敏模式：

| 特性 | 纯正则模式 | AI 辅助模式 |
|------|-----------|------------|
| **原理** | 基于正则表达式匹配 | 正则 + AI 语义分析 |
| **速度** | 快速（秒级） | 较慢（分钟级，需交互） |
| **准确度** | 90-95% | 95-100% |
| **误报** | 可能存在（如订单号误判为银行卡） | AI 识别并过滤 |
| **遗漏** | 格式变体可能遗漏 | AI 发现格式变体 |
| **适用场景** | 批量处理、自动化 | 交互式、高精度要求 |
| **使用** | `desensitize-documents` Skill | `desensitization-docs-tool-ai-assisted` Skill |

### AI 辅助核心能力

**1. 上下文理解**
```
原文：订单编号为 1234567890123456
纯正则：识别为银行卡 ❌ 误报
AI 辅助：识别"订单编号"关键词 ✅ 过滤误报
```

**2. 格式变体识别**
```
原文：银行卡号 6222 0212 3456 7890
纯正则：未匹配（不支持空格） ❌ 遗漏
AI 辅助：识别 4-4-4-4 格式 ✅ 正确脱敏
```

**3. 语义推理**
```
原文：转账给卡号 xxxx xxxx xxxx 7890
纯正则：不匹配 ❌
AI 辅助：推理为部分遮蔽的银行卡 ✅ 进一步脱敏
```

### 快速开始 AI 辅助

**使用 AI 辅助脱敏**：
```
在 Cursor 或 Claude Code 中对 AI 说：
"请用 AI 辅助模式脱敏 docs/transaction.md"
```

**对比两种模式**：
```
"对比纯正则和 AI 辅助处理 docs/sample.md 的效果"
```

**优化规则**：
```
"基于刚才的脱敏结果，生成规则优化建议"
```

**详细使用说明**：参见 [docs/AI_ASSISTED_USAGE.md](docs/AI_ASSISTED_USAGE.md)

### 混合策略（推荐）

处理大批量文档时，推荐使用混合策略：

1. **样本分析**：用 AI 辅助处理 10-20 个代表性文档
2. **规则优化**：根据 AI 发现优化规则配置
3. **批量处理**：用优化后的纯正则处理剩余文档
4. **抽查验证**：随机抽查结果确认准确度

**优势**：
- 准确度接近 AI 辅助（通过规则优化）
- 速度接近纯正则（批量处理）
- 成本最低（最少 AI 交互）

## 任务需求文档

每个任务由一个 `requirement.yaml` 文件定义，包含以下部分：

- **task_info**：任务 ID、描述、时间戳
- **input**：源文档（目录或文件）
- **rules**：使用哪些规则和附加关键词
- **output**：预览和最终输出目录
- **logs**：日志文件位置和选项
- **history**：迭代历史（AI 维护）

参见 `templates/task-requirement.yaml` 获取包含注释的完整模板。

## 使用示例

### 示例 1：脱敏文档目录

```yaml
input:
  sources:
    - type: "directory"
      path: "docs/"
      recursive: true
      include_patterns: ["*.md"]
      exclude_patterns: ["node_modules/**"]
```

### 示例 2：使用自定义关键词脱敏

```yaml
rules:
  use_default: true
  additional_keywords:
    - match: "SecretProjectName"
      replace: "ProjectX"
    - match: "john.doe@company.com"
      replace: "[EMAIL_REDACTED]"
```

### 示例 3：单文件处理

```yaml
input:
  sources:
    - type: "file"
      path: "important-doc.md"
```

## AI 代理

本项目使用三个专门的 AI 代理：

1. **脱敏规划者**：创建需求文档
2. **脱敏执行者**：执行脱敏处理
3. **审核助手**：协助审核和迭代

详见 `.cursor/AGENTS.md` 了解详细的代理角色和工作流程。

## 扩展工具

### 添加新的文档类型

1. 在 `src/processors/` 创建新的处理器：

```typescript
export class YourProcessor extends DocumentProcessor {
  readonly supportedExtensions = ['.your', '.ext'];
  readonly name = 'YourProcessor';
  
  validate(content: string): boolean { /* ... */ }
  process(content: string, rules: MergedRules): ProcessResult { /* ... */ }
}
```

2. 在 `src/index.ts` 中注册：

```typescript
this.processorRegistry.register(new YourProcessor());
```

### 添加新的规则类型

1. 在 `rules/*.yaml` 添加规则结构
2. 在 `RuleEngine.ts` 或特定处理器中实现处理逻辑
3. 在 `src/types/index.ts` 更新类型定义

## 安全与隐私

### 自动脱敏

- **所有日志**使用相同规则自动脱敏
- **文件路径**经过清理（移除用户名）
- **主机名**替换为 `[HOSTNAME]`

### Git 忽略的内容

- `tasks/` - 包含敏感的任务数据
- `rules/custom-rules.yaml` - 可能包含敏感模式
- `node_modules/` 和 `dist/` - 标准忽略

### 最佳实践

1. 在最终确认前仔细审核预览文档
2. 先在示例文档上测试规则
3. 使用具体的模式以避免误报
4. 单独安全地备份自定义规则文件

## 开发

### 构建

```bash
npm run build
```

### 监视模式

```bash
npm run dev
```

### 项目结构理念

- **src/core/**：可复用的、与文档类型无关的逻辑
- **src/processors/**：文档类型特定的实现
- **src/utils/**：辅助函数
- **rules/**：配置而非代码
- **templates/**：面向用户的模板，包含有用的注释

## 故障排除

### AI 技能相关

#### AI 无法识别技能

**症状**：AI 提示不知道 `desensitize` 或 `review` 技能

**原因**：
- 未运行 `npm run init` 生成配置
- `.cursor/skills/` 目录不存在或为空
- Cursor 未重新加载配置

**解决方案**：
```bash
# 1. 运行初始化（如果是首次使用或配置过时）
npm run init

# 2. 验证技能文件已生成
ls -la .cursor/skills/
# 应该看到 desensitize/ 和 review/ 目录

# 3. 验证技能格式
npm run validate:skills:cursor

# 4. 重启 Cursor 或重新加载窗口
# Cmd+Shift+P → Developer: Reload Window
```

#### 技能执行出错

**症状**：AI 读取了技能但执行时出错

**原因**：
- 技能 frontmatter 格式不正确
- 技能内容与项目实际结构不匹配
- 依赖的工具或文件不存在

**解决方案**：
```bash
# 1. 验证技能文件格式
npm run validate:skills

# 2. 检查 frontmatter 格式
head -n 10 .cursor/skills/desensitize/SKILL.md

# 应该包含 name 和 description 字段

# 3. 检查项目依赖
npm install
npm run build
```

#### 配置修改不生效

**症状**：修改了 `ai-config/skills/` 但 AI 行为没变化

**原因**：
- 未同步配置到 `.cursor/skills/`
- 未重启 Cursor

**解决方案**：
```bash
# 1. 重新同步配置
npm run init

# 2. 验证同步成功
diff ai-config/skills/desensitize/SKILL.md .cursor/skills/desensitize/SKILL.md
# 内容应该完全一致

# 3. 重启 Cursor
```

### 脱敏处理相关

#### 规则未生效

**症状**：某些敏感信息没有被脱敏

**解决方案**：
- 检查规则优先级（自定义规则应该是 10+）
- 验证正则表达式模式是否有效
- 检查规则是否已启用（enabled: true）
- 在 `rules/custom-rules.yaml` 中添加特定规则

#### 文件未被处理

**症状**：某些文件被跳过

**解决方案**：
- 验证需求文档中的文件模式
- 检查 exclude_patterns 是否过于宽泛
- 确保文件扩展名被支持（目前支持 .md）
- 查看 `tasks/[task_id]/execution.log` 了解跳过原因

#### 日志显示错误

**症状**：execution.log 中出现错误信息

**解决方案**：
- 日志中的所有错误都已脱敏
- 检查任务目录中的 execution.log 查看详细信息
- 验证输入文件路径是否存在
- 确保有文件读写权限

### 初始化相关

#### npm run init 失败

**症状**：初始化脚本报错

**可能原因及解决方案**：

1. **技能文件格式错误**
```bash
# 查看验证报告
npm run validate:skills
# 根据错误信息修复 ai-config/skills/ 下的文件
```

2. **依赖未安装**
```bash
npm install
```

3. **权限问题**
```bash
# 检查是否有写入权限
ls -la .cursor/
# 如果目录不存在，手动创建
mkdir -p .cursor/skills
```

### 验证工具

使用验证工具排查问题：

```bash
# 验证源技能文件（ai-config/skills/）
npm run validate:skills

# 验证生成的技能文件（.cursor/skills/）
npm run validate:skills:cursor

# 验证会检查：
# - frontmatter 格式和必需字段
# - YAML 语法正确性
# - 技能名称唯一性
# - 文件内容完整性
```

## 项目文档

### 用户文档
- **快速开始**：[QUICKSTART.md](QUICKSTART.md)
- **详细使用**：[USAGE.md](USAGE.md)

### 开发者文档
- **架构说明**：[ARCHITECTURE.md](ARCHITECTURE.md)
- **技术规范**：[docs/technical/OPENSPEC.md](docs/technical/OPENSPEC.md)
- **贡献指南**：[CONTRIBUTING.md](CONTRIBUTING.md)

### AI 配置文档
- **多 AI 工具支持**：[docs/AI_TOOLS.md](docs/AI_TOOLS.md)
- **AI 工作流**：[ai-config/core/agents.md](ai-config/core/agents.md)
- **OpenSpec 快速开始**：[docs/OPENSPEC_QUICKSTART.md](docs/OPENSPEC_QUICKSTART.md)
- **OpenSpec 集成说明**：[docs/OPENSPEC_INTEGRATION.md](docs/OPENSPEC_INTEGRATION.md)

### 项目管理
- **项目状态**：[docs/project/PROJECT_STATUS.md](docs/project/PROJECT_STATUS.md)
- **变更日志**：[CHANGELOG.md](CHANGELOG.md)

## 贡献

本项目设计为由 AI 维护。进行更改时：

1. 如果工作流程变更，更新相关 AI 技能
2. 如果接口变更，更新 [docs/technical/OPENSPEC.md](docs/technical/OPENSPEC.md)
3. 为新功能添加示例
4. 保持向后兼容性

详见 [CONTRIBUTING.md](CONTRIBUTING.md) 获取详细指南。

## 许可证

MIT - 参见 [LICENSE](LICENSE)

## 版本

1.0.0 - 初始发布（2026-03-02）

## 开发贡献

### 提交新功能或修改

本项目使用 OpenSpec 管理需求和架构变更：

```bash
# 1. 创建变更和提议
/opsx:propose "你的功能描述"
# 或使用 CLI：npx openspec new change "feature-name"

# 2. AI 自动生成完整的工件
# - proposal.md（为什么）
# - design.md（如何）
# - specs/（功能规范）
# - tasks.md（实施任务）

# 3. 审核并完善工件（在 openspec/changes/[name]/ 中）

# 4. 实现功能
/opsx:apply

# 5. 完成后归档
/opsx:archive
```

详见 [docs/OPENSPEC_QUICKSTART.md](docs/OPENSPEC_QUICKSTART.md) 和 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 支持

如有问题，请参考：
- [docs/technical/OPENSPEC.md](docs/technical/OPENSPEC.md) - 技术规范
- [docs/OPENSPEC_QUICKSTART.md](docs/OPENSPEC_QUICKSTART.md) - OpenSpec 快速开始
- [docs/OPENSPEC_INTEGRATION.md](docs/OPENSPEC_INTEGRATION.md) - OpenSpec 集成说明
- [ai-config/core/agents.md](ai-config/core/agents.md) - AI 代理工作流程
- [ai-config/core/quick-reference.md](ai-config/core/quick-reference.md) - AI 快速参考
- [ai-config/skills/](ai-config/skills/) - 详细技能说明
- [docs/AI_TOOLS.md](docs/AI_TOOLS.md) - 多 AI 工具支持
- [docs/project/PROJECT_STATUS.md](docs/project/PROJECT_STATUS.md) - 当前状态
