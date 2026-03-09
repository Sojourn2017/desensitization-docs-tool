# 多 AI 工具支持

本项目支持多种 AI 代码助手工具，通过统一的配置和自动化的初始化流程，让您可以在不同的 AI 环境中使用脱敏文档工具。

## 支持的 AI 工具

### Cursor

**配置位置**：
- `.cursor/` - Cursor 特定的代理配置（由 `npm run init` 创建）
  - `AGENTS.md` - 代理角色定义
  - `AI_README.md` - AI 快速参考
  - `skills/` - 技能目录
  - `commands/` - OpenSpec 命令（由 OpenSpec CLI 生成）
- `.cursorrules` - Cursor 项目规则（可选）

**特性**：
- AGENTS.md 定义多个角色（规划者、执行者、审核助手）
- .cursorrules 项目级工作流规则
- Skills 自动发现和执行
- OpenSpec 集成命令

### Claude Code

**配置位置**：
- `.claude/skills/` - Claude Code 技能目录（由 `npm run init` 创建）

**特性**：
- Skills 自动发现（YAML frontmatter）
- 终端交互式工作流
- Hooks 支持

## 初始化流程

### 首次安装

```bash
npm install
npm run init  # 交互式选择 AI 工具
npm run build
```

### 选项

运行 `npm run init` 后，您将看到以下选项：

1. **Cursor (VS Code fork)**
   - 将 `ai-config/adapters/cursor/` 下的配置复制到 `.cursor/`
   - 将 `ai-config/skills/` 下的技能复制到 `.cursor/skills/`
   - 适用于使用 Cursor IDE 的用户

2. **Claude Code (Terminal-based)**
   - 将 `ai-config/skills/` 下的技能复制到 `.claude/skills/`
   - 适用于使用 Claude Code CLI 的用户

3. **两者都用**
   - 同时为两个工具创建配置
   - 适用于在多个环境中工作的用户

## 架构设计

### 通用配置 (`ai-config/`)

所有 AI 工具共享的核心配置存储在 `ai-config/` 目录：

```
ai-config/
├── core/                  # AI 无关的核心配置
│   ├── agents.md          # 通用代理角色定义
│   ├── workflow.md        # 通用工作流规则
│   └── quick-reference.md # 通用快速参考
├── skills/                # 共享的技能（所有 AI 工具通用）
│   ├── desensitize/SKILL.md
│   └── review/SKILL.md
└── adapters/              # AI 工具特定适配器
    ├── cursor/
    │   ├── AGENTS.md      # Cursor 特定的代理配置
    │   └── AI_README.md   # Cursor 快速参考
    └── claude/
        └── settings.json  # Claude 特定设置（如需要）
```

### 文件复制策略

`npm run init` 将通用配置从 `ai-config/` 复制到各 AI 工具的预期位置：

**Cursor**:
- `ai-config/adapters/cursor/` → `.cursor/`
- `ai-config/skills/` → `.cursor/skills/`

**Claude Code**:
- `ai-config/skills/` → `.claude/skills/`

### 为什么使用复制而非软链接？

- ✅ **跨平台兼容**：避免 Windows 软链接权限问题
- ✅ **AI 工具兼容**：确保各工具能正确识别配置
- ✅ **单一配置源**：所有配置在 `ai-config/` 统一管理
- ✅ **灵活定制**：用户可以在生成的配置上进行临时修改
- ✅ **多工具并存**：同时支持多个 AI 工具

**注意**：修改技能或配置时，应该修改 `ai-config/` 下的源文件，然后重新运行 `npm run init`。

## Skills 格式兼容性

Cursor 和 Claude Code 都使用相同的 **Agent Skills 开放标准**（YAML frontmatter 格式），因此 skills 可以 100% 共享。

### Skills 示例

```yaml
---
name: desensitize-documents
description: 指导 AI 代理完成文档脱敏任务的全过程，包括创建需求文档、加载并合并规则、处理文档并生成预览、记录脱敏日志。当用户请求脱敏文档、安全备份或移除敏感信息时使用。
---

# 脱敏文档技能

## 阶段 1：创建需求文档
...
```

## 添加新的 AI 工具

本项目设计为可扩展的，添加新 AI 工具只需：

### 1. 创建适配器

在 `ai-config/adapters/new-tool/` 创建适配器目录，添加工具特定的配置文件。

### 2. 更新初始化脚本

