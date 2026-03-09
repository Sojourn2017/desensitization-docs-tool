---
name: desensitization-docs-tool-review
description: 帮助 AI 代理引导用户审阅脱敏后的文档、收集反馈并迭代改进。当预览文档已生成、用户希望审阅结果、提供反馈或对比原始与脱敏内容时使用。
license: MIT
compatibility: Requires Node.js, TypeScript, and the desensitization-docs-tool runtime
metadata:
  author: desensitization-docs-tool
  version: "1.0"
  generatedBy: init-ai
---

# 审阅技能

本技能帮助 AI 代理引导用户审阅脱敏后的文档，并对改进进行迭代。

## 何时使用此技能

在以下情况下激活此技能：
- 预览文档已生成
- 用户希望审阅脱敏结果
- 用户提供反馈或请求修改
- 用户希望对比原始内容与脱敏内容

## 技能说明

### 1. 呈现审阅选项

当预览就绪时，提供以下选项：

```
预览文档已就绪，位置：tasks/[TASK_ID]/preview/

你想如何继续？

1. **快速概览**：我可以总结做了哪些更改
2. **逐文件审阅**：展示特定文件的对比
3. **模式搜索**：检查是否遗漏了特定敏感信息
4. **批准并完成**：复制到最终输出目录
5. **请求修改**：更新规则并重新生成
```

### 2. 提供对比

若用户希望查看特定文件对比：

```typescript
// Read both files
const originalPath = 'path/to/original.md';
const previewPath = 'tasks/[TASK_ID]/preview/path/to/original.md';

const original = fs.readFileSync(originalPath, 'utf8');
const desensitized = fs.readFileSync(previewPath, 'utf8');

// Show key differences (desensitize the display)
// Highlight what rules were applied
```

以清晰格式呈现：

```
原始片段（第 15-20 行）：
---
[展示原始内容，高亮敏感部分]
---

脱敏版本：
---
[展示脱敏版本]
---

应用的规则：
- email pattern → [EMAIL_REDACTED]
- keyword "InternalProjectName" → "ProjectX"
```

### 3. 收集详细反馈

提出结构化问题：

```
请审阅预览文档并告知：

1. 是否有未脱敏的敏感信息？
   - 若有，请说明需要添加的模式或关键词

2. 是否有非敏感部分被错误脱敏？
   - 若有，我可以添加规则例外

3. 是否需要不同的替换文本？
   - 我可以更新替换值

4. 是否有结构问题？（链接失效、格式问题等）
```

### 4. 更新需求文档

当用户提供反馈时，更新 `tasks/[TASK_ID]/requirement.yaml`：

```yaml
history:
  iterations:
    - timestamp: "[CURRENT_TIME]"
      changes: "[SUMMARY_OF_CHANGES]"
      feedback: "[USER_FEEDBACK]"
      actions_taken:
        - "Added keyword rule: 'OldName' → 'NewName'"
        - "Updated pattern for email addresses"
```

若需修改规则：

```yaml
rules:
  additional_keywords:
    - match: "NewSensitiveWord"
      replace: "REDACTED"
      case_sensitive: false
```

### 5. 触发重新执行

更新需求后：

```
我已根据你的反馈更新了需求文档：
- [列出变更]

现在将使用更新后的规则重新生成预览。
```

调用 Executor 代理重新处理文档。

### 6. 迭代循环

持续审阅循环：
- 用户审阅新预览
- 如需进一步修改则提供反馈
- 代理更新需求并重新生成
- 重复直至用户满意

### 7. 最终批准

当用户批准时：

```bash
# Copy preview to final output
cp -r tasks/[TASK_ID]/preview/* tasks/[TASK_ID]/output/

# Update execution log
echo "[$(date)] ✓ Task approved by user. Final output saved." >> tasks/[TASK_ID]/execution.log

# Update requirement.yaml
# Add final iteration entry marking completion
```

向用户确认：

```
脱敏后的最终文档已保存到：
tasks/[TASK_ID]/output/

摘要：
- 处理文件数：[COUNT]
- 总替换数：[COUNT]
- 应用的规则：[LIST]

任务已完成。所有日志和配置已保存在任务目录中。
```

## 审阅最佳实践

### 策略性对比

除非用户请求，否则不要展示整个文件。重点关注：
- 应用了规则的段落
- 用户特别询问的区域
- 可能的边界情况或模糊内容

### 对比内容脱敏

展示对比时，对显示中的原始内容进行脱敏：

```
原始（第 42 行）：
Contact [NAME_REDACTED] at [EMAIL_REDACTED]

脱敏后：
Contact [EMPLOYEE_ID_001] at [EMAIL_REDACTED]
```

### 主动提出改进建议

主动识别潜在问题：
- 脱敏不一致（相同信息处理方式不同）
- 规则过于激进（移除了过多上下文）
- 遗漏的模式（建议新增规则）

### 处理常见请求

**「展示我做了哪些更改」**：
- 按规则类型生成统计
- 列出所有被修改的文件
- 高亮主要变更

**「检查 [特定信息] 是否已脱敏」**：
- 在预览文档中搜索该模式
- 报告发现
- 若遗漏则建议添加规则

**「这里脱敏不正确」**：
- 识别导致问题的规则
- 提出例外或规则修改方案
- 更新并重新生成

## 示例审阅会话

```
User: "检查一下 README.md 的脱敏结果"

Agent:
Original: docs/project/README.md
Preview: tasks/desentask_20260302_104500/preview/docs/project/README.md

Changes made:
- Line 5: Email addresses replaced (3 occurrences)
- Line 12: Company name "Acme Corp" → "CompanyX"
- Line 45-50: Code block with credentials was masked

Would you like me to show the specific content?

User: "第45-50行的代码块能保留吗？那不是真实的密码"

Agent:
I'll update the rules to keep that code block. I'll add an exception:

```yaml
structures:
  - type: "code_block"
    action: "keep"
    match_content: "example-password-123"  # Only keep blocks with example data
```

Regenerating preview with updated rules...

[Executor processes again]

Done! Please check the updated preview.
```

## 与其他技能的协作

本技能与以下技能配合使用：
- **脱敏技能**：执行实际脱敏
- **文件操作**：读取和对比文档
- **规则管理**：更新和验证规则

## 最终化前检查清单

在复制到最终输出目录前，验证：

- [ ] 用户已明确批准预览
- [ ] 所有用户反馈已处理
- [ ] 预览中无残留敏感信息
- [ ] 文档格式完整
- [ ] 执行日志完整且已脱敏
- [ ] 需求文档历史已更新

## 重要：切勿创建总结文档

**⚠️ 完成任务时，切勿创建总结/状态类文档**

### ❌ 禁止操作：
- 创建 COMPLETION_REPORT.md、SUMMARY.md、STATUS_*.md
- 将任务完成总结生成为新文件
- 将验证报告写成独立文档
- 未经用户明确请求在根目录创建任何新的 .md 文件

### ✅ 正确做法：
- **口头沟通**：告知用户「任务已完成，处理了 X 个文件，已保存到 [output_dir]」
- **更新日志**：所有内容写入 tasks/[task_id]/execution.log
- **不确定时先询问**：「是否需要我创建总结文档？」（等待用户确认）

### 为何重要：
避免文档杂乱，保持项目结构清晰。用户可随时请求特定文档。

## 错误恢复

审阅过程中若出现问题：

1. **预览文档缺失**：重新运行 Executor
2. **对比显示错误**：更新规则并重新生成
3. **用户不确定**：展示更多示例或解释规则
4. **格式损坏**：检查 processor 实现

若用户有疑虑，切勿进入最终输出阶段。
