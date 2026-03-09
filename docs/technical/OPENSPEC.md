# OpenSpec：文档脱敏工具

## 项目概述

本工具实现了 AI 驱动的工作文档脱敏，用于备份或分享前的处理。它根据可配置的规则处理文档，替换敏感信息的同时保留文档结构和可读性。

## 目标

1. **AI 驱动工作流**：通过对话由 AI 代理完全自动化
2. **隐私保护**：确保敏感信息永不在输出或日志中泄露
3. **用户控制**：用户在最终输出前审核和批准
4. **可扩展性**：轻松添加新的文档类型和规则类型
5. **透明性**：清晰的日志和迭代历史

## 架构

### 组件图

```
┌─────────────────────────────────────────────────────┐
│                   用户界面                          │
│              （对话式 AI 代理）                     │
└──────────────────────┬──────────────────────────────┘
                       │
         ┌─────────────┼─────────────┐
         │             │             │
    ┌────▼───┐   ┌────▼────┐   ┌───▼────┐
    │规划者  │   │执行者   │   │审核    │
    │代理    │   │代理     │   │助手    │
    └────┬───┘   └────┬────┘   └───┬────┘
         │            │             │
         └────────────┼─────────────┘
                      │
         ┌────────────▼────────────┐
         │    核心组件             │
         ├─────────────────────────┤
         │  • RuleEngine           │
         │  • DocumentProcessor    │
         │  • Logger               │
         └────────────┬────────────┘
                      │
         ┌────────────┼────────────┐
         │            │            │
    ┌────▼───┐  ┌────▼────┐  ┌───▼────┐
    │ 规则   │  │文档     │  │  日志  │
    │(YAML)  │  │(MD/...)│  │(已脱敏) │
    └────────┘  └─────────┘  └────────┘
```

### 数据流

```
输入文档 → 规则引擎 → 处理器 → 预览 → 审核 → 最终输出
              ↑            ↓
         规则 (YAML)   日志（已脱敏）
```

## 脱敏规则格式

### 规则 Schema（YAML）

```yaml
version: "1.0"
priority: <number>  # 数字越大优先级越高

# 基于模式的规则（正则表达式）
patterns:
  - name: "<rule_name>"
    pattern: "<regex_pattern>"
    replacement: "<replacement_text>"
    enabled: <boolean>  # 可选，默认 true

# 基于关键词的规则（精确或不区分大小写匹配）
keywords:
  - match: "<keyword_to_match>"
    replace: "<replacement_text>"
    case_sensitive: <boolean>  # 可选，默认 false
    whole_word: <boolean>  # 可选，默认 false

# 基于结构的规则（文档特定）
structures:
  - type: "<structure_type>"  # code_block、image_path、link 等
    action: "<action>"  # mask、remove、keep、replace
    languages: [<list>]  # 用于代码块
    pattern: "<regex>"  # 用于模式匹配
    replacement: "<text>"  # 用于 replace 动作
```

### 规则优先级和合并

1. **加载顺序**：
   - 加载 `rules/default-rules.yaml`（优先级：0）
   - 加载 `rules/custom-rules.yaml`（优先级：10）
   - 加载 `requirement.rules.additional_keywords`（优先级：5）

2. **合并逻辑**：
   - 同名规则：高优先级获胜
   - 不同名规则：全部应用
   - 相同优先级内：保持顺序

3. **应用顺序**：
   - 按优先级排序所有规则（降序）
   - 首先应用关键词（快速、精确匹配）
   - 其次应用模式（较慢、正则表达式）
   - 最后应用结构规则（上下文感知）

## 任务需求文档格式

### Schema

```yaml
task_info:
  id: string  # 格式：desentask_YYYYMMDD_HHMMSS
  description: string  # 任务描述
  created_at: string  # ISO 8601 时间戳
  
input:
  sources: array  # 输入源数组
    - type: "directory" | "file"
      path: string
      recursive?: boolean  # 对于目录类型
      include_patterns?: string[]  # Glob 模式
      exclude_patterns?: string[]  # Glob 模式

rules:
  use_default: boolean  # 是否使用默认规则
  custom_rules_file?: string  # custom-rules.yaml 的路径
  additional_keywords?: array  # 附加关键词
    - match: string
      replace: string
      case_sensitive?: boolean

output:
  preview_dir: string  # 预览目录路径
  final_dir: string  # 最终输出目录路径
  preserve_structure: boolean  # 是否保留结构
  add_watermark?: boolean  # 是否添加水印

logs:
  log_file: string  # 日志文件路径
  include_statistics: boolean  # 是否包含统计信息

history:
  iterations: array  # 迭代历史
    - timestamp: string
      changes: string
      feedback: string
```

### 模板变量

模板支持以下占位符：
- `{{ task_id }}`：自动生成的任务 ID
- `{{ timestamp }}`：当前的 ISO 8601 时间戳

## 文档处理器接口

### 基础处理器类

```typescript
export interface ProcessResult {
  content: string;
  stats: {
    totalReplacements: number;
    ruleHits: Record<string, number>;
  };
  warnings: string[];
}

export abstract class DocumentProcessor {
  abstract readonly supportedExtensions: string[];
  abstract readonly name: string;
  
  abstract process(content: string, rules: Rules): ProcessResult;
  abstract validate(content: string): boolean;
}
```

### 实现新处理器

要支持新的文档类型：

1. 在 `src/processors/` 创建新文件：

