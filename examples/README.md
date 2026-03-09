# 示例

本目录包含示例文档和配置，用于演示脱敏工具的使用。

## 文件

### 输入文档

- `sample-input.md` - 包含各种敏感信息类型的示例 Markdown 文档

### 配置

- `sample-requirement.yaml` - 示例任务需求文档，展示如何配置脱敏任务

### 预期输出

使用示例需求处理 `sample-input.md` 后，您将看到：

- 邮箱替换为 `[EMAIL_REDACTED]`
- 电话号码替换为 `[PHONE_REDACTED]`
- IP 地址替换为 `[IP_REDACTED]`
- API 密钥和令牌替换为相应的脱敏标记
- 自定义关键词（ProjectAlpha、Acme Corporation）按规则替换
- Bash 代码块被掩码或脱敏
- 文件路径已清理
- 内部 URL 已脱敏

## 运行示例

### 使用 AI 代理（推荐）

与 AI 代理对话：

```
"请使用 examples/sample-requirement.yaml 执行脱敏任务"
```

AI 将会：
1. 加载需求文档
2. 处理示例输入文档
3. 在 `examples/preview/` 生成预览
4. 向您展示结果

### 手动执行（高级）

如果您想通过编程方式运行：

```typescript
import { DesensitizationTool } from './src';

const tool = new DesensitizationTool();

// 执行示例任务
await tool.executeTask('examples');

// 审核预览，然后最终确认
await tool.finalizeTask('examples');
```

## 理解输出

对比原始的 `sample-input.md` 和脱敏版本以理解：

1. 检测到了什么模式
2. 如何进行替换
3. 保留了什么结构
4. 规则如何按优先级顺序应用

## 定制示例

尝试修改 `sample-requirement.yaml`：

- 添加更多 `additional_keywords`
- 更改 `custom_rules_file` 引用
- 禁用默认规则（`use_default: false`）
- 添加更多源文档

然后再次运行任务以查看差异。

## 测试您的自定义规则

1. 将您的自定义规则复制到 `rules/custom-rules.yaml`
2. 更新 `sample-requirement.yaml` 以引用它们
3. 运行示例任务
4. 验证您的规则按预期工作

这是在真实文档上使用规则前的安全测试方式。