编辑 `scripts/init-ai.ts`：

```typescript
// 添加新选项
const answers = await inquirer.prompt([
  {
    type: 'list',
    name: 'aiTool',
    message: '请选择您使用的 AI 工具：',
    choices: [
      { name: 'Cursor (VS Code fork)', value: 'cursor' },
      { name: 'Claude Code (Terminal-based)', value: 'claude' },
      { name: 'New Tool', value: 'new-tool' },  // 新增
      { name: '多个工具', value: 'multiple' },
    ],
  },
]);

// 添加设置函数
async function setupNewTool(): Promise<void> {
  console.log('\n📦 配置 New Tool...');
  
  // 复制技能文件
  await fs.copy('ai-config/skills/desensitize', '.new-tool/skills/desensitize');
  await fs.copy('ai-config/skills/review', '.new-tool/skills/review');
  console.log('✅ 已复制技能文件到 .new-tool/skills/');
  
  console.log('✅ New Tool 配置完成');
}
```

### 3. 更新文档

在本文档中添加新工具的说明，包括配置位置、特性等。

### 4. 测试

运行 `npm run init` 并选择新工具，验证配置文件复制正确。

## 迁移现有项目

如果您已在使用旧版本（单一 AI 工具）：

1. **备份现有配置**：
   ```bash
   cp -r .cursor .cursor.backup
   cp -r .skills .skills.backup
   ```

2. **运行初始化**：
   ```bash
   npm run init
   ```

3. **验证配置**：
   - 检查配置文件是否正确复制
   - 确认 skills 和代理配置仍然可用

4. **删除备份**（确认无误后）：
   ```bash
   rm -rf .cursor.backup .skills.backup
   ```

## 版本控制

### 提交到 Git

**应该提交**：
- `ai-config/` - 所有通用配置和 skills 源文件
- `scripts/init-ai.ts` - 初始化脚本
- `.gitignore` - 包含生成目录的忽略规则

**不应该提交**（已在 .gitignore）：
- `.cursor/` - 由 `npm run init` 生成
- `.claude/` - 由 `npm run init` 生成
- `.skills/` - 旧版兼容目录（已废弃）
- `.cursorrules` - 可选的项目规则文件

### 团队协作

团队成员克隆项目后：

```bash
git clone <repository>
cd desensitization-docs-tool
npm install
npm run init  # 每个成员选择自己使用的 AI 工具
npm run build
```

不同团队成员可以使用不同的 AI 工具，因为核心配置是共享的。

## 故障排除

### 配置文件未生成

**问题**：运行 `npm run init` 后配置文件不存在

**解决**：
1. 确保 `ai-config/` 目录存在
2. 检查构建是否成功：`npm run build`
3. 查看脚本输出是否有错误信息

### Skills 未被识别

**问题**：AI 工具无法识别 skills

**解决**：
1. 确认已运行 `npm run init`
2. 验证 `.cursor/skills/` 或 `.claude/skills/` 目录存在
3. 检查 skills 文件有正确的 YAML frontmatter（`name` 和 `description`）
4. 重启 AI 工具/IDE

### 配置过时

**问题**：修改了 `ai-config/` 下的配置，但 AI 工具没有更新

**解决**：
1. 重新运行 `npm run init` 来同步最新配置
2. 重启 AI 工具/IDE

### 配置冲突

**问题**：多个 AI 工具配置冲突

**解决**：
1. 配置设计为互不冲突（不同目录）
2. 如有问题，重新运行 `npm run init`
3. 检查 `.gitignore` 是否正确

## AI 如何读取配置

### 配置读取机制

理解 AI 如何读取和识别技能配置是正确使用本工具的关键。

#### 文件系统结构

```
desensitization-docs-tool/
├── ai-config/              ← 配置源（提交到 git）
│   └── skills/
│       ├── desensitize/
│       │   └── SKILL.md    ← 源文件
│       └── review/
│           └── SKILL.md    ← 源文件
│
└── .cursor/                ← 生成的配置（被 gitignore）
    └── skills/             ← AI 读取此处
        ├── desensitize/
        │   └── SKILL.md    ← 生成的文件
        └── review/
            └── SKILL.md    ← 生成的文件
```

#### 读取流程

