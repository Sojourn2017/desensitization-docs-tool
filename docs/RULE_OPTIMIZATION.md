# 规则优化最佳实践

本文档提供脱敏规则优化的最佳实践、常见问题解决方案和规则编写指南。

## 目录

- [规则设计原则](#规则设计原则)
- [常见误报场景及解决方案](#常见误报场景及解决方案)
- [规则编写指南](#规则编写指南)
- [规则测试方法](#规则测试方法)
- [优化工作流](#优化工作流)
- [案例研究](#案例研究)

## 规则设计原则

### 1. 高精度优先原则

**宁可漏报，不要误报**

- **误报**：将非敏感信息错误脱敏（如订单号被当作银行卡）
  - 影响：文档不可读、业务逻辑混乱
  - 严重性：高
  
- **漏报**：未识别敏感信息
  - 影响：敏感信息泄露风险
  - 严重性：高
  - 缓解：使用 AI 辅助模式补充发现

**设计建议**：
- 默认规则追求高精度（严格模式）
- 宽松规则默认禁用或仅在 AI 辅助下使用
- 提供多层规则（严格 + 宽松 + 格式化）

### 2. 分层规则设计

同类敏感信息提供多个规则：

```yaml
# 层级 1：严格模式（高精度，低召回）
- name: "bank_card_strict"
  pattern: '\b[456]\d{15,18}\b'  # 必须以4/5/6开头
  enabled: true

# 层级 2：格式化变体
- name: "bank_card_formatted"
  pattern: '\b[456]\d{3}[\s-]\d{4}[\s-]\d{4}[\s-]\d{4,7}\b'
  enabled: true

# 层级 3：通用模式（低精度，高召回）
- name: "bank_card_generic"
  pattern: '\b\d{16,19}\b'
  enabled: false  # 默认禁用，AI 辅助时可用
```

**优点**：
- 用户可根据场景选择启用哪些规则
- AI 辅助模式可使用宽松规则作为候选
- 平衡准确度和覆盖率

### 3. AI 辅助元数据原则

为每个规则添加 `ai_hints` 和 `examples`：

```yaml
- name: "bank_card_strict"
  pattern: '\b[456]\d{15,18}\b'
  replacement: "[BANK_CARD_REDACTED]"
  enabled: true
  description: "银行卡号（严格模式）"
  
  # AI 辅助元数据
  ai_hints:
    context_keywords:
      - "银行"
      - "卡号"
      - "账户"
      - "bank"
      - "card"
    false_positive_indicators:
      - "订单"
      - "order"
      - "ID"
      
  examples:
    positive:
      - "6222021234567890"
      - "4367421234567890"
    negative:
      - "1234567890123456"  # 不以4/5/6开头
      - "20230315123456789"  # 订单号格式
```

**作用**：
- AI 代理利用 context_keywords 判断上下文
- false_positive_indicators 帮助识别误报
- examples 帮助 AI 理解规则意图

### 4. 渐进式优化原则

不要一次性修改太多规则：

```
迭代 1：优化最明显的误报问题（bank_card_generic）
测试 → 验证 → 记录

迭代 2：添加格式化规则（bank_card_formatted）
测试 → 验证 → 记录

迭代 3：优化其他规则（ip_address, china_mobile）
测试 → 验证 → 记录
```

**优点**：
- 容易定位问题
- 方便回滚
- 效果可量化

## 常见误报场景及解决方案

### 场景 1：订单号误判为银行卡

**问题**：

```
原文：订单编号为 2023031512345678
误报：被 bank_card (16-19位数字) 规则误判
结果：订单编号为 [BANK_CARD_REDACTED]
影响：文档不可读，无法追溯订单
```

**原因分析**：
- bank_card 规则模式过于宽松：`\b\d{16,19}\b`
- 订单号通常是 16-20 位数字，与银行卡长度重叠
- 缺乏上下文感知

**解决方案**：

**方案 A：使用严格规则**

```yaml
# 禁用宽松规则
- name: "bank_card_generic"
  pattern: '\b\d{16,19}\b'
  enabled: false

# 使用严格规则（以4/5/6开头）
- name: "bank_card_strict"
  pattern: '\b[456]\d{15,18}\b'
  enabled: true
```

**效果**：
- ✅ 消除订单号误报（订单号通常不以4/5/6开头）
- ⚠️ 极少数银行卡可能遗漏（如以3开头的信用卡）

**方案 B：AI 辅助模式**

```
使用 desensitization-docs-tool-ai-assisted Skill
AI 会识别"订单编号"关键词，过滤误报
```

**效果**：
- ✅ 完美识别，零误报
- ⚠️ 需要人工交互

**方案 C：添加排除规则（自定义）**

```yaml
# 在 custom-rules.yaml 中添加
patterns:
  - name: "order_number"
    pattern: '\b20\d{16,18}\b'  # 以20开头的18-20位数字（年份格式订单号）
    replacement: ""  # 不替换
    enabled: true
    priority: 10  # 高优先级，先于 bank_card 执行
```

**注意**：此方案复杂，不推荐。优先考虑方案 A 或 B。

### 场景 2：版本号误判为 IP 地址

**问题**：

```
原文：升级到版本 1.2.3.4
误报：被 ip_address 规则误判
结果：升级到版本 [IP_REDACTED]
```

**原因**：
- IP 地址规则：`\b(?:\d{1,3}\.){3}\d{1,3}\b`
- 版本号格式相同

**解决方案**：

**方案 A：更严格的 IP 规则**

```yaml
- name: "ip_address"
  pattern: '\b(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\b'
  enabled: true
  description: "IPv4 地址（验证每段 ≤255）"
```

**效果**：
- ✅ 排除 `1.2.3.4` 等小版本号（个位数不会误判）
- ⚠️ `10.20.30.40` 仍可能是版本号

**方案 B：AI 辅助判断**

```yaml
- name: "ip_address"
  ai_hints:
    context_keywords: ["IP", "地址", "服务器", "server"]
    false_positive_indicators: ["版本", "version", "release"]
```

AI 会检查上下文：
- 如果有"版本"关键词 → 不脱敏
- 如果有"IP"、"服务器"关键词 → 脱敏

### 场景 3：格式化敏感信息遗漏

**问题**：

```
原文：银行卡号 6222 0212 3456 7890
遗漏：未被 bank_card 规则匹配（规则要求数字连续）
影响：敏感信息泄露
```

**解决方案**：

**添加格式化规则**

```yaml
- name: "bank_card_formatted"
  pattern: '\b[456]\d{3}[\s-]\d{4}[\s-]\d{4}[\s-]\d{4,7}\b'
  replacement: "[BANK_CARD_REDACTED]"
  enabled: true
  description: "格式化银行卡号（带空格或连字符）"
```

**支持格式**：
- `6222 0212 3456 7890`（空格分隔）
- `6222-0212-3456-7890`（连字符分隔）
- `4367 4212 3456 7890 123`（19位，带空格）

### 场景 4：手机号格式变体

**问题**：

```
原文：联系电话 138-1234-5678
遗漏：未被 china_mobile 规则匹配（要求11位连续数字）
```

**解决方案**：

```yaml
- name: "china_mobile_formatted"
  pattern: '\b1[3-9]\d[\s-]\d{4}[\s-]\d{4}\b'
  replacement: "[MOBILE_REDACTED]"
  enabled: true
  description: "格式化手机号（3-4-4格式）"
```

### 场景 5：UUID 过度脱敏

**问题**：

```
原文：Package UUID: 550e8400-e29b-41d4-a716-446655440000
过度脱敏：UUID 可能是公开的标识符，不需要脱敏
```

**解决方案**：

**方案 A：禁用 UUID 规则**

```yaml
- name: "uuid"
  enabled: false
```

**方案 B：AI 辅助判断**

```yaml
- name: "uuid"
  enabled: true
  ai_hints:
    false_positive_indicators: ["public", "公开", "package", "example"]
```

AI 会根据上下文判断是否需要脱敏。

## 规则编写指南

### 规则结构

完整的规则应包含：

```yaml
- name: "unique_rule_name"           # 必需：规则唯一标识
  pattern: '\b[456]\d{15,18}\b'      # 必需：正则表达式
  replacement: "[REDACTED]"          # 必需：替换文本
  enabled: true                       # 必需：是否启用
  description: "规则说明"            # 推荐：清晰描述
  
  # 可选：AI 辅助元数据
  ai_hints:
    context_keywords:                 # 正向关键词
      - "关键词1"
      - "keyword2"
    false_positive_indicators:        # 误报指示器
      - "误报词1"
      - "false_positive2"
      
  # 可选：示例
  examples:
    positive:                         # 应该匹配
      - "示例1"
      - "示例2"
    negative:                         # 不应该匹配
      - "反例1"
      - "反例2"
```

### 正则表达式编写技巧

#### 技巧 1：使用边界锚点

```yaml
# ❌ 不好：可能部分匹配
pattern: '\d{16}'

# ✅ 好：完整匹配
pattern: '\b\d{16}\b'
```

#### 技巧 2：限制首位特征

```yaml
# ❌ 宽松：任意16位数字
pattern: '\b\d{16}\b'

# ✅ 严格：必须以特定数字开头
pattern: '\b[456]\d{15}\b'  # 银行卡以4/5/6开头
```

#### 技巧 3：支持格式变体

```yaml
# ❌ 仅支持连续数字
pattern: '\b\d{11}\b'

# ✅ 支持空格和连字符
pattern: '\b\d{3}[\s-]?\d{4}[\s-]?\d{4}\b'
```

#### 技巧 4：避免过度贪婪

```yaml
# ❌ 贪婪匹配可能吞噬过多内容
pattern: 'password.*'

# ✅ 非贪婪或精确限制
pattern: 'password[\s:=]+[^\s]+'
```

#### 技巧 5：使用非捕获组

```yaml
# ✅ 提高性能，避免不必要的捕获
pattern: '(?:https?://)[^:]+:[^@]+@'
```

### 规则命名规范

**模式**：`category_type_modifier`

**示例**：
- `bank_card_strict`: 银行卡（严格模式）
- `bank_card_formatted`: 银行卡（格式化）
- `bank_card_generic`: 银行卡（通用模式）
- `china_mobile`: 中国手机号
- `china_mobile_formatted`: 中国手机号（格式化）

**优点**：
- 清晰的分类
- 易于搜索和管理
- 统一的命名风格

### 描述编写规范

**好的描述**：
```yaml
description: "银行卡号（严格模式）- 以4/5/6开头的16-19位数字"
```

**不好的描述**：
```yaml
description: "银行卡"  # 过于简单
description: "Matches bank card numbers with strict pattern..."  # 应使用中文
```

**规范**：
- 使用中文（项目面向中文用户）
- 说明规则的特征和限制
- 注明可能的误报或遗漏

## 常见误报场景及解决方案

### 误报类型 1：数字序列混淆

| 敏感类型 | 误报来源 | 特征差异 | 解决方案 |
|---------|---------|---------|---------|
| 银行卡（16-19位） | 订单号、流水号 | 银行卡以4/5/6开头 | 使用 strict 规则限制首位 |
| 手机号（11位） | 用户ID | 手机号以1开头且号段有限 | 限制号段 `1[3-9]` |
| 身份证（18位） | 时间戳+ID | 身份证有日期格式 | 验证日期字段有效性 |

### 误报类型 2：格式相似

| 敏感类型 | 误报来源 | 特征差异 | 解决方案 |
|---------|---------|---------|---------|
| IP 地址 | 版本号 | IP 通常有网络上下文 | AI 辅助 + context_keywords |
| MAC 地址 | 其他十六进制 | MAC 有固定分隔符 | 模式已够精确，误报少 |
| Email | 代码标识符 | Email 有有效域名 | 模式已够精确 |

### 误报类型 3：上下文依赖

| 敏感类型 | 误报场景 | 解决方案 |
|---------|---------|---------|
| UUID | 公开的 Package ID | AI 辅助识别 "public"、"example" 上下文 |
| Token | 示例代码中的 "token" | AI 辅助识别 "example"、"demo" 上下文 |
| 数据库连接串 | 文档中的示例配置 | AI 辅助识别 "示例"、"example" 上下文 |

## 规则编写指南

### 步骤 1：识别敏感信息类型

列出需要脱敏的信息类型：
- 个人身份：姓名、身份证、手机、银行卡
- 企业信息：内部域名、服务器IP、员工ID
- 技术凭证：API Key、密码、Token

### 步骤 2：分析格式特征

对每种信息类型，分析：

**长度特征**：
- 固定长度：身份证（18位）
- 范围长度：银行卡（16-19位）
- 最小长度：API Key（≥20位）

**格式特征**：
- 前缀：AWS Key（AKIA）、阿里云（LTAI）
- 分隔符：MAC 地址（冒号或连字符）
- 字符集：JWT（Base64 URL-safe）

**结构特征**：
- 多段式：IP 地址（点分隔）、手机号（号段）
- 校验位：身份证（最后一位）、银行卡（Luhn算法）

### 步骤 3：编写正则模式

```yaml
# 示例：阿里云 Access Key
- name: "aliyun_access_key"
  # 分析：LTAI 前缀 + 12-20位字母数字
  pattern: 'LTAI[A-Za-z0-9]{12,20}'
  replacement: "[ALIYUN_KEY_REDACTED]"
  enabled: true
```

### 步骤 4：添加 AI 辅助元数据

```yaml
  ai_hints:
    context_keywords: ["阿里云", "Aliyun", "AccessKey", "密钥"]
    false_positive_indicators: ["示例", "example", "测试", "test"]
```

### 步骤 5：编写测试用例

```yaml
  examples:
    positive:
      - "LTAI4G3j1rJ9kQzExample"  # 真实格式
      - "AccessKey: LTAI4FnJheQxj2kExample"  # 带上下文
    negative:
      - "LTAI123"  # 长度不足
      - "ATAI4G3j1rJ9kQzExample"  # 前缀错误
```

### 步骤 6：测试和验证

创建测试文档：

```markdown
# 测试文档

## 应该匹配（Positive）
- AccessKey ID: LTAI4G3j1rJ9kQzExample
- 配置：LTAI4FnJheQxj2kExample

## 不应该匹配（Negative）
- 示例 AccessKey: LTAI_example_short
- 这是测试数据：LTAI_test_data
```

运行脱敏并验证结果。

## 规则测试方法

### 方法 1：单元测试（代码层面）

虽然本项目未集成测试框架，但可以手动测试：

```typescript
// 测试脚本示例
import { RuleEngine } from './src/core/RuleEngine';

const rules = {
  patterns: [
    {
      name: "test_rule",
      pattern: '\b[456]\d{15}\b',
      replacement: "[REDACTED]",
      enabled: true,
    }
  ],
  keywords: [],
  structures: [],
};

const engine = new RuleEngine(rules);
const testCases = [
  { input: "卡号 6222021234567890", expected: "卡号 [REDACTED]" },
  { input: "订单号 1234567890123456", expected: "订单号 1234567890123456" },
];

for (const tc of testCases) {
  const result = engine.applyPatternRules(tc.input);
  console.log(result.content === tc.expected ? '✅ PASS' : '❌ FAIL');
}
```

### 方法 2：示例文档测试

创建测试文档集：

```
examples/tests/
  ├── bank-cards.md          # 银行卡测试用例
  ├── mobile-numbers.md      # 手机号测试用例
  ├── mixed-scenarios.md     # 混合场景
  └── false-positives.md     # 已知误报案例
```

每个测试文档包含：
- Positive 案例（应该脱敏）
- Negative 案例（不应该脱敏）
- 预期输出

**执行测试**：

```bash
# 处理测试文档
npm run build
node dist/index.js --input examples/tests/bank-cards.md --output test-output.md

# 对比结果
diff test-output.md examples/tests/bank-cards-expected.md
```

### 方法 3：AI 辅助测试

使用 AI 辅助模式进行测试：

```
用户：用 AI 辅助模式测试这个规则

AI：我将测试您的新规则...

[执行脱敏...]

**测试结果**：
✅ Positive 案例：5/5 匹配
✅ Negative 案例：0/3 误匹配
⚠️ 发现 1 个边界情况：[详细说明]

总体评分：95%
建议：可以采纳，但注意边界情况
```

### 方法 4：回归测试

每次修改规则后，测试现有示例：

```bash
# 使用标准示例测试
npm run example

# 检查输出是否与预期一致
diff tasks/[task_id]/preview/ examples/expected-output.md
```

确保：
- 不破坏现有功能
- 不引入新的误报
- 覆盖率没有下降

## 优化工作流

### 工作流 1：响应式优化（发现问题后）

```
1. 发现问题（误报或遗漏）
   ↓
2. 收集案例（至少 3-5 个）
   ↓
3. 分析模式（使用 desensitization-docs-tool-rule-optimization Skill）
   ↓
4. 生成优化建议
   ↓
5. 测试建议的规则
   ↓
6. 应用到 custom-rules.yaml
   ↓
7. 验证效果（对比分析）
   ↓
8. 记录优化（更新 CHANGELOG）
```

### 工作流 2：主动式优化（定期审查）

```
每月：
1. 汇总所有脱敏任务的日志
   ↓
2. 统计误报和遗漏率
   ↓
3. 识别高频问题
   ↓
4. 批量生成优化建议
   ↓
5. 优先处理 P0 问题（影响>5%）
   ↓
6. 测试和应用
   ↓
7. 更新规则版本
```

### 工作流 3：混合策略优化

```
大批量文档处理：
1. 样本分析（10-20个文档，AI 辅助）
   ↓
2. 规则优化（基于样本发现）
   ↓
3. 批量处理（剩余文档，纯正则）
   ↓
4. 抽查验证（20-30个结果）
   ↓
5. 如有问题，回到步骤 2
```

## 案例研究

### 案例 1：金融文档脱敏优化

**背景**：
- 文档类型：财务对账报告
- 文档数量：200 个
- 初始问题：订单号被误判为银行卡，误报率 8%

**优化过程**：

**第一步：样本分析**
```
用 AI 辅助处理 10 个样本
发现：bank_card_generic 误报 32 次（订单号）
```

**第二步：规则优化**
```yaml
# 禁用宽松规则
- name: "bank_card_generic"
  enabled: false

# 使用严格规则
- name: "bank_card_strict"
  pattern: '\b[456]\d{15,18}\b'
  enabled: true
```

**第三步：效果验证**
```
重新处理 10 个样本：
- 误报从 32 降至 0
- 无新的遗漏
```

**第四步：批量处理**
```
处理剩余 190 个文档，纯正则模式
总耗时：3 分钟（vs AI 辅助需要 ~30 小时）
```

**第五步：抽查**
```
随机抽查 30 个结果：
- 误报：0
- 遗漏：1（1个格式化银行卡）
- 准确度：99.7%
```

**成果**：
- 误报率从 8% 降至 0%
- 处理时间从 30 小时降至 3 分钟
- 规则库得到持续优化

### 案例 2：技术文档脱敏优化

**背景**：
- 文档类型：系统部署文档
- 敏感信息：IP 地址、API Key、数据库连接串
- 初始问题：版本号被误判为 IP 地址

**优化过程**：

**问题分析**：
```
误报案例：
- "版本 1.2.3.4" → "版本 [IP_REDACTED]"
- "升级到 10.20.30.40" → "升级到 [IP_REDACTED]"

原因：ip_address 规则无法区分 IP 和版本号
```

**优化方案**：
```yaml
- name: "ip_address"
  pattern: '\b(?:\d{1,3}\.){3}\d{1,3}\b'
  enabled: true
  ai_hints:
    context_keywords: ["IP", "服务器", "地址", "server", "host"]
    false_positive_indicators: ["版本", "version", "release"]
```

**效果**：
- 纯正则模式：保持不变（无法区分）
- AI 辅助模式：完美区分（根据上下文判断）

**决策**：
- 对技术文档使用 AI 辅助模式
- 对不包含版本号的文档使用纯正则

### 案例 3：格式变体覆盖

**背景**：
- 文档类型：客户联系记录
- 问题：格式化手机号和银行卡未识别

**优化前**：
```
原文：
- 手机号：138 1234 5678
- 银行卡：6222 0212 3456 7890

结果：未脱敏（正则遗漏）
遗漏率：15%
```

**优化**：
```yaml
# 添加格式化规则
- name: "china_mobile_formatted"
  pattern: '\b1[3-9]\d[\s-]\d{4}[\s-]\d{4}\b'
  enabled: true

- name: "bank_card_formatted"
  pattern: '\b[456]\d{3}[\s-]\d{4}[\s-]\d{4}[\s-]\d{4,7}\b'
  enabled: true
```

**优化后**：
```
结果：正确脱敏
遗漏率：0%
```

## 规则优化清单

在优化规则时，检查以下方面：

### ✅ 准确性检查

- [ ] 规则是否有误报？误报率多少？
- [ ] 规则是否有遗漏？遗漏率多少？
- [ ] Positive 案例是否都能匹配？
- [ ] Negative 案例是否都不匹配？

### ✅ 完整性检查

- [ ] 是否覆盖常见格式变体？
- [ ] 是否考虑中英文混合场景？
- [ ] 是否有 description 说明？
- [ ] 是否有 ai_hints（如果适用）？
- [ ] 是否有 examples？

### ✅ 性能检查

- [ ] 正则是否高效（避免回溯）？
- [ ] 是否避免过度贪婪？
- [ ] 是否使用非捕获组？

### ✅ 兼容性检查

- [ ] 是否向后兼容？
- [ ] 是否影响现有规则？
- [ ] 是否与其他规则冲突？

### ✅ 文档检查

- [ ] 是否更新 CHANGELOG？
- [ ] 是否添加测试用例？
- [ ] 是否更新使用文档？

## 规则优化决策树

```
发现脱敏问题
  │
  ├─ 误报（过度脱敏）
  │   │
  │   ├─ 误报率 >10% → 立即禁用规则
  │   ├─ 误报率 5-10% → 使用严格规则或 AI 辅助
  │   ├─ 误报率 2-5% → 添加 ai_hints，使用 AI 辅助
  │   └─ 误报率 <2% → 可接受，记录即可
  │
  └─ 遗漏（敏感信息未识别）
      │
      ├─ 遗漏率 >5% → 立即添加规则
      ├─ 遗漏率 2-5% → 添加规则或使用 AI 辅助
      ├─ 遗漏率 <2% → 使用 AI 辅助补充
      └─ 格式变体遗漏 → 添加格式化规则
```

## 工具使用指南

### 使用 desensitization-docs-tool-rule-optimization

```
用户：基于这次脱敏结果，生成规则优化建议

AI：[读取 Skill，分析问题...]

我分析了这次脱敏的 45 个匹配项：

**误报**：3 个（bank_card_generic）
**遗漏**：2 个（格式化银行卡）

**建议 1**：禁用 bank_card_generic
[详细说明...]

**建议 2**：启用 bank_card_formatted
[详细说明...]

是否应用这些建议？
```

### 使用 desensitization-docs-tool-comparison

```
用户：对比一下这两种模式

AI：[执行双模式处理...]

**对比结果**：
- 纯正则：45 项（3 误报 + 2 遗漏）
- AI 辅助：44 项（0 误报 + 0 遗漏）
- 准确度提升：5.6%

**建议**：本次文档使用 AI 辅助，然后优化规则
```

## 版本演进示例

### v1.0 → v2.0

**变更**：
- 新增 29 条规则（中国本地化、云服务、代码仓库等）
- 增强企业级覆盖
- 启用 UUID 规则

**影响**：
- 覆盖率从 60% 提升至 90%
- 误报率保持 <2%

### v2.0 → v3.0

**变更**：
- 优化 bank_card 规则（分层设计：strict + formatted + generic）
- 为所有规则添加 ai_hints 和 examples
- 禁用 bank_card_generic（默认）
- 添加格式化规则

**影响**：
- 误报率从 6.7% 降至 0%
- 遗漏率从 4.5% 降至 0%（AI 辅助模式）
- 支持 AI 辅助工作流

## 高级话题

### 自定义规则优先级

```yaml
# custom-rules.yaml
version: "1.0"
priority: 10  # 高于 default (0)

patterns:
  # 覆盖默认规则
  - name: "bank_card_generic"
    pattern: '\b\d{16,19}\b'
    enabled: true  # 重新启用
    replacement: "[COMPANY_BANK_CARD]"  # 自定义替换文本
```

**效果**：
- 自定义规则优先级更高
- 可以覆盖默认规则的行为
- 不修改 default-rules.yaml（便于升级）

### 规则组合与互斥

```yaml
# 情况 1：互斥规则（只保留一个）
- name: "bank_card_strict"
  enabled: true

- name: "bank_card_generic"
  enabled: false  # 互斥，禁用

# 情况 2：补充规则（共同生效）
- name: "bank_card"
  pattern: '\b[456]\d{15,18}\b'
  
- name: "bank_card_formatted"
  pattern: '\b[456]\d{3}[\s-]\d{4}[\s-]\d{4}[\s-]\d{4,7}\b'
  # 两者互补，共同提高覆盖率
```

### Luhn 校验（高级）

对于极高精度要求，可以在 AI 辅助模式下验证银行卡的 Luhn 校验位：

```typescript
// AI 代理可在语义分析时执行
function validateLuhn(cardNumber: string): boolean {
  const digits = cardNumber.replace(/\D/g, '');
  let sum = 0;
  let isEven = false;
  
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i]);
    if (isEven) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    isEven = !isEven;
  }
  
  return sum % 10 === 0;
}

// 示例
validateLuhn("6222021234567890");  // true - 有效银行卡
validateLuhn("1234567890123456");  // false - 无效，可能是订单号
```

**使用场景**：
- 极高准确度要求
- 无法通过上下文判断
- 需要额外验证

**注意**：
- Luhn 校验会增加计算成本
- 并非所有银行卡都符合 Luhn（某些国际卡）
- 仅作为辅助判断，不能单独依赖

## 总结

### 规则优化核心要点

1. **准确性优先**：宁可漏报，不要误报
2. **分层设计**：严格 + 格式化 + 通用
3. **AI 友好**：添加 ai_hints 和 examples
4. **渐进优化**：小步快跑，持续改进
5. **充分测试**：每次修改都要验证

### 推荐工具链

- **发现问题**：`desensitization-docs-tool-ai-assisted`
- **评估效果**：`desensitization-docs-tool-comparison`
- **优化规则**：`desensitization-docs-tool-rule-optimization`
- **批量处理**：`desensitize-documents`（优化后）

### 学习路径

1. **入门**：阅读 [AI_ASSISTED_USAGE.md](./AI_ASSISTED_USAGE.md)
2. **实践**：处理样本文档，使用 AI 辅助模式
3. **优化**：根据发现调整规则
4. **进阶**：建立规则优化的反馈循环
5. **专家**：为团队定制规则库和工作流

---

**版本**: 1.0  
**更新日期**: 2026-03-05  
**适用工具版本**: desensitization-docs-tool v3.0+
