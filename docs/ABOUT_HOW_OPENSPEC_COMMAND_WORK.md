# OpenSpec Command 工作原理详解

> 深入理解 OpenSpec 命令系统的设计与实现机制

## 目录

- [1. 概述](#1-概述)
- [2. 核心原理](#2-核心原理)
- [3. 完整执行流程](#3-完整执行流程)
- [4. 技术实现细节](#4-技术实现细节)
- [5. 数据流分析](#5-数据流分析)
- [6. 实战示例](#6-实战示例)
- [7. 自定义命令指南](#7-自定义命令指南)

---

## 1. 概述

### 1.1 什么是 OpenSpec Command？

OpenSpec Command 是一种 **文档驱动的 AI 命令系统**。它通过纯文本 Markdown 文件定义 AI 代理的执行逻辑，无需编写传统代码。

**核心特点**：

- 📄 **文档即代码**：AI 直接读取 Markdown 文档并执行其中的指令
- 🔧 **跨工具兼容**：同一套逻辑支持 20+ 种 AI 工具（Cursor、Claude、Windsurf 等）
- 🤖 **AI 原生**：专为 AI 代理设计，利用 LLM 的自然语言理解能力
- 🎯 **声明式**：描述"做什么"而非"怎么做"，AI 自主决策实现细节

### 1.2 与传统命令的区别

| 维度 | 传统命令（如 shell script） | OpenSpec Command |
|------|---------------------------|------------------|
| **定义方式** | 编程语言（bash, Python） | Markdown 文档 |
| **执行者** | Shell 解释器 | AI 代理（Claude） |
| **逻辑表达** | 代码语法 | 自然语言 + 步骤说明 |
| **灵活性** | 固定逻辑 | AI 可根据上下文适应 |
| **跨工具** | 需要为每个工具编写 | 适配器自动转换 |
| **可读性** | 需要编程知识 | 任何人都能理解 |

### 1.3 为什么需要 Command 系统？

**问题场景**：

```
开发者: "帮我实施这个功能的任务"

AI 🤔: 
  - 我应该读取哪些文件？
  - 任务列表在哪里？
  - 完成后怎么标记？
  - 出错了怎么处理？
```

**有了 Command 系统**：

```
开发者: /opsx:apply

AI ✅:
  - 读取 .cursor/commands/opsx-apply.md
  - 按照文档中的 Steps 执行
  - 遵循 Guardrails 约束
  - 使用标准化的输出格式
```

---

## 2. 核心原理

### 2.1 四个关键组件

```
┌─────────────────────────────────────────────────────────────┐
│                      OpenSpec 命令系统                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ① 模板定义层                                               │
│     OpenSpec 源码中的 TypeScript 模板函数                   │
│     定义命令的内容和逻辑                                     │
│                                                             │
│  ② 适配器层                                                 │
│     工具特定的格式转换器                                     │
│     将统一模板转换为不同工具的格式                           │
│                                                             │
│  ③ 文件系统层                                               │
│     生成的 .cursor/commands/*.md 文件                       │
│     AI 工具扫描和识别的实体                                  │
│                                                             │
│  ④ 运行时层                                                 │
│     AI 代理读取文档并执行                                    │
│     结合 OpenSpec CLI 获取动态数据                           │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 核心设计模式

#### 模式 1：文档即协议（Documentation as Protocol）

传统系统的"协议"：

```typescript
// API 接口定义
interface CommandProtocol {
  execute(args: string[]): Promise<Result>;
  validate(context: Context): boolean;
  rollback(): void;
}
```

OpenSpec 的"协议"：

```markdown
**Steps**
1. Select the change
2. Check status to understand the schema
3. Get apply instructions
4. Read context files
5. Implement tasks
```

**关键洞察**：AI 能够理解自然语言描述的逻辑，无需形式化的编程接口。

#### 模式 2：适配器模式（Adapter Pattern）

```
         统一模板（工具无关）
              ↓
    ┌─────────┴──────────┐
    ↓                    ↓
Cursor 适配器        Claude 适配器
    ↓                    ↓
.cursor/commands/    .claude/commands/opsx/
opsx-apply.md        apply.md
```

**适配器职责**：

- **文件路径转换**：不同工具有不同的目录约定
- **Frontmatter 格式化**：不同工具要求不同的元数据格式
- **内容保持不变**：核心的 Steps 和逻辑在所有工具中一致

#### 模式 3：声明式 + 动态混合（Declarative + Dynamic）

```
静态部分（Command 文档）:
  ┌────────────────────────────┐
  │ **Steps**                  │
  │ 1. Select the change       │  ← 固定的执行步骤
  │ 2. Check status            │  ← 不会改变
  │ 3. Get apply instructions  │
  └────────────────────────────┘

动态部分（OpenSpec CLI）:
  ┌────────────────────────────┐
  │ $ openspec status --json   │
  │ {                          │
  │   "tasks": [...]           │  ← 运行时动态生成
  │   "progress": {...}        │  ← 根据当前状态变化
  │   "contextFiles": {...}    │  ← 依赖具体变更
  │ }                          │
  └────────────────────────────┘
```

**优势**：结合了脚本的确定性和程序的灵活性。

---

## 3. 完整执行流程

### 3.1 时间线视图

```
阶段          操作主体        操作内容
────────────────────────────────────────────────────────────

【准备阶段】
T0           开发者          运行 openspec init
             ↓
T1           OpenSpec       读取模板定义
             源码           src/core/templates/workflows/apply-change.ts
                           ├── getApplyChangeSkillTemplate()
                           └── getOpsxApplyCommandTemplate()
             ↓
T2           Cursor         使用 Cursor 适配器格式化
             适配器         src/core/command-generation/adapters/cursor.ts
                           - 添加 frontmatter
                           - 设置文件路径
             ↓
T3           文件系统       生成文件
                           .cursor/commands/opsx-apply.md
                           .cursor/skills/openspec-apply-change/SKILL.md

【识别阶段】
T4           Cursor IDE     启动时扫描
                           - 查找 .cursor/commands/*.md
                           - 解析 frontmatter
                           - 注册 /opsx-* 命令

【执行阶段】
T5           用户           输入 /opsx:apply add-user-auth
             ↓
T6           Cursor IDE     匹配命令
                           - 识别 /opsx:apply
                           - 读取 opsx-apply.md
                           - 构造 AI prompt
             ↓
T7           AI Agent       接收并解析指令
             (Claude)       - 读取 Steps
                           - 理解 Guardrails
                           - 开始执行
             ↓
T8           AI Agent       执行 Step 1-2
                           - 确认变更名称
                           - 运行 openspec status --json
             ↓
T9           OpenSpec CLI   返回动态数据
                           - 变更状态
                           - Schema 信息
                           - 任务列表
             ↓
T10          AI Agent       执行 Step 3-4
                           - 运行 openspec instructions apply --json
                           - 读取 contextFiles
             ↓
T11          AI Agent       执行 Step 6（循环）
                           - 实施第 1 个任务
                           - 修改代码
                           - 更新 tasks.md
                           - 继续下一个任务
             ↓
T12          AI Agent       执行 Step 7
                           - 显示完成状态
                           - 建议下一步操作
```

### 3.2 数据流视图

```
┌──────────────────────────────────────────────────────────────────┐
│                     OpenSpec 源码仓库                             │
│  opensrc/repos/github.com/Fission-AI/OpenSpec/                   │
│                                                                  │
│  src/core/templates/workflows/apply-change.ts                   │
│  ┌──────────────────────────────────────────────────────┐       │
│  │ export function getOpsxApplyCommandTemplate() {     │       │
│  │   return {                                          │       │
│  │     name: 'OPSX: Apply',                           │       │
│  │     description: 'Implement tasks...',             │       │
│  │     content: `                                     │       │
│  │       **Steps**                                    │       │
│  │       1. Select the change                         │       │
│  │       2. Check status...                           │       │
│  │       [更多步骤]                                    │       │
│  │     `                                              │       │
│  │   };                                               │       │
│  │ }                                                  │       │
│  └──────────────────────────────────────────────────────┘       │
└──────────────────────────────────────────────────────────────────┘
                            │
                            │ openspec init 时被读取
                            ↓
┌──────────────────────────────────────────────────────────────────┐
│                    命令生成流程                                   │
│  src/core/command-generation/generator.ts                        │
│                                                                  │
│  generateCommand(template, cursorAdapter)                       │
│    ↓                                                            │
│  cursorAdapter.formatFile()                                     │
│    ├─ 添加 frontmatter: name: /opsx-apply                       │
│    ├─ 添加 id: opsx-apply                                       │
│    ├─ 添加 category: Workflow                                   │
│    └─ 设置路径: .cursor/commands/opsx-apply.md                  │
│                                                                  │
│  fs.writeFileSync('.cursor/commands/opsx-apply.md', content)   │
└──────────────────────────────────────────────────────────────────┘
                            │
                            │ 写入到项目文件系统
                            ↓
┌──────────────────────────────────────────────────────────────────┐
│                 你的项目文件系统                                  │
│  /Users/you/project/.cursor/commands/opsx-apply.md              │
│                                                                  │
│  ┌────────────────────────────────────────────────────┐         │
│  │ ---                                                │         │
│  │ name: /opsx-apply          ← Cursor 识别为命令     │         │
│  │ id: opsx-apply                                     │         │
│  │ category: Workflow                                 │         │
│  │ description: Implement tasks from an OpenSpec...   │         │
│  │ ---                                                │         │
│  │                                                    │         │
│  │ Implement tasks from an OpenSpec change.          │         │
│  │                                                    │         │
│  │ **Steps**                                          │         │
│  │                                                    │         │
│  │ 1. **Select the change**                           │         │
│  │    If a name is provided, use it...                │         │
│  │                                                    │         │
│  │ 2. **Check status to understand the schema**       │         │
│  │    ```bash                                         │         │
│  │    openspec status --change "<name>" --json        │         │
│  │    ```                                             │         │
│  │    [更多步骤...]                                    │         │
│  └────────────────────────────────────────────────────┘         │
└──────────────────────────────────────────────────────────────────┘
                            │
                            │ Cursor 启动时扫描
                            ↓
┌──────────────────────────────────────────────────────────────────┐
│                    Cursor IDE 内部                                │
│                                                                  │
│  启动时:                                                         │
│  1. 扫描 .cursor/commands/*.md                                   │
│  2. 解析每个文件的 frontmatter                                   │
│  3. 提取 name 字段 → /opsx-apply                                 │
│  4. 注册为可用的 slash command                                   │
│  5. 在输入框提供自动补全                                         │
│                                                                  │
│  命令注册表:                                                     │
│  {                                                              │
│    "/opsx-apply": {                                             │
│      filePath: ".cursor/commands/opsx-apply.md",                │
│      description: "Implement tasks from an OpenSpec change"     │
│    }                                                            │
│  }                                                              │
└──────────────────────────────────────────────────────────────────┘
                            │
                            │ 用户输入 /opsx:apply
                            ↓
┌──────────────────────────────────────────────────────────────────┐
│                 Cursor 构造 AI Prompt                             │
│                                                                  │
│  组装完整的 prompt:                                              │
│  ┌──────────────────────────────────────────────────┐           │
│  │ [系统 prompt: Cursor 的基础指令]                 │           │
│  │ [项目上下文: 当前打开的文件、git 状态等]          │           │
│  │ [对话历史: 之前的聊天记录]                       │           │
│  │                                                  │           │
│  │ [注入 Command 文件的完整内容] ← 关键！           │           │
│  │ ───────────────────────────────────────          │           │
│  │ Implement tasks from an OpenSpec change.        │           │
│  │                                                  │           │
│  │ **Input**: Optionally specify a change name...  │           │
│  │                                                  │           │
│  │ **Steps**                                        │           │
│  │ 1. Select the change                             │           │
│  │    [详细说明]                                     │           │
│  │ 2. Check status...                               │           │
│  │    [详细说明]                                     │           │
│  │ [所有步骤和 Guardrails]                          │           │
│  │                                                  │           │
│  │ [用户输入]：/opsx:apply add-user-auth            │           │
│  └──────────────────────────────────────────────────┘           │
└──────────────────────────────────────────────────────────────────┘
                            │
                            │ 发送给 Claude API
                            ↓
┌──────────────────────────────────────────────────────────────────┐
│                    AI Agent (Claude)                              │
│                                                                  │
│  解析指令:                                                       │
│  1. 识别这是一个 OpenSpec apply 命令                             │
│  2. 提取变更名称: "add-user-auth"                                │
│  3. 读取 Steps 列表                                              │
│  4. 理解 Guardrails 约束                                         │
│                                                                  │
│  执行:                                                           │
│  for each step in Steps:                                        │
│    if step.requires_shell_command:                              │
│      result = execute_shell(step.command)                       │
│    elif step.requires_file_read:                                │
│      content = read_file(step.file_path)                        │
│    elif step.requires_code_edit:                                │
│      apply_changes(step.target, step.modifications)             │
│                                                                  │
│  遵循约束:                                                       │
│  - Keep going until done or blocked                             │
│  - Always read context files before starting                    │
│  - Pause on errors                                              │
└──────────────────────────────────────────────────────────────────┘
```

### 2.3 关键技术：Frontmatter 识别

**Frontmatter** 是 YAML 格式的文件元数据，位于 Markdown 文件开头：

```markdown
---
name: /opsx-apply      ← 命令名称（以 / 开头表示 slash command）
id: opsx-apply         ← 唯一标识符
category: Workflow     ← 分类
description: Implement tasks from an OpenSpec change
---

[命令内容]
```

**Cursor 的识别逻辑**（推测）：

```typescript
// Cursor 内部代码（伪代码）
function scanCommands(projectPath: string) {
  const commandFiles = glob('.cursor/commands/*.md');
  
  for (const file of commandFiles) {
    const content = readFile(file);
    const frontmatter = parseFrontmatter(content); // 解析 YAML
    
    if (frontmatter.name?.startsWith('/')) {
      registerCommand({
        name: frontmatter.name,        // "/opsx-apply"
        id: frontmatter.id,            // "opsx-apply"
        filePath: file,                // 用于读取完整内容
        description: frontmatter.description
      });
    }
  }
}
```

**为什么 Cursor 知道这是命令？**

1. **文件位置约定**：`.cursor/commands/` 是 Cursor 的官方命令目录
2. **Frontmatter 格式**：`name` 字段以 `/` 开头
3. **文件扩展名**：`.md` 文件
4. **标准化元数据**：`id`, `category`, `description` 字段

---

## 4. 技术实现细节

### 4.1 模板定义（OpenSpec 源码）

**位置**：`opensrc/repos/github.com/Fission-AI/OpenSpec/src/core/templates/workflows/apply-change.ts`

```typescript
export function getOpsxApplyCommandTemplate(): CommandTemplate {
  return {
    name: 'OPSX: Apply',                    // 显示名称
    description: 'Implement tasks from an OpenSpec change (Experimental)',
    category: 'Workflow',                   // 分类
    tags: ['workflow', 'artifacts', 'experimental'],
    content: `Implement tasks from an OpenSpec change.  // ← 这是核心内容

**Input**: Optionally specify a change name (e.g., \`/opsx:apply add-auth\`).

**Steps**

1. **Select the change**
   If a name is provided, use it. Otherwise:
   - Infer from conversation context
   - Auto-select if only one active change exists
   - If ambiguous, run \`openspec list --json\` and prompt user

2. **Check status to understand the schema**
   \`\`\`bash
   openspec status --change "<name>" --json
   \`\`\`
   Parse the JSON to understand:
   - \`schemaName\`: The workflow being used
   - Which artifact contains the tasks

[... 更多步骤 ...]

**Guardrails**
- Keep going through tasks until done or blocked
- Always read context files before starting
- Pause on errors, blockers, or unclear requirements
`,
    license: 'MIT',
    compatibility: 'Requires openspec CLI.',
    metadata: { author: 'openspec', version: '1.0' },
  };
}
```

**设计要点**：

- **工具无关**：不包含任何 Cursor 特定的语法
- **自包含**：所有必要信息都在 `content` 字段中
- **可扩展**：metadata 字段可添加版本、作者等信息

### 4.2 适配器实现（Cursor Adapter）

**位置**：`opensrc/repos/github.com/Fission-AI/OpenSpec/src/core/command-generation/adapters/cursor.ts`

```typescript
/**
 * Cursor adapter for command generation.
 * File path: .cursor/commands/opsx-<id>.md
 * Frontmatter: name (as /opsx-<id>), id, category, description
 */
export const cursorAdapter: ToolCommandAdapter = {
  toolId: 'cursor',

  // 定义文件路径规则
  getFilePath(commandId: string): string {
    return path.join('.cursor', 'commands', `opsx-${commandId}.md`);
  },

  // 格式化文件内容
  formatFile(content: CommandContent): string {
    return `---
name: /opsx-${content.id}
id: opsx-${content.id}
category: ${escapeYamlValue(content.category)}
description: ${escapeYamlValue(content.description)}
---

${content.body}
`;
  },
};
```

**适配器的作用**：

1. **路径转换**：`"apply"` → `.cursor/commands/opsx-apply.md`
2. **格式化**：添加 Cursor 要求的 frontmatter
3. **内容传递**：保持原始的 content.body 不变

**其他工具的适配器示例**：

```typescript
// Claude Code 适配器
export const claudeAdapter: ToolCommandAdapter = {
  toolId: 'claude',
  getFilePath(commandId) {
    return `.claude/commands/opsx/${commandId}.md`;  // 不同的路径
  },
  formatFile(content) {
    return `# ${content.name}

${content.description}

${content.body}
`;  // 不同的格式（没有 YAML frontmatter）
  }
};
```

### 4.3 命令生成器（Generator）

**位置**：`opensrc/repos/github.com/Fission-AI/OpenSpec/src/core/command-generation/generator.ts`

```typescript
/**
 * Generate a single command file using the provided adapter.
 */
export function generateCommand(
  content: CommandContent,      // 来自模板的内容
  adapter: ToolCommandAdapter   // 工具特定适配器
): GeneratedCommand {
  return {
    path: adapter.getFilePath(content.id),      // 文件路径
    fileContent: adapter.formatFile(content),   // 格式化后的内容
  };
}
```

**执行示例**：

```typescript
// 在 openspec init 时
const template = getOpsxApplyCommandTemplate();

const commandContent = {
  id: 'apply',
  name: template.name,
  description: template.description,
  category: template.category,
  body: template.content
};

const result = generateCommand(commandContent, cursorAdapter);

// result = {
//   path: ".cursor/commands/opsx-apply.md",
//   fileContent: "---\nname: /opsx-apply\n...\n"
// }

await fs.writeFile(result.path, result.fileContent);
```

### 4.4 初始化流程（Init Command）

**位置**：`opensrc/repos/github.com/Fission-AI/OpenSpec/src/core/init.ts`

```typescript
export class InitCommand {
  async execute(targetPath: string): Promise<void> {
    // 1. 显示欢迎界面
    await showWelcomeScreen();
    
    // 2. 让用户选择 AI 工具
    const selectedTools = await promptForTools();
    // 结果: ['cursor', 'claude']
    
    // 3. 为每个工具生成 skills 和 commands
    for (const toolId of selectedTools) {
      // 获取该工具的适配器
      const adapter = CommandAdapterRegistry.get(toolId);
      
      // 获取所有命令模板
      const commandTemplates = getCommandContents();
      // [apply, archive, explore, propose, ...]
      
      // 生成命令文件
      for (const template of commandTemplates) {
        const generated = generateCommand(template, adapter);
        await fs.writeFile(generated.path, generated.fileContent);
      }
    }
    
    // 4. 显示完成信息
    console.log('✓ Generated commands for: cursor');
    console.log('Restart your IDE for slash commands to take effect.');
  }
}
```

---

## 5. 数据流分析

### 5.1 初始化时的数据流

```
开发者命令
  $ openspec init
      ↓
┌─────────────────────────────────────┐
│ InitCommand.execute()               │
│                                     │
│ 1. 提示选择工具                      │
│    → 用户选择: Cursor                │
│                                     │
│ 2. 加载工作流模板                    │
│    getCommandContents() {           │
│      return [                       │
│        getOpsxApplyCommandTemplate(), ← 从这里获取
│        getOpsxArchiveCommandTemplate(),
│        ...                          │
│      ]                              │
│    }                                │
│                                     │
│ 3. 获取 Cursor 适配器                │
│    adapter = cursorAdapter          │
│                                     │
│ 4. 生成命令文件                      │
│    for template in templates:      │
│      generated = generateCommand(  │
│        template,                   │
│        adapter                     │
│      )                             │
│      writeFile(generated)          │
└─────────────────────────────────────┘
      ↓
文件系统
  .cursor/commands/opsx-apply.md ✓
  .cursor/commands/opsx-archive.md ✓
  .cursor/commands/opsx-explore.md ✓
  .cursor/skills/openspec-apply-change/SKILL.md ✓
```

### 5.2 运行时的数据流

```
用户输入
  /opsx:apply add-user-auth
      ↓
┌─────────────────────────────────────┐
│ Cursor IDE                          │
│                                     │
│ 1. 解析输入                         │
│    command: "/opsx:apply"           │
│    args: ["add-user-auth"]          │
│                                     │
│ 2. 查找命令                         │
│    filePath = commandRegistry      │
│      .get("/opsx:apply")            │
│      .filePath                      │
│    // ".cursor/commands/opsx-apply.md"
│                                     │
│ 3. 读取文件                         │
│    content = readFile(filePath)    │
│                                     │
│ 4. 构造 prompt                      │
│    prompt = buildPrompt({          │
│      system: CURSOR_SYSTEM_PROMPT, │
│      context: projectContext,      │
│      command: content,  ← 注入     │
│      userInput: args                │
│    })                               │
│                                     │
│ 5. 调用 Claude API                  │
│    response = await claude.chat({  │
│      model: "claude-sonnet-4.5",   │
│      messages: [prompt]             │
│    })                               │
└─────────────────────────────────────┘
      ↓
┌─────────────────────────────────────┐
│ Claude API                          │
│                                     │
│ 1. 接收 prompt                      │
│ 2. 理解指令                         │
│ 3. 生成执行计划                     │
│ 4. 返回响应（包含工具调用）          │
└─────────────────────────────────────┘
      ↓
┌─────────────────────────────────────┐
│ AI Agent 执行引擎                   │
│                                     │
│ 解析 Steps:                         │
│ ├─ Step 1: Select the change       │
│ │   action: parse_user_input()     │
│ │   result: changeName = "add-user-auth"
│ │                                   │
│ ├─ Step 2: Check status             │
│ │   action: shell("openspec status --json")
│ │   result: schema = "spec-driven"  │
│ │                                   │
│ ├─ Step 3: Get apply instructions   │
│ │   action: shell("openspec instructions apply --json")
│ │   result: {                       │
│ │     contextFiles: {...},          │
│ │     tasks: [...]                  │
│ │   }                               │
│ │                                   │
│ ├─ Step 4: Read context files       │
│ │   action: read_file(contextFiles.proposal)
│ │   action: read_file(contextFiles.specs)
│ │   action: read_file(contextFiles.design)
│ │   action: read_file(contextFiles.tasks)
│ │                                   │
│ ├─ Step 6: Implement tasks (loop)   │
│ │   for task in tasks:              │
│ │     ├─ analyze_requirements()     │
│ │     ├─ plan_changes()             │
│ │     ├─ modify_files()             │
│ │     └─ mark_complete()            │
│ │                                   │
│ └─ Step 7: Show status              │
│     action: display_summary()       │
└─────────────────────────────────────┘
      ↓
代码文件被修改
tasks.md 被更新
用户看到结果
```

---

## 6. 实战示例

### 6.1 完整示例：实施用户认证功能

#### 场景设置

**项目结构**：

```
my-project/
├── openspec/
│   └── changes/
│       └── add-user-auth/
│           ├── proposal.md
│           ├── specs/auth/spec.md
│           ├── design.md
│           └── tasks.md
├── src/
│   └── auth/
└── .cursor/
    └── commands/
        └── opsx-apply.md
```

**tasks.md 内容**：

```markdown
## Tasks

- [ ] 1.1 Create AuthMiddleware class
- [ ] 1.2 Add JWT token validation
- [ ] 1.3 Create login endpoint
- [ ] 1.4 Add authentication to protected routes
```

#### 执行过程

**用户输入**：

```
You: /opsx:apply add-user-auth
```

**AI 内部执行流程**（详细展开）：

##### Step 1: Select the change

```typescript
// AI 读到命令文档：
// "If a name is provided, use it. Otherwise: ..."

const changeName = extractFromUserInput("/opsx:apply add-user-auth");
// changeName = "add-user-auth"

sendMessage("Using change: add-user-auth");
```

##### Step 2: Check status

```bash
$ openspec status --change "add-user-auth" --json
```

**返回**：

```json
{
  "name": "add-user-auth",
  "schemaName": "spec-driven",
  "artifacts": {
    "proposal": { "status": "done" },
    "specs": { "status": "done", "files": 1 },
    "design": { "status": "done" },
    "tasks": { "status": "done" }
  }
}
```

```typescript
// AI 解析结果
const schema = statusResult.schemaName;  // "spec-driven"
const allArtifactsReady = checkAllDone(statusResult.artifacts);  // true
```

##### Step 3: Get apply instructions

```bash
$ openspec instructions apply --change "add-user-auth" --json
```

**返回**：

```json
{
  "state": "ready",
  "contextFiles": {
    "proposal": "openspec/changes/add-user-auth/proposal.md",
    "specs": "openspec/changes/add-user-auth/specs/auth/spec.md",
    "design": "openspec/changes/add-user-auth/design.md",
    "tasks": "openspec/changes/add-user-auth/tasks.md"
  },
  "progress": {
    "total": 4,
    "complete": 0,
    "remaining": 4
  },
  "tasks": [
    {
      "id": "1.1",
      "description": "Create AuthMiddleware class",
      "completed": false
    },
    {
      "id": "1.2",
      "description": "Add JWT token validation",
      "completed": false
    },
    {
      "id": "1.3",
      "description": "Create login endpoint",
      "completed": false
    },
    {
      "id": "1.4",
      "description": "Add authentication to protected routes",
      "completed": false
    }
  ],
  "instruction": "Read the proposal, specs, design, and tasks. Implement each task one by one."
}
```

##### Step 4: Read context files

```typescript
// AI 读取所有上下文文件
const proposal = await readFile('openspec/changes/add-user-auth/proposal.md');
const specs = await readFile('openspec/changes/add-user-auth/specs/auth/spec.md');
const design = await readFile('openspec/changes/add-user-auth/design.md');
const tasksList = await readFile('openspec/changes/add-user-auth/tasks.md');

// 构建上下文理解
const context = {
  why: extractFromProposal(proposal),
  what: extractRequirements(specs),
  how: extractDesignDecisions(design),
  tasks: parseTaskList(tasksList)
};
```

##### Step 5: Show progress

**AI 输出**：

```markdown
## Implementing: add-user-auth (schema: spec-driven)

**Progress**: 0/4 tasks complete

**Context loaded**:
- Proposal: Why we need auth, scope definition
- Specs: JWT-based authentication with 30min timeout
- Design: Middleware pattern, bcrypt for passwords
- Tasks: 4 implementation steps

Starting implementation...
```

##### Step 6: Implement tasks (循环)

**Task 1.1: Create AuthMiddleware class**

```typescript
// AI 的思考过程
{
  task: "Create AuthMiddleware class",
  context: {
    from_specs: "System SHALL validate JWT tokens on protected routes",
    from_design: "Use Express middleware pattern, check Authorization header"
  },
  plan: {
    file: "src/auth/AuthMiddleware.ts",
    actions: [
      "Create class AuthMiddleware",
      "Add method validateToken(req, res, next)",
      "Check Authorization header",
      "Verify JWT using secret from env",
      "Call next() on success, return 401 on failure"
    ]
  }
}
```

**AI 生成代码**：

```typescript
// src/auth/AuthMiddleware.ts (新建)
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';

export class AuthMiddleware {
  static validateToken(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
    
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }
    
    const token = authHeader.substring(7);
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!);
      req.user = decoded;
      next();
    } catch (error) {
      return res.status(401).json({ error: 'Invalid token' });
    }
  }
}
```

**更新 tasks.md**：

```markdown
## Tasks

- [x] 1.1 Create AuthMiddleware class  ← 改为 [x]
- [ ] 1.2 Add JWT token validation
- [ ] 1.3 Create login endpoint
- [ ] 1.4 Add authentication to protected routes
```

**AI 输出**：

```markdown
Working on task 1/4: Create AuthMiddleware class
✓ Created src/auth/AuthMiddleware.ts
✓ Task 1.1 complete
```

**继续 Task 1.2, 1.3, 1.4...**（过程类似）

##### Step 7: Show completion status

**AI 输出**：

```markdown
## Implementation Complete

**Change:** add-user-auth
**Schema:** spec-driven
**Progress:** 4/4 tasks complete ✓

### Completed This Session
- [x] 1.1 Create AuthMiddleware class
- [x] 1.2 Add JWT token validation
- [x] 1.3 Create login endpoint
- [x] 1.4 Add authentication to protected routes

All tasks complete! You can archive this change with `/opsx:archive`.
```

### 6.2 边界情况处理

#### 情况 1：任务描述不清晰

**tasks.md**：

```markdown
- [ ] 1.1 Fix the bug
```

**AI 执行流程**：

```typescript
// AI 读到 "Fix the bug"
if (taskDescriptionIsVague(task)) {
  // 遵循 Guardrail: "If task is ambiguous, pause and ask"
  sendMessage(`
## Implementation Paused

**Task 1.1 is unclear**: "Fix the bug"

I need more information:
- Which bug are we fixing?
- What file should be modified?
- What's the expected behavior?

Please clarify or update the task description in tasks.md.
  `);
  return; // 停止执行
}
```

#### 情况 2：实施过程中发现设计问题

**AI 执行流程**：

```typescript
// 实施到一半
const implementation = analyzeTask(task, design);

if (implementation.conflictsWithDesign) {
  // 遵循 Guardrail: "If implementation reveals issues, pause and suggest artifact updates"
  sendMessage(`
## Implementation Paused

**Progress:** 2/4 tasks complete

### Issue Discovered
The design specifies using Redis for session storage, but Redis is not in package.json 
and setting it up would be complex.

**Options:**
1. Update design.md to use in-memory sessions (simpler for MVP)
2. Add Redis setup as a separate task
3. Use existing database for sessions

What would you like to do?
  `);
  return;
}
```

#### 情况 3：所有任务已完成

```bash
$ openspec instructions apply --change "add-user-auth" --json
```

**返回**：

```json
{
  "state": "all_done",
  "progress": { "total": 4, "complete": 4, "remaining": 0 }
}
```

**AI 执行**：

```typescript
if (instructions.state === "all_done") {
  sendMessage(`
## Implementation Already Complete

**Change:** add-user-auth
**Progress:** 4/4 tasks complete ✓

All tasks are already done! You can:
- Review the changes
- Archive with /opsx:archive
- Add more tasks if needed
  `);
  return;
}
```

---

## 7. 自定义命令指南

### 7.1 创建自定义 Command

理解了工作原理后，你可以创建自己的命令。

#### 示例：创建 `/opsx:test` 命令

**步骤 1：创建文件**

`/.cursor/commands/opsx-test.md`

```markdown
---
name: /opsx-test
id: opsx-test
category: Testing
description: Run tests for the current OpenSpec change
---

Run tests for the current OpenSpec change.

**Input**: Optionally specify a change name (e.g., `/opsx:test add-auth`). If omitted, auto-detect from context.

**Steps**

1. **Select the change**
   
   If no name provided, check conversation context or list available changes.

2. **Read the spec files**
   
   ```bash
   openspec status --change "<name>" --json
   ```
   
   From the status, find spec file paths.

3. **Extract test scenarios**
   
   For each spec.md file, find sections like:
   
   ```markdown
   #### Scenario: User login
   - GIVEN a valid user
   - WHEN they submit credentials
   - THEN they receive a token
   ```
   
   Build a list of all scenarios.

4. **Map scenarios to test files**
   
   For each scenario, find corresponding test file:
   - Search in `test/` or `__tests__/` directories
   - Match by name similarity
   - Or ask user if ambiguous

5. **Run tests**
   
   Execute test runner:
   ```bash
   npm test -- <test-file>
   ```

6. **Report results**
   
   Display:
   - Total scenarios: X
   - Passed: Y
   - Failed: Z
   - For each failure, show which spec requirement is violated

**Output Format**

```
## Test Results for: <change-name>

Spec: auth/spec.md
├─ ✓ Scenario: User login (test/auth/login.test.ts)
├─ ✓ Scenario: Token validation (test/auth/token.test.ts)
└─ ✗ Scenario: Password reset (test/auth/password.test.ts)
    Expected: 200 OK
    Got: 404 Not Found
    Spec requirement violated:
      "The system SHALL provide a password reset endpoint"

Overall: 2/3 scenarios passing (67%)
```

**Guardrails**
- Only run tests mentioned in specs
- Don't run the entire test suite
- Show clear mapping between specs and tests
- If tests fail, reference the specific spec requirement
- Pause if test files are missing
```

**步骤 2：重启 Cursor**

```bash
# Cursor 会在启动时扫描并注册新命令
# 重启后，/opsx:test 就可以使用了
```

**步骤 3：使用**

```
You: /opsx:test add-user-auth

AI: [按照你定义的 Steps 执行]
```

### 7.2 命令设计最佳实践

#### 原则 1：清晰的步骤分解

```markdown
❌ 不好的写法：
**Steps**
1. Process the change

✅ 好的写法：
**Steps**
1. **Identify the change**
   - Check user input
   - List available changes if needed
   
2. **Load context**
   - Run openspec status --json
   - Read artifact files
   
3. **Execute action**
   - [具体操作步骤]
```

#### 原则 2：明确的决策分支

```markdown
❌ 不好的写法：
1. Check if tasks exist

✅ 好的写法：
1. **Check task status**
   
   Run: `openspec status --json`
   
   **If no tasks found:**
   - Display message: "No tasks to implement"
   - Suggest: "Use /opsx:continue to create tasks"
   - Exit
   
   **If tasks found:**
   - Continue to step 2
```

#### 原则 3：错误处理指导

```markdown
**Guardrails**
- If file not found → show error, suggest creating it
- If command fails → display error, pause for guidance
- If ambiguous → ask user, never guess
- If blocked → explain why, offer options
```

#### 原则 4：标准化输出格式

```markdown
**Output Format**

```
## [Command Action]: <target>

**Status:** [In Progress / Complete / Failed]
**Details:**
- Point 1
- Point 2

[Results or next steps]
```
```

### 7.3 命令文件结构模板

```markdown
---
name: /opsx-<your-command>           # 命令名称（必须以 / 开头）
id: opsx-<your-command>              # 唯一 ID
category: <Category>                 # 分类: Workflow / Testing / Documentation 等
description: <简短描述>              # 一句话说明命令作用
---

<一段话描述命令的作用和用途>

**Input**: <说明命令接受的参数>

**Steps**

1. **<步骤名称>**
   
   <详细说明>
   
   ```bash
   <可选的命令示例>
   ```
   
   **If <条件>:**
   - <处理方式>

2. **<下一步骤>**
   
   [继续...]

**Output Format**

```
<展示命令执行后的输出格式>
```

**Guardrails**
- <约束条件 1>
- <约束条件 2>
- <错误处理规则>
```

### 7.4 调试自定义命令

#### 方法 1：查看 AI 是否读取了命令

```
You: /opsx:test

AI: [如果 AI 提示"不认识这个命令"]
  → Cursor 没有识别到命令文件
  → 检查:
    - 文件路径是否正确？(.cursor/commands/)
    - Frontmatter 格式是否正确？
    - 是否重启了 Cursor？
```

#### 方法 2：验证 Frontmatter 格式

```bash
# 手动验证 YAML 格式
$ head -n 7 .cursor/commands/opsx-test.md

---
name: /opsx-test      ← 必须以 / 开头
id: opsx-test         ← 不能有特殊字符
category: Testing     ← 首字母大写
description: Run tests for the current OpenSpec change  ← 简短清晰
---
```

#### 方法 3：观察 AI 执行过程

```
You: /opsx:test

AI: [开始执行]
    Selecting the change...          ← Step 1
    Reading spec files...            ← Step 2
    [如果卡在某一步]
    → 该步骤的描述不够清晰
    → 需要更详细的指导
```

---

## 8. 深入理解：为什么这样设计？

### 8.1 设计哲学

#### 哲学 1：文档优于代码

**传统方式**：

```typescript
// 需要编程
class ApplyCommand implements Command {
  async execute(args: string[]) {
    const change = args[0];
    const status = await this.checkStatus(change);
    // ... 100 行代码
  }
}
```

**OpenSpec 方式**：

```markdown
**Steps**
1. Check status: `openspec status --json`
2. Parse the returned JSON
3. Read context files
```

**为什么文档更好？**

- ✅ **可读性**：任何人都能理解，不需要编程背景
- ✅ **可维护性**：修改逻辑只需编辑文档，无需重新编译
- ✅ **AI 友好**：LLM 天然擅长理解自然语言
- ✅ **灵活性**：AI 可根据上下文灵活调整执行细节

#### 哲学 2：适配器解耦工具差异

**问题**：不同 AI 工具有不同的命令格式

| 工具 | 命令路径 | 格式要求 |
|------|----------|----------|
| Cursor | `.cursor/commands/opsx-apply.md` | YAML frontmatter |
| Claude Code | `.claude/commands/opsx/apply.md` | 简单 Markdown |
| Windsurf | `.windsurf/workflows/opsx-apply.md` | TOML frontmatter |

**解决方案**：适配器模式

```
统一模板 (1 份)
    ↓
┌───────┼───────┐
↓       ↓       ↓
Cursor  Claude  Windsurf
适配器  适配器  适配器
↓       ↓       ↓
不同格式的文件 (3 份)
```

**收益**：
- 维护成本：1 份模板 vs 20 份实现
- 一致性：所有工具的逻辑完全一致
- 扩展性：添加新工具只需写适配器

#### 哲学 3：声明式思维

**命令式（Imperative）**：

```python
# 告诉计算机"怎么做"
status = subprocess.run(['openspec', 'status', '--json'])
data = json.loads(status.stdout)
if 'tasks' in data:
    for task in data['tasks']:
        if not task['completed']:
            implement(task)
```

**声明式（Declarative）**：

```markdown
<!-- 告诉 AI "做什么" -->
1. Check status: `openspec status --json`
2. For each incomplete task, implement it
```

**AI 的优势**：
- 能理解"for each incomplete task"的含义
- 能自主决定如何"implement"
- 能处理异常情况（AI 的常识）

### 8.2 技术创新点

#### 创新 1：自然语言即编程语言

```markdown
**Steps**
1. **Select the change**
   If a name is provided, use it. Otherwise:
   - Infer from conversation context
   - Auto-select if only one active change exists
```

这段文字对 AI 来说就是：

```python
def select_change(user_input):
    if change_name_provided(user_input):
        return extract_name(user_input)
    elif can_infer_from_context():
        return infer_from_conversation()
    elif only_one_active_change():
        return auto_select()
    else:
        return prompt_user_to_select()
```

**关键**：AI 能将自然语言描述转换为执行逻辑。

#### 创新 2：动态指令注入

传统命令行工具的帮助文本：

```bash
$ git commit --help
usage: git commit [<options>] [--] <pathspec>...
...
```

这只是**说明**，不是**指令**。程序的逻辑是硬编码的。

OpenSpec 的命令文档：

```markdown
**Steps**
1. Run command X
2. Parse result Y
3. Do action Z
```

这是**可执行的指令**，AI 读取后直接执行。

#### 创新 3：模板 + 适配器架构

```
┌─────────────────────────────────────────────────────────┐
│              统一的内容模板（工具无关）                   │
│                                                         │
│  content: `                                            │
│    **Steps**                                           │
│    1. Select the change                                │
│    2. Check status                                     │
│    [所有工具共享的逻辑]                                 │
│  `                                                     │
└─────────────────────────────────────────────────────────┘
                      │
            ┌─────────┼─────────┐
            ↓         ↓         ↓
    ┌───────────┐ ┌──────────┐ ┌──────────┐
    │  Cursor   │ │  Claude  │ │ Windsurf │
    │  适配器   │ │  适配器  │ │  适配器  │
    └───────────┘ └──────────┘ └──────────┘
         │            │            │
         ↓            ↓            ↓
    formatFile()  formatFile()  formatFile()
         │            │            │
         ↓            ↓            ↓
    ┌─────────┐  ┌─────────┐  ┌─────────┐
    │ ---     │  │ # Title │  │ +++     │
    │ name: / │  │         │  │ name =  │
    │ id:     │  │ [content│  │ id =    │
    │ ---     │  │ ]       │  │ +++     │
    │         │  │         │  │         │
    │ [content│  │         │  │ [content│
    │ ]       │  │         │  │ ]       │
    └─────────┘  └─────────┘  └─────────┘
     Cursor       Claude      Windsurf
     格式         格式        格式
```

**收益**：

- 一次编写，处处运行
- 新工具只需添加适配器
- 内容更新自动同步到所有工具

---

## 9. 完整时序图

### 9.1 准备阶段（项目初始化）

```
时间  │  开发者        │  OpenSpec 源码    │  适配器           │  文件系统
──────┼───────────────┼──────────────────┼──────────────────┼─────────────
      │               │                  │                  │
T0    │ openspec init │                  │                  │
      ├──────────────>│                  │                  │
      │               │                  │                  │
T1    │               │ 加载模板          │                  │
      │               │ getOpsxApply     │                  │
      │               │ CommandTemplate()│                  │
      │               │ return {         │                  │
      │               │   content: "..." │                  │
      │               │ }                │                  │
      │               ├─────────────────>│                  │
      │               │  传递 template    │                  │
      │               │                  │                  │
T2    │               │                  │ cursorAdapter    │
      │               │                  │ .formatFile()    │
      │               │                  │ - 添加 frontmatter│
      │               │                  │ - 设置路径       │
      │               │                  ├─────────────────>│
      │               │                  │  写入文件         │
      │               │                  │                  │
T3    │               │                  │                  │ opsx-apply.md
      │               │                  │                  │ ✓ 已创建
      │               │                  │                  │
T4    │ 重启 Cursor   │                  │                  │
      ├──────────────────────────────────────────────────>│
      │               │                  │                  │ 扫描 commands/
      │               │                  │                  │
T5    │               │                  │                  │ 解析 frontmatter
      │               │                  │                  │ 注册命令
      │<──────────────────────────────────────────────────┤
      │  /opsx:apply 可用                                 │
```

### 9.2 执行阶段（运行时）

```
时间  │  用户          │  Cursor IDE      │  AI Agent        │  OpenSpec CLI
──────┼───────────────┼──────────────────┼──────────────────┼─────────────
      │               │                  │                  │
T0    │ /opsx:apply   │                  │                  │
      │ add-user-auth │                  │                  │
      ├──────────────>│                  │                  │
      │               │                  │                  │
T1    │               │ 匹配命令          │                  │
      │               │ "/opsx:apply"    │                  │
      │               │ ↓                │                  │
      │               │ 读取文件          │                  │
      │               │ opsx-apply.md    │                  │
      │               │                  │                  │
T2    │               │ 构造 prompt       │                  │
      │               │ [系统 prompt]     │                  │
      │               │ [项目上下文]      │                  │
      │               │ [命令内容] ←─────┤                  │
      │               │ [用户输入]        │                  │
      │               ├─────────────────>│                  │
      │               │  发送到 Claude    │                  │
      │               │                  │                  │
T3    │               │                  │ 接收 prompt      │
      │               │                  │ 解析 Steps       │
      │               │                  │                  │
T4    │               │                  │ 执行 Step 1      │
      │               │                  │ 确认变更名称      │
      │               │                  │ = "add-user-auth"│
      │               │                  │                  │
T5    │               │                  │ 执行 Step 2      │
      │               │<─────────────────┤ shell("openspec  │
      │               │  执行命令         │  status --json") │
      │               ├──────────────────────────────────>│
      │               │                  │                  │ 查询变更状态
      │               │                  │                  │
T6    │               │                  │                  │ 返回 JSON
      │               │                  │<─────────────────┤ { schema: ... }
      │               │                  │ 解析 schema      │
      │               │                  │                  │
T7    │               │                  │ 执行 Step 3      │
      │               │<─────────────────┤ shell("openspec  │
      │               │                  │  instructions    │
      │               │                  │  apply --json")  │
      │               ├──────────────────────────────────>│
      │               │                  │                  │ 生成 apply 指令
      │               │                  │                  │
T8    │               │                  │                  │ 返回:
      │               │                  │<─────────────────┤ - contextFiles
      │               │                  │                  │ - tasks
      │               │                  │                  │ - progress
      │               │                  │                  │
T9    │               │                  │ 执行 Step 4      │
      │               │<─────────────────┤ read_file()      │
      │               │  读取多个文件     │ - proposal.md    │
      │               ├─────────────────>│ - specs/...     │
      │               │  返回文件内容     │ - design.md     │
      │               │                  │ - tasks.md      │
      │               │                  │                  │
T10   │               │                  │ 执行 Step 6      │
      │               │                  │ (循环实施任务)    │
      │               │                  │                  │
T11   │               │                  │ Task 1.1         │
      │               │<─────────────────┤ write_file()     │
      │               │  创建新文件       │ AuthMiddleware   │
      │               ├─────────────────>│                  │
      │               │                  │                  │
T12   │               │                  │ 更新 tasks.md    │
      │               │<─────────────────┤ str_replace()    │
      │               │  修改 checkbox    │ [ ] → [x]        │
      │               ├─────────────────>│                  │
      │               │                  │                  │
T13   │               │                  │ Task 1.2, 1.3... │
      │               │                  │ [重复 T11-T12]   │
      │               │                  │                  │
T14   │               │                  │ 执行 Step 7      │
      │<──────────────┼──────────────────┤ 显示完成状态      │
      │  显示结果      │                  │                  │
```

### 9.3 关键交互点分析

#### 交互点 1：命令注入

```
Cursor 构造的实际 prompt (简化):

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
System: You are an AI assistant in Cursor IDE...

Context:
- Current file: src/index.ts
- Git branch: feature/add-auth
- Recent changes: [...]

[命令内容被注入到这里 ↓]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Implement tasks from an OpenSpec change.

**Steps**

1. **Select the change**
   If a name is provided, use it. Otherwise:
   - Infer from conversation context
   [完整的命令文档内容]

**Guardrails**
- Keep going through tasks until done or blocked
- Always read context files before starting
[所有的约束规则]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

User: /opsx:apply add-user-auth

[AI 开始执行]
```

**关键**：命令文档的内容成为 AI 的"操作系统"，指导其每一步行为。

#### 交互点 2：CLI 动态数据

```
AI 执行时需要动态数据：
- 当前有哪些变更？
- 变更使用什么 schema？
- 有哪些任务？
- 哪些已完成？

这些信息无法在命令文档中硬编码（每次都不同）

解决方案：CLI 作为运行时 API
```

**CLI 调用示例**：

```bash
$ openspec instructions apply --change "add-user-auth" --json
```

**返回的 JSON 数据**：

```json
{
  "state": "ready",
  "contextFiles": {
    "proposal": "openspec/changes/add-user-auth/proposal.md",
    "specs": "openspec/changes/add-user-auth/specs/auth/spec.md",
    "design": "openspec/changes/add-user-auth/design.md",
    "tasks": "openspec/changes/add-user-auth/tasks.md"
  },
  "progress": { "total": 4, "complete": 0, "remaining": 4 },
  "tasks": [
    { "id": "1.1", "description": "Create AuthMiddleware", "completed": false },
    { "id": "1.2", "description": "Add JWT validation", "completed": false },
    { "id": "1.3", "description": "Create login endpoint", "completed": false },
    { "id": "1.4", "description": "Add auth to routes", "completed": false }
  ],
  "instruction": "Read the context files and implement each task..."
}
```

**AI 如何使用这些数据**：

```typescript
// AI 的"代码"（概念上）
const instructions = JSON.parse(cliOutput);

// 动态获取文件路径
for (const [key, path] of Object.entries(instructions.contextFiles)) {
  contextData[key] = await readFile(path);
}

// 动态获取任务列表
for (const task of instructions.tasks.filter(t => !t.completed)) {
  await implementTask(task, contextData);
}
```

**设计优势**：
- ✅ 命令文档保持简洁（不包含具体数据）
- ✅ CLI 提供实时、准确的状态
- ✅ 同一个命令文档适用于所有变更

---

## 10. Command vs Skill 的关系

### 10.1 两者的定位

```
.cursor/commands/opsx-apply.md
  ↓
  作用: 触发入口 + 简要指令
  长度: 100-200 行
  内容: 核心步骤 + 基本约束
  
.cursor/skills/openspec-apply-change/SKILL.md
  ↓
  作用: 完整执行手册
  长度: 200-500 行
  内容: 详细逻辑 + 边界情况 + 错误处理
```

### 10.2 执行优先级

```
用户输入 /opsx:apply
       ↓
Cursor 识别命令
       ↓
读取 .cursor/commands/opsx-apply.md
       ↓
注入到 AI prompt
       ↓
AI 执行 Command 中的指令
       ↓
[可选] 如果 Command 引用了 Skill
       ↓
AI 主动读取 .cursor/skills/openspec-apply-change/SKILL.md
       ↓
获取更详细的指导
```

### 10.3 实际对比

**Command 文档片段**：

```markdown
6. **Implement tasks (loop until done or blocked)**

   For each pending task:
   - Show which task is being worked on
   - Make the code changes required
   - Mark task complete: `- [ ]` → `- [x]`
```

**Skill 文档可能包含的额外内容**：

```markdown
6. **Implement tasks (loop until done or blocked)**

   For each pending task:
   - Show which task is being worked on
   - Make the code changes required
   - Mark task complete: `- [ ]` → `- [x]`
   
   **Edge cases:**
   - If task depends on external service: pause and ask
   - If task conflicts with existing code: show conflict, suggest resolution
   - If task requires package installation: prompt user first
   
   **Error handling:**
   - Parse error: show error message, suggest fix
   - File not found: check if path is correct, offer to create
   - Permission error: explain issue, skip file
```

**使用建议**：

- **新手 AI**：应该同时参考 Command 和 Skill
- **有经验的 AI**：Command 通常已足够
- **复杂场景**：主动读取 Skill 获取更多指导

---

## 11. 扩展性分析

### 11.1 添加新命令

**流程**：

```
1. 在 OpenSpec 源码添加模板
   src/core/templates/workflows/my-command.ts
   
2. 导出模板函数
   export function getMyCommandTemplate(): CommandTemplate {
     return { ... };
   }
   
3. 注册到模板列表
   src/core/templates/index.ts:
   export { getMyCommandTemplate } from './workflows/my-command.js';
   
4. 用户运行 openspec init 或 openspec update
   → 自动为所有工具生成命令文件
```

### 11.2 添加新工具支持

**流程**：

```
1. 创建适配器
   src/core/command-generation/adapters/newtool.ts
   
2. 实现 ToolCommandAdapter 接口
   export const newtoolAdapter: ToolCommandAdapter = {
     toolId: 'newtool',
     getFilePath(commandId) {
       return `.newtool/commands/${commandId}.md`;
     },
     formatFile(content) {
       return `[newtool 的格式]`;
     }
   };
   
3. 注册适配器
   src/core/command-generation/index.ts:
   CommandAdapterRegistry.register(newtoolAdapter);
   
4. 添加到工具列表
   src/core/config.ts:
   AI_TOOLS.push({
     id: 'newtool',
     name: 'New Tool',
     adapter: newtoolAdapter
   });
```

### 11.3 自定义项目命令（不修改 OpenSpec）

**在项目中直接创建命令文件**：

```bash
# 1. 创建命令文件
mkdir -p .cursor/commands
cat > .cursor/commands/opsx-deploy.md << 'EOF'
---
name: /opsx-deploy
id: opsx-deploy
category: Deployment
description: Deploy the current change to staging
---

Deploy the current OpenSpec change to staging.

**Steps**
1. Get current change name
2. Verify all tasks complete
3. Run build: `npm run build`
4. Run deploy: `npm run deploy:staging`
5. Show deployment URL

**Guardrails**
- Only deploy if all tasks complete
- Verify build passes before deploy
EOF

# 2. 重启 Cursor
# 3. 使用 /opsx-deploy
```

**优势**：
- ✅ 无需修改 OpenSpec 源码
- ✅ 项目特定的命令
- ✅ 与 OpenSpec 命令一致的体验

---

## 12. 调试与故障排查

### 12.1 命令无法识别

**症状**：

```
You: /opsx:apply

AI: I don't recognize that command.
```

**排查清单**：

```
□ 检查文件是否存在
  $ ls -la .cursor/commands/opsx-apply.md
  
□ 检查 frontmatter 格式
  $ head -n 7 .cursor/commands/opsx-apply.md
  # 应该看到:
  # ---
  # name: /opsx-apply
  # ...
  
□ 检查 name 字段
  - 必须以 / 开头
  - 不能有空格
  - 使用 kebab-case
  
□ 重启 Cursor
  - 命令注册发生在启动时
  - 新增文件需要重启才能识别
```

### 12.2 命令执行异常

**症状**：

```
You: /opsx:apply

AI: [开始执行]
    Error: openspec: command not found
```

**排查清单**：

```
□ OpenSpec CLI 是否安装？
  $ which openspec
  $ openspec --version
  
□ 命令文档中的 shell 命令是否正确？
  检查 Steps 中的 bash 命令
  
□ 项目是否初始化过 OpenSpec？
  $ ls openspec/
  # 应该看到 specs/ 和 changes/ 目录
```

### 12.3 AI 未按预期执行

**症状**：

```
You: /opsx:apply

AI: [执行了，但没有完全按照 Steps]
    跳过了某些步骤
    或者输出格式不对
```

**可能原因**：

1. **命令文档不够明确**

```markdown
❌ 模糊的指令：
1. Process the files

✅ 明确的指令：
1. **Read context files**
   For each file in contextFiles:
   - Read the file content
   - Parse the markdown structure
   - Extract relevant sections
```

2. **缺少约束条件**

```markdown
添加 Guardrails:
- MUST read all context files before implementing
- NEVER skip tasks
- ALWAYS update task checkbox after completion
```

3. **步骤顺序不清晰**

```markdown
使用明确的编号和依赖关系:
1. First do X
2. After step 1 completes, do Y
3. Only if Y succeeds, do Z
```

### 12.4 调试技巧

#### 技巧 1：模拟 AI 执行

手动按照命令文档的 Steps 执行：

```bash
# Step 1: Select change
echo "change = add-user-auth"

# Step 2: Check status
openspec status --change "add-user-auth" --json

# Step 3: Get apply instructions
openspec instructions apply --change "add-user-auth" --json

# 如果某一步失败，说明命令文档的指令有问题
```

#### 技巧 2：查看 AI 的 tool calls

在 Cursor 中查看 AI 执行了哪些操作：

```
AI Response:
[Tool] Shell: openspec status --change "add-user-auth" --json
[Tool] Read: openspec/changes/add-user-auth/proposal.md
[Tool] Read: openspec/changes/add-user-auth/design.md
[Tool] Write: src/auth/AuthMiddleware.ts
[Tool] StrReplace: openspec/changes/add-user-auth/tasks.md
```

对比命令文档的 Steps，看是否一致。

#### 技巧 3：增强日志输出

在命令文档中添加调试输出：

```markdown
**Steps**

1. **Select the change**
   
   [Debug] Display: "Step 1: Selecting change"
   [Debug] Show: changeName value
   
   If a name is provided, use it...
```

---

## 13. 最佳实践总结

### 13.1 命令设计原则

#### ✅ DO（应该做）

```markdown
1. **明确的步骤分解**
   - 每个步骤只做一件事
   - 使用清晰的小标题
   - 提供具体的命令示例

2. **完整的约束说明**
   - 在 Guardrails 中列出所有约束
   - 说明何时应该暂停
   - 说明何时应该询问用户

3. **标准化的输出**
   - 提供 Output Format 模板
   - 统一进度显示方式
   - 一致的错误消息格式

4. **错误处理指导**
   - 列出可能的错误场景
   - 为每种错误提供处理方式
   - 永远不要让 AI "猜测"

5. **上下文感知**
   - 使用 "from conversation context" 等表达
   - 允许 AI 根据之前的对话调整
   - 提供默认行为和覆盖方式
```

#### ❌ DON'T（不应该做）

```markdown
1. **不要硬编码具体值**
   ❌ "Read file: src/auth/middleware.ts"
   ✅ "Read the file from contextFiles.middleware"

2. **不要假设状态**
   ❌ "Task list exists in tasks.md"
   ✅ "Check if tasks.md exists, if not suggest creating it"

3. **不要省略错误处理**
   ❌ "Run command X"
   ✅ "Run command X. If it fails, show error and pause."

4. **不要使用模糊语言**
   ❌ "Process the documents"
   ✅ "For each file in the list, apply transformations A, B, C"

5. **不要忽略用户体验**
   ❌ 直接开始执行
   ✅ "Announce which change is being used"
```

### 13.2 命令文档结构模板

```markdown
---
name: /opsx-<command-name>
id: opsx-<command-name>
category: <Category>
description: <一句话描述>
---

<一段话说明命令的作用>

**Input**: <参数说明>

**Prerequisites** (可选)
- <前置条件 1>
- <前置条件 2>

**Steps**

1. **<步骤 1 名称>**
   
   <详细说明>
   
   ```bash
   <示例命令>
   ```
   
   Parse the result:
   - Field A means X
   - Field B means Y
   
   **If <条件 1>:**
   - <处理方式 1>
   
   **If <条件 2>:**
   - <处理方式 2>

2. **<步骤 2 名称>**
   
   [继续...]

**Output Format**

```
<期望的输出格式示例>
```

**Guardrails**
- <约束 1>
- <约束 2>
- <错误处理规则>
- <暂停条件>

**Error Handling** (可选)

| Error | Cause | Solution |
|-------|-------|----------|
| <错误 1> | <原因> | <处理方式> |

**Integration** (可选)

This command works with:
- <相关命令 1>
- <相关命令 2>
```

### 13.3 测试命令文档

#### 测试清单

```
□ 人类可读性测试
  - 非技术人员能否理解命令的作用？
  - 步骤描述是否清晰无歧义？
  
□ AI 可执行性测试
  - 每个步骤都包含足够的信息吗？
  - 分支逻辑是否完整？
  - 错误场景是否覆盖？
  
□ 实际执行测试
  - 在真实项目中运行命令
  - 观察 AI 是否按预期执行
  - 检查边界情况处理
  
□ 一致性测试
  - 输出格式是否与其他命令一致？
  - 术语使用是否统一？
  - 风格是否匹配项目规范？
```

---

## 14. 常见问题

### Q1: Command 文档和 Skill 文档有什么区别？

**A**: 内容基本相同，但作用不同：

- **Command**：Cursor 通过 frontmatter 识别为 slash command，用户可以通过 `/opsx:apply` 触发
- **Skill**：AI 可以主动读取的详细指南，通常包含更多细节

在 OpenSpec 1.2+ 版本中，两者内容趋于一致，主要差异在触发方式。

### Q2: 为什么要用 Markdown 而不是 JSON/YAML 配置？

**A**: Markdown 更适合描述复杂逻辑：

```markdown
✅ Markdown (自然语言):
"If a name is provided, use it. Otherwise, infer from context or prompt user."

❌ JSON (结构化数据):
{
  "condition": "name_provided",
  "then": "use_name",
  "else": {
    "try": "infer_from_context",
    "fallback": "prompt_user"
  }
}
```

AI 能更好地理解和执行自然语言描述的逻辑。

### Q3: 能否动态修改命令逻辑？

**A**: 可以，直接编辑命令文件：

```bash
# 修改命令文档
vim .cursor/commands/opsx-apply.md

# 修改 Steps 或 Guardrails

# 无需重启，下次执行时 Cursor 会读取最新内容
```

**注意**：如果修改了 frontmatter 的 `name` 字段，需要重启 Cursor。

### Q4: Command 能否调用其他 Command？

**A**: 可以，在步骤中建议执行其他命令：

```markdown
**Steps**

1. **Check prerequisites**
   
   If prerequisites missing:
   - Suggest running `/opsx:setup` first
   - Pause and wait

2. **Continue with main logic**
   [...]
```

AI 会理解这个提示，并建议用户先运行 `/opsx:setup`。

### Q5: 如何处理长时间运行的任务？

**A**: 在命令文档中提供进度反馈指导：

```markdown
6. **Implement tasks (loop)**
   
   For each task:
   - Show: "Working on task N/M: <description>"
   - [Execute]
   - Show: "✓ Task N complete"
   
   This provides continuous feedback for long operations.
```

---

## 15. 与其他系统的对比

### 15.1 vs Make / Shell Scripts

| 维度 | Make/Shell | OpenSpec Command |
|------|------------|------------------|
| **语法** | Shell 语法 | 自然语言 |
| **执行者** | Shell 解释器 | AI 代理 |
| **灵活性** | 固定逻辑 | AI 可适应上下文 |
| **跨平台** | 需要适配 | 文档跨平台 |
| **可读性** | 需要编程知识 | 任何人可读 |

### 15.2 vs GitHub Actions / CI配置

| 维度 | GitHub Actions | OpenSpec Command |
|------|----------------|------------------|
| **触发方式** | Git 事件 | 用户输入 |
| **执行环境** | 远程 runner | 本地 AI |
| **配置格式** | YAML 配置 | Markdown 文档 |
| **灵活性** | 固定 workflow | AI 可动态调整 |

### 15.3 vs Cursor Rules

| 维度 | Cursor Rules | OpenSpec Command |
|------|--------------|------------------|
| **作用** | 持久的 AI 行为约束 | 一次性任务执行 |
| **触发** | 自动应用到所有对话 | 用户主动调用 |
| **范围** | 全局或文件级 | 单个命令 |
| **内容** | 编码风格、项目约定 | 具体任务步骤 |

**组合使用**：

```
.cursorrules           → 定义项目的基本规范
  ↓
.cursor/commands/      → 定义具体任务的执行步骤
  ↓
AI 执行时同时遵守两者
```

---

## 16. 总结

### 16.1 核心原理回顾

```
┌───────────────────────────────────────────────────────────┐
│          OpenSpec Command 的工作原理                       │
├───────────────────────────────────────────────────────────┤
│                                                           │
│  1. 文档即协议                                            │
│     Markdown 文档定义 AI 的执行逻辑                       │
│                                                           │
│  2. Frontmatter 识别                                      │
│     Cursor 通过 YAML 元数据识别 slash command            │
│                                                           │
│  3. 内容注入                                              │
│     命令文档内容被注入到 AI prompt                        │
│                                                           │
│  4. 自然语言执行                                          │
│     AI 理解 Steps 并转换为实际操作                        │
│                                                           │
│  5. 动态数据结合                                          │
│     OpenSpec CLI 提供运行时数据                           │
│                                                           │
│  6. 适配器解耦                                            │
│     统一模板支持多种 AI 工具                              │
│                                                           │
└───────────────────────────────────────────────────────────┘
```

### 16.2 技术栈总览

```
┌─────────────────────────────────────────────────────────┐
│                    技术组件                              │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  模板定义      TypeScript 函数                          │
│                返回 CommandTemplate 对象                │
│                                                         │
│  适配器        TypeScript 类                            │
│                实现 ToolCommandAdapter 接口             │
│                                                         │
│  生成器        TypeScript 函数                          │
│                组合模板 + 适配器 → 文件                  │
│                                                         │
│  命令文件      Markdown + YAML frontmatter              │
│                存储在 .cursor/commands/                 │
│                                                         │
│  AI 识别       Cursor IDE 内部逻辑                      │
│                扫描、解析、注册命令                      │
│                                                         │
│  AI 执行       Claude LLM                               │
│                理解自然语言 → 执行操作                   │
│                                                         │
│  运行时 API    OpenSpec CLI                             │
│                提供动态数据（JSON 格式）                 │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### 16.3 设计创新点

1. **文档驱动架构**：用文档而非代码定义系统行为
2. **自然语言编程**：利用 LLM 的理解能力，降低门槛
3. **适配器解耦**：一次编写，多工具运行
4. **声明式 + 动态**：固定步骤 + 运行时数据
5. **可扩展性**：用户可自定义命令，无需修改源码

### 16.4 关键要点

**从文档到执行的核心路径**：

```
OpenSpec 模板
    ↓ (定义内容)
适配器格式化
    ↓ (生成文件)
Cursor 识别
    ↓ (注册命令)
用户触发
    ↓ (输入 /opsx:apply)
内容注入 prompt
    ↓ (传递给 AI)
AI 理解并执行
    ↓ (读取 Steps)
CLI 提供数据
    ↓ (动态信息)
代码被修改
    ↓ (完成任务)
```

**理解这个流程，你就理解了 OpenSpec 如何实现"用文档驱动 AI 执行复杂任务"的魔法。**

---

## 参考资源

- **OpenSpec 源码**：`opensrc/repos/github.com/Fission-AI/OpenSpec/`
- **模板定义**：`src/core/templates/workflows/*.ts`
- **适配器实现**：`src/core/command-generation/adapters/*.ts`
- **命令示例**：`.cursor/commands/opsx-*.md`
- **使用指南**：`docs/ABOUT_OPENSPEC_USAGE.md`
- **架构设计**：`docs/ABOUT_OPENSPEC.md`

---

**文档版本**：v1.0  
**更新日期**：2026-03-04  
**适用版本**：OpenSpec 1.2.0+
