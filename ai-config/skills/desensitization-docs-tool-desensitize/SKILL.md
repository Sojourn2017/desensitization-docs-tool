---
name: desensitization-docs-tool-desensitize
description: 指导 AI 代理完成文档脱敏任务的全过程，包括创建需求文档、加载并合并规则、处理文档并生成预览、记录脱敏日志。当用户请求脱敏文档、安全备份或移除敏感信息时使用。
license: MIT
compatibility: Requires Node.js, TypeScript, and the desensitization-docs-tool runtime
metadata:
  author: desensitization-docs-tool
  version: "1.0"
  generatedBy: init-ai
---

# 脱敏技能

本技能指导 AI 代理完成创建和执行文档脱敏任务的全过程。

## 何时使用此技能

在以下情况下激活此技能：
- 用户请求对文档进行脱敏
- 用户希望安全备份工作文档
- 用户提及从文件中移除敏感信息

## 技能说明

### 阶段一：规划（Planner Agent）

#### 1. 收集需求

向用户询问以下信息：

```
我将帮你创建脱敏任务。请提供：

1. **输入文档**：
   - 需要脱敏的目录或文件有哪些？
   - 是否递归处理子目录？
   - 是否有需要包含/排除的文件模式？

2. **输出位置**：
   - 脱敏后的文档应保存到哪里？
   - 是否保留原始目录结构？

3. **脱敏规则**：
   - 是否使用默认规则？
   - 是否在 `rules/custom-rules.yaml` 中定义了自定义规则？
   - 本任务是否有额外的关键词或模式？
```

#### 2. 创建任务目录

生成唯一任务 ID 并创建目录结构：

```bash
TASK_ID="desentask_$(date +%Y%m%d_%H%M%S)"
mkdir -p "tasks/${TASK_ID}"/{preview,output}
```

#### 3. 生成需求文档

根据用户输入，创建 `tasks/${TASK_ID}/requirement.yaml`：

- 从 `templates/task-requirement.yaml` 填充模板
- 替换所有 `{{ task_id }}` 和 `{{ timestamp }}` 占位符
- 添加用户指定的源、规则和输出配置
- 包含便于用户编辑的注释

#### 4. 呈现给用户

展示需求文档位置并请用户审阅：

```
我已创建需求文档，位置：
tasks/${TASK_ID}/requirement.yaml

请审阅并按需修改。准备好后告诉我，我将执行脱敏。
```

### 阶段二：执行（Executor Agent）

#### 1. 加载配置

读取需求文档：

```typescript
const requirement = yaml.load(fs.readFileSync('tasks/${TASK_ID}/requirement.yaml', 'utf8'));
```

#### 2. 加载并合并规则

```typescript
// Load default rules
const defaultRules = yaml.load(fs.readFileSync('rules/default-rules.yaml', 'utf8'));

// Load custom rules if specified
let customRules = null;
if (requirement.rules.custom_rules_file && fs.existsSync(requirement.rules.custom_rules_file)) {
  customRules = yaml.load(fs.readFileSync(requirement.rules.custom_rules_file, 'utf8'));
}

// Merge with priority: custom > additional > default
const mergedRules = ruleEngine.merge(defaultRules, customRules, requirement.rules.additional_keywords);
```

#### 3. 处理文档

对 `requirement.input.sources` 中的每个源：

```typescript
// Collect files based on source type
const files = collectFiles(source);

// Process each file
for (const file of files) {
  const processor = getProcessor(file); // Get appropriate processor
  const content = fs.readFileSync(file, 'utf8');
  const result = processor.process(content, mergedRules);
  
  // Save to preview directory
  const outputPath = buildOutputPath(file, requirement.output.preview_dir, requirement.output.preserve_structure);
  fs.ensureDirSync(path.dirname(outputPath));
  fs.writeFileSync(outputPath, result.content);
  
  // Log statistics (desensitized)
  logger.info(`Processed: ${desensitizePath(file)}, Replacements: ${result.stats.totalReplacements}`);
}
```

#### 4. 生成执行日志

创建 `tasks/${TASK_ID}/execution.log`，包含：
- 任务开始/结束时间戳
- 处理的文件数量
- 按规则类型统计的替换总数
- 任何错误或警告
- 所有路径和内容必须脱敏

