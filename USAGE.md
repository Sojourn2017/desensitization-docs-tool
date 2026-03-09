# 使用指南

本指南详细说明如何使用文档脱敏工具。

## 面向用户：与 AI 代理协作

### 开始新的脱敏任务

**步骤 1：发起对话**

直接告诉 AI 您想要脱敏什么：

```
"我需要脱敏 docs/ 目录下的所有 Markdown 文档，准备分享给外部团队"
```

**步骤 2：AI 创建需求文档**

AI（规划代理）将会：
- 如有需要询问澄清问题
- 创建带时间戳的新任务目录
- 生成需求文档
- 向您展示位置

**步骤 3：审核并修改**

打开需求文档（例如 `tasks/desentask_20260302_103000/requirement.yaml`）并：
- 验证输入源是否正确
- 检查脱敏规则
- 添加您文档特定的附加关键词
- 调整输出设置

**步骤 4：确认执行**

告诉 AI：

```
"确认，开始执行脱敏"
```

**步骤 5：审核预览**

AI 生成预览文档。您可以：
- 要求查看特定文件的对比
- 检查是否遗漏敏感信息
- 请求修改规则

示例：

```
"显示 README.md 的脱敏对比"
"我发现还有 '内部代号' 没有脱敏，需要添加"
```

**步骤 6：根据需要迭代**

如果需要更改：

```
"请添加一个规则，将 '内部代号' 替换为 'InternalCode'"
```

AI 将会：
- 更新需求文档
- 重新生成预览
- 向您展示更新后的结果

**步骤 7：最终确认**

当满意时：

```
"预览没问题，保存最终结果"
```

AI 将预览复制到最终输出目录。

## 常见场景

### 场景 1：快速备份

```
用户: "快速脱敏 myproject/ 目录，我要备份"

AI: 使用默认设置创建任务，立即执行

用户: "看起来不错，保存"

AI: 完成最终输出
```

### 场景 2：仔细审核

```
用户: "我需要脱敏一些文档，但要仔细检查"

AI: 创建需求文档

用户: [审核并修改 requirement.yaml]

用户: "执行"

AI: 生成预览

用户: "显示所有文件的修改统计"

AI: 显示统计信息

用户: "README.md 的第10行那个邮箱不应该脱敏"

AI: 添加例外规则，重新生成

用户: "现在可以了，保存"

AI: 完成最终确认
```

### 场景 3：批量处理

```
用户: "脱敏这三个目录：docs/, notes/, reports/"

AI: 创建包含三个源的需求文档

用户: "docs/ 用标准规则，notes/ 保留代码块，reports/ 额外脱敏公司名"

AI: 为每个源配置不同规则

用户: "执行并告诉我统计信息"

AI: 处理并显示详细统计
```

## 高级用法

### 自定义规则文件

创建 `rules/custom-rules.yaml` 并添加您组织特定的模式：

```yaml
version: "1.0"
priority: 10

keywords:
  # 公司名称
  - match: "YourCompany Inc."
    replace: "CompanyX"
    
  # 产品名称
  - match: "ProductCodename"
    replace: "ProductX"
    
  # 人员
  - match: "CEO Name"
    replace: "ExecutiveA"

patterns:
  # 员工 ID
  - name: "employee_id"
    pattern: '\b[Ee][Mm][Pp]-\d{5,6}\b'
    replacement: "[EMPLOYEE_ID]"
    
  # 内部工单引用
  - name: "jira_ticket"
    pattern: '\b[A-Z]{2,5}-\d{1,5}\b'
    replacement: "[TICKET_REDACTED]"
```

### 临时规则

对于一次性脱敏，可在需求文档中直接添加规则：

```yaml
rules:
  use_default: true
  additional_keywords:
    - match: "Temporary Sensitive Term"
      replace: "TST"
```

这些规则仅应用于此特定任务。

### 选择性处理

仅处理特定文件类型：

```yaml
input:
  sources:
    - type: "directory"
      path: "docs/"
      recursive: true
      include_patterns: ["*.md", "*.markdown"]
      exclude_patterns: ["**/draft/**", "**/private/**"]
```