```
1. 开发者运行 npm run init
   ↓
2. init-ai.ts 复制 ai-config/skills/ → .cursor/skills/
   ↓
3. Cursor IDE 启动（或重新加载）
   ↓
4. Cursor 扫描 .cursor/skills/**/*.md
   ↓
5. 解析 YAML frontmatter (name, description)
   ↓
6. 注册为可用技能
   ↓
7. AI 可以读取并执行技能
```

#### 关键要点

**AI 只能读取生成的配置**：
- ✅ AI 读取：`.cursor/skills/desensitize/SKILL.md`
- ❌ AI 不读取：`ai-config/skills/desensitize/SKILL.md`
- 原因：Cursor 只扫描 `.cursor/skills/` 目录

**配置同步是必需的**：
- `ai-config/` 是配置源（版本控制）
- `.cursor/` 是运行时配置（本地生成）
- 需要通过 `npm run init` 同步

**修改配置的正确流程**：
1. 编辑 `ai-config/skills/` 下的源文件
2. 运行 `npm run init` 同步到 `.cursor/skills/`
3. 重启 Cursor 或重新加载窗口（Cmd+Shift+P → Developer: Reload Window）
4. AI 即可识别新配置

### 验证配置是否生效

#### 方法 1：检查文件存在

```bash
# 检查是否已生成
ls -la .cursor/skills/

# 应该看到:
# desensitize/
# review/
# openspec-apply-change/
# openspec-archive-change/
# openspec-explore/
# openspec-propose/
```

#### 方法 2：验证 frontmatter

```bash
# 检查技能文件格式
head -n 10 .cursor/skills/desensitize/SKILL.md

# 应该看到类似:
# ---
# name: desensitize-documents
# description: 指导 AI 代理完成文档脱敏任务...
# license: MIT
# compatibility: Requires Node.js...
# metadata:
#   author: desensitization-docs-tool
#   version: "1.0"
# ---
```

#### 方法 3：运行验证工具

```bash
# 验证源文件
npm run validate:skills

# 验证生成的文件
npm run validate:skills:cursor
```

#### 方法 4：在 Cursor 中测试

在 Cursor 的对话中，AI 应该能够：
- 识别技能的存在（在 `agent_skills` 部分）
- 主动读取技能文件
- 按照技能中的步骤执行

### 技能 Frontmatter 规范

参考 OpenSpec 的实现，技能文件的 frontmatter 应包含：

```yaml
---
name: skill-name-in-kebab-case      # 必需：技能唯一标识符
description: 简短描述技能作用...     # 必需：一句话说明
license: MIT                        # 可选：开源协议
compatibility: Requires ...         # 可选：依赖说明
metadata:                           # 可选：元数据
  author: project-name              # 作者/来源
  version: "1.0"                    # 版本号
  generatedBy: init-ai              # 生成方式
---
```

**必需字段**：
- `name`: 技能的唯一标识符（kebab-case 格式）
- `description`: 描述何时使用此技能

**可选字段**：
- `license`: 开源协议
- `compatibility`: 运行依赖
- `metadata`: 版本、作者等元信息

## 最佳实践

1. **初始化优先**：在项目克隆后立即运行 `npm run init`
2. **保持更新**：定期拉取最新的 `ai-config/` 配置
3. **统一配置**：修改通用配置而非特定工具配置
4. **验证配置**：修改后运行 `npm run validate:skills` 确保格式正确
5. **文档完善**：添加新工具时更新本文档

## 技术细节

### 文件复制实现

使用 Node.js `fs-extra` 库复制配置文件：

```typescript
await fs.copy(sourcePath, targetPath, { overwrite: true });
```

### 跨平台兼容性

- **macOS/Linux**：完全支持
- **Windows**：完全支持（无需管理员权限）

### 配置优先级

1. AI 工具特定配置（adapters）
2. 通用核心配置（core）
3. 共享 skills（skills）

## 相关资源

- [Agent Skills 开放标准](https://github.com/modelcontextprotocol/agent-skills)
- [ai-config/core/agents.md](../ai-config/core/agents.md) - 通用代理定义
- [ai-config/core/workflow.md](../ai-config/core/workflow.md) - 通用工作流
- [scripts/init-ai.ts](../scripts/init-ai.ts) - 初始化脚本源码

## 反馈和贡献

如果您希望添加对新 AI 工具的支持，请：

1. Fork 本项目
2. 按照"添加新的 AI 工具"部分创建适配器
3. 测试新工具的集成
4. 提交 Pull Request

我们欢迎对更多 AI 工具的支持！