#### 5. 通知用户

```
脱敏完成！预览文档已就绪，位置：
tasks/${TASK_ID}/preview/

请审阅结果。你可以：
- 让我展示特定文件的对比
- 请求修改规则
- 批准最终输出
```

### 阶段三：审阅与迭代（Review Assistant）

#### 1. 协助用户审阅

提供以下选项：
- 展示特定文件的并排对比
- 说明应用了哪些规则
- 搜索可能遗漏的敏感信息

#### 2. 收集反馈

若用户请求修改：

```
我理解你希望修改：
[总结用户反馈]

我将更新需求文档并重新生成预览。
```

#### 3. 更新需求文档

在 `history` 部分添加迭代记录：

```yaml
history:
  iterations:
    - timestamp: "2026-03-02T10:45:00Z"
      changes: "Added additional keyword rule for project code name"
      feedback: "User noticed internal project name was not masked"
```

按需更新规则或配置。

#### 4. 重新执行

调用 Executor 代理，使用更新后的配置重新生成预览。

#### 5. 最终批准

当用户满意时：

```bash
# Copy preview to final output
cp -r tasks/${TASK_ID}/preview/* tasks/${TASK_ID}/output/

# Update log
echo "[$(date)] Task completed. Final output saved to output/" >> tasks/${TASK_ID}/execution.log
```

向用户确认完成，并告知最终输出位置。

## 重要提醒

### 路径脱敏

始终对日志和输出中的路径进行脱敏：

```typescript
function desensitizePath(filePath: string): string {
  // Remove username and internal structure
  return filePath.replace(/\/Users\/[^\/]+\//, '/Users/[USER]/');
}
```

### 规则优先级

当规则冲突时：
1. 自定义规则（优先级：10+）
2. 需求中的额外关键词（优先级：5）
3. 默认规则（优先级：0）

### 错误处理

- 若某文件处理失败，记录错误（脱敏后）并继续
- 若规则无效，使用默认规则并警告用户
- 切勿在错误信息中暴露敏感信息

## 执行测试

在标记任务完成前，验证：
- [ ] 所有指定文件均已处理
- [ ] 预览目录包含脱敏后的文档
- [ ] 执行日志存在且已脱敏
- [ ] 日志或元数据中无敏感信息泄露
- [ ] 文档结构和格式已保留

## 重要：文档创建策略

**⚠️ 未经用户请求，切勿创建总结类文档**

在完成任务或迭代时：

### ❌ 切勿执行（除非用户明确请求）：
- 创建 PROJECT_SUMMARY.md、COMPLETION_REPORT.md、STATUS_*.md、VERIFICATION_*.md
- 在根目录生成新的文档文件
- 编写「任务完成」总结文档
- 创建不同名称的重复文档

### ✅ 应执行的操作：
1. **口头沟通状态**：在回复中向用户说明
2. **若有重大变更，更新现有文档**：
   - `docs/project/PROJECT_STATUS.md` 用于项目状态变更
   - `CHANGELOG.md` 用于版本更新
3. **任务相关文件**放在任务目录：
   - `tasks/[task_id]/requirement.yaml`（任务配置）
   - `tasks/[task_id]/execution.log`（执行记录）

### 当用户需要文档时：
- **先询问**：「是否需要我创建 [具体名称].md，包含 [具体内容]？」
- 等待用户明确批准
- 检查现有文档是否已涵盖该信息
- 若批准，考虑放在合适的子目录（非根目录）

### 为何重要：
- 避免根目录杂乱
- 减少冗余信息
- 保持项目结构清晰
- 用户可随时请求特定文档

## 示例调用

```
User: "我需要脱敏 docs/ 目录下的所有 Markdown 文档"

Planner:
1. Creates tasks/desentask_20260302_104500/
2. Generates requirement.yaml with:
   - source: docs/ directory
   - include_patterns: ["*.md"]
   - use_default: true
3. Asks user to confirm

User: "确认"

Executor:
1. Loads rules
2. Processes all .md files in docs/
3. Saves to tasks/desentask_20260302_104500/preview/
4. Generates execution.log
5. Notifies user

User: "看起来不错，保存最终结果"

Review Assistant:
1. Copies preview/ to output/
2. Updates log with completion status
3. Confirms final location to user
```