### 保留目录结构

```yaml
output:
  preserve_structure: true  # 保持原始文件夹层级
```

结果：
```
docs/guide/intro.md → output/docs/guide/intro.md
docs/api/reference.md → output/docs/api/reference.md
```

或扁平化：

```yaml
output:
  preserve_structure: false  # 所有文件在输出根目录
```

结果：
```
docs/guide/intro.md → output/intro.md
docs/api/reference.md → output/reference.md
```

## 理解日志

日志会自动脱敏。示例：

```
[2026-03-02 10:30:15] INFO: 开始脱敏任务：desentask_20260302_103000
[2026-03-02 10:30:15] INFO: 描述：备份项目文档
[2026-03-02 10:30:16] INFO: 处理源：/Users/[USER]/[...REDACTED...]/docs
[2026-03-02 10:30:16] INFO: 找到 15 个文件待处理
[2026-03-02 10:30:17] INFO: 已处理：/Users/[USER]/[...REDACTED...]/README.md（12 处替换）
[2026-03-02 10:30:18] INFO: === 脱敏统计 ===
[2026-03-02 10:30:18] INFO: 已处理文件：15
[2026-03-02 10:30:18] INFO: 总替换次数：87
[2026-03-02 10:30:18] INFO: 处理时间：2341ms
[2026-03-02 10:30:18] INFO: 规则命中详情：
[2026-03-02 10:30:18] INFO:   - pattern:email: 23
[2026-03-02 10:30:18] INFO:   - pattern:ip_address: 8
[2026-03-02 10:30:18] INFO:   - keyword:ProjectAlpha: 15
```

## 任务目录结构

每个任务创建一个独立的目录：

```
tasks/desentask_20260302_103000/
├── requirement.yaml        # 配置文件（可安全编辑）
├── execution.log          # 已脱敏的日志
├── preview/               # 预览输出
│   └── [您的文件]
└── output/                # 最终输出（批准后）
    └── [您的文件]
```

## 提示与最佳实践

### 1. 先使用示例测试

在处理真实文档之前：
- 使用提供的示例
- 测试您的自定义规则
- 验证输出质量

### 2. 仔细审核

最终确认前务必审核预览：
- 检查随机样本
- 查找边界情况
- 验证格式是否保留

### 3. 迭代优化

不要期望第一次就完美：
- 从基本规则开始
- 审核输出
- 根据需要添加更具体的规则
- 重复运行直到满意

### 4. 记录您的规则

在 `custom-rules.yaml` 中添加注释说明每条规则的存在原因：

```yaml
keywords:
  # 我们的公司名称出现在许多文档中
  - match: "SecretCorp"
    replace: "CompanyX"
    
  # 开发文档中使用的产品代号
  - match: "ProjectPhoenix"
    replace: "ProjectX"
```

### 5. 版本控制您的规则

提交 `rules/custom-rules.yaml.example` 到 git，但保持实际的 `custom-rules.yaml` 私密。

### 6. 备份原始文档

工具不会修改原始文件，但始终保留备份：
- 原始文档保持不变
- 脱敏版本保存到输出目录
- 您可以随时重新运行

## 故障排除

### "未找到文件"

检查您的源配置：
- 验证路径是否存在
- 检查 include/exclude 模式
- 确保需要时设置了 recursive

### "规则未生效"

可能的原因：
- 规则优先级冲突（提高自定义规则优先级）
- 正则表达式错误（单独测试模式）
- 规则被禁用（检查 `enabled: true`）

### "脱敏过度"

如果规则过于激进：
- 添加例外模式
- 使用更具体的匹配条件
- 为关键词设置 `whole_word: true`

### "格式损坏"

如果输出格式损坏：
- 检查 Markdown 是否有效
- 报告问题（可能是处理器 bug）
- 暂时使用更简单的 Markdown

## 获取帮助

询问 AI：

```
"解释一下这个脱敏规则是怎么工作的"
"为什么这个文件没有被处理？"
"如何添加一个只匹配整个单词的规则？"
"显示最近的任务列表"
```

AI 代理专为帮助您完成整个流程而设计。