```typescript
// src/processors/YourProcessor.ts
import { DocumentProcessor, ProcessResult, Rules } from '../core';

export class YourProcessor extends DocumentProcessor {
  supportedExtensions = ['.your', '.ext'];
  name = 'YourProcessor';
  
  validate(content: string): boolean {
    // 验证文档格式
    return true;
  }
  
  process(content: string, rules: Rules): ProcessResult {
    // 解析文档
    // 应用规则
    // 返回脱敏内容
    return {
      content: desensitizedContent,
      stats: { totalReplacements: 10, ruleHits: {...} },
      warnings: []
    };
  }
}
```

2. 在 `src/index.ts` 中注册：

```typescript
import { YourProcessor } from './processors/YourProcessor';

export const processors = [
  new MarkdownProcessor(),
  new YourProcessor(),
];
```

## 日志要求

### 日志条目格式

所有日志在写入前必须脱敏：

```
[2026-03-02T10:45:23Z] INFO: 处理文件：[FILE_PATH_REDACTED]
[2026-03-02T10:45:24Z] INFO: 应用了 5 条规则，12 处替换
[2026-03-02T10:45:24Z] INFO: 规则命中：email(3)、phone(2)、keywords(7)
[2026-03-02T10:45:25Z] INFO: 已保存到：[OUTPUT_PATH_REDACTED]
```

### 日志脱敏

对日志内容应用相同规则：

```typescript
function logInfo(message: string) {
  const desensitizedMessage = applyRules(message, allRules);
  winston.info(desensitizedMessage);
}
```

### 跟踪的统计信息

- 已处理的文件总数
- 按规则类型的总替换次数
- 每个文件的处理时间
- 错误和警告（已脱敏）
- 任务开始/结束时间戳

## 扩展点

### 1. 新规则类型

要添加新的规则类型，扩展 schema：

```yaml
# 在 rules/*.yaml 中
custom_rule_type:
  - parameter1: value1
    parameter2: value2
```

在 `RuleEngine.ts` 中实现处理器：

```typescript
processCustomRuleType(content: string, rule: CustomRule): string {
  // 实现逻辑
}
```

### 2. 新文档类型

遵循处理器接口并注册处理器。

### 3. 新输出格式

在需求 schema 中扩展输出配置：

```yaml
output:
  format: "markdown" | "html" | "pdf"
  # 添加格式特定选项
```

## 安全考量

### 1. 日志中无敏感数据

- **规则**：永不记录原始敏感内容
- **实现**：所有日志消息通过脱敏处理
- **验证**：任务完成前审查日志

### 2. Git 中无敏感数据

- **规则**：永不提交任务目录或自定义规则
- **实现**：添加到 `.gitignore`
- **验证**：提交前检查 git status

### 3. 路径脱敏

- **规则**：从日志中移除用户名和内部路径
- **实现**：使用 `desensitizePath()` 工具
- **示例**：`/Users/john.doe/internal/project/` → `/Users/[USER]/[PROJECT]/`

### 4. 元数据清理

考虑脱敏：
- 文件修改时间戳（如果会泄露信息）
- 文档元数据中的作者名称
- 内部 URL 和主机名

## 测试指南

### 单元测试（未来）

测试每个组件：
- 使用各种规则组合测试规则引擎
- 用示例文档测试每个处理器
- 测试日志脱敏

### 集成测试

测试完整工作流：
1. 创建需求文档
2. 执行脱敏
3. 验证输出正确性
4. 检查日志中无敏感泄露

### 手动测试清单

每次发布时：
- [ ] 处理包含已知敏感数据的示例文档
- [ ] 验证所有敏感数据已脱敏
- [ ] 检查日志不包含敏感信息
- [ ] 测试规则优先级和合并
- [ ] 测试迭代工作流
- [ ] 验证最终输出位置

## 未来增强

### 计划功能

1. **AI 建议规则**：分析文档并建议新规则
2. **批量处理**：并行处理多个任务
3. **Web UI**：为非技术用户提供可视化界面
4. **版本控制**：Git 集成用于跟踪变更
5. **更多文档类型**：PDF、DOCX、HTML、代码文件
6. **加密**：可选的最终输出加密
7. **审计追踪**：详细跟踪谁访问了什么

### 扩展 API

未来：为社区贡献提供插件系统：

```typescript
export interface DesensitizationPlugin {
  name: string;
  version: string;
  processRule(content: string, rule: any): string;
  validateRule(rule: any): boolean;
}
```

## 术语表

- **脱敏（Desensitization）**：用安全替代品替换敏感信息的过程
- **规则（Rule）**：用于识别和替换敏感内容的模式或关键词定义
- **需求文档（Requirement Document）**：定义脱敏内容和方式的 YAML 文件
- **任务目录（Task Directory）**：包含一次脱敏任务所有文件的带时间戳目录
- **预览（Preview）**：最终确认前供用户审核的初始输出
- **迭代（Iteration）**：一个脱敏 → 审核 → 反馈 → 更新的循环

## 贡献

本项目设计为由 AI 维护。进行更改时：

1. 如果工作流变更则更新相关技能
2. 如果接口变更则更新此规范
3. 与现有需求文档保持向后兼容
4. 为新功能添加示例
5. 保持规则 schema 的可扩展性

## 版本历史

- **v1.0.0**（2026-03-02）：初始实现
  - 基本 Markdown 支持
  - 模式、关键词和结构规则
  - 三代理工作流（规划者、执行者、审核助手）
  - 任务管理系统
