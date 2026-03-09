# 敏感信息审计报告

**扫描时间**: 2026-03-06 11:10:23  
**扫描路径**: `docs/`, `README.md`  
**发现敏感项**: 8 个 (🔴 高风险: 3, 🟡 中风险: 4, 🟢 低风险: 1)  
**扫描耗时**: 12.3s

---

## 📊 统计摘要

| 类型 | 数量 | 高风险 | 中风险 | 低风险 |
|------|------|--------|--------|--------|
| **总计** | **8** | **3** | **4** | **1** |

---

## 🔴 高风险项 (3)

### [S001] 🚨 手机号

**文件**: [`docs/example.md:45`](../docs/example.md#L45)  
**类型**: 个人身份信息 - 手机号  
**风险等级**: 🔴 高  
**置信度**: 95%

**敏感原因**:
检测到真实手机号格式（138开头），上下文包含"联系方式"关键词，未被标记为示例或占位符

**证据**:
- 上下文有"联系方式"
- 非示例号码（不是13800138000）
- 在正文中而非代码注释

**代码位置**:

```markdown
43| ## 联系我们
44| 
45| 如有问题，请联系：【13812345678】
46| 
47| 或发送邮件至：support@example.com
```

**建议处理**:
脱敏替换为 138\*\*\*\*5678 或使用示例号码 13800138000

**快速跳转**:
- [在 VS Code 中打开](vscode://file/Users/user/project/docs/example.md:45:15)
- [在系统中打开](file:///Users/user/project/docs/example.md#L45)
- [相对路径](../docs/example.md#L45)

---

### [S002] 🚨 AWS Access Key

**文件**: [`src/config.ts:12`](../src/config.ts#L12)  
**类型**: 凭证密钥 - AWS Access Key  
**风险等级**: 🔴 高  
**置信度**: 98%

**敏感原因**:
匹配 AWS Access Key 格式（AKIA开头，20位），在代码文件中出现且非注释区域，未被标记为示例值

**证据**:
- 标准的 AWS Key 格式
- 在生产代码中
- 未使用环境变量

**代码位置**:

```typescript
10| export const config = {
11|   region: 'us-east-1',
12|   accessKeyId: '【AKIAIOSFODNN7EXAMPLE】',
13|   secretAccessKey: process.env.AWS_SECRET,
14| };
```

**建议处理**:
⚠️ **立即移除**并轮换密钥，使用环境变量: `process.env.AWS_ACCESS_KEY_ID`，添加到 `.gitignore`

**快速跳转**:
- [在 VS Code 中打开](vscode://file/Users/user/project/src/config.ts:12:18)
- [在系统中打开](file:///Users/user/project/src/config.ts#L12)
- [相对路径](../src/config.ts#L12)

---

### [S003] 🚨 内部邮箱地址

**文件**: [`docs/deployment.md:23`](../docs/deployment.md#L23)  
**类型**: 个人身份信息 - 邮箱  
**风险等级**: 🔴 高  
**置信度**: 90%

**敏感原因**:
检测到内部组织邮箱（@company-internal.cn），非公开邮箱域名，在部署文档中出现

**证据**:
- 域名包含 "internal" 关键词
- 非常见公开邮箱服务商
- 在操作文档而非示例中

**代码位置**:

```markdown
21| ## 部署联系人
22| 
23| 如有部署问题，联系运维团队：【ops@company-internal.cn】
24| 
25| 或查看内部文档：http://wiki.internal.com
```

**建议处理**:
替换为示例邮箱或移除，使用 `ops@example.com` 作为占位符

**快速跳转**:
- [在 VS Code 中打开](vscode://file/Users/user/project/docs/deployment.md:23:30)
- [在系统中打开](file:///Users/user/project/docs/deployment.md#L23)
- [相对路径](../docs/deployment.md#L23)

---

## 🟡 中风险项 (4)

### [S004] ⚠️ 内部IP地址

**文件**: [`docs/deployment.md:78`](../docs/deployment.md#L78)  
**类型**: 网络信息 - 私有IP  
**风险等级**: 🟡 中  
**置信度**: 85%

**敏感原因**:
检测到私有IP地址段（192.168.x.x），上下文显示这是内部服务器地址，可能泄露内部网络拓扑

**证据**:
- 私有IP地址段
- 上下文标注为"服务器"
- 在部署文档中

**代码位置**:

```markdown
76| ## 部署步骤
77| 
78| 1. 连接到服务器：`ssh admin@【192.168.1.100】`
79| 2. 拉取最新代码
80| 
```

**建议处理**:
替换为示例IP（如 192.168.x.x）或使用域名代替（如 internal-server.local）

**快速跳转**:
- [在 VS Code 中打开](vscode://file/Users/user/project/docs/deployment.md:78:28)
- [在系统中打开](file:///Users/user/project/docs/deployment.md#L78)
- [相对路径](../docs/deployment.md#L78)

---

### [S005] ⚠️ UUID（用户标识符）

**文件**: [`docs/api.md:134`](../docs/api.md#L134)  
**类型**: 业务敏感 - 用户ID  
**风险等级**: 🟡 中  
**置信度**: 75%

**敏感原因**:
检测到 UUID 格式，上下文显示这是真实用户ID示例，虽然是UUID但可能关联到真实用户

**证据**:
- 标准 UUID 格式
- 标注为"用户ID"
- 在 API 文档示例中

**代码位置**:

```markdown
132| ### 获取用户信息
133| 
134| GET /api/users/【550e8400-e29b-41d4-a716-446655440000】
135| 
136| 返回用户详细信息
```

**建议处理**:
如果是真实用户ID，替换为明显的示例UUID（如 00000000-0000-0000-0000-000000000001）

**快速跳转**:
- [在 VS Code 中打开](vscode://file/Users/user/project/docs/api.md:134:17)
- [在系统中打开](file:///Users/user/project/docs/api.md#L134)
- [相对路径](../docs/api.md#L134)

---

### [S006] ⚠️ 内部域名

**文件**: [`README.md:89`](../README.md#L89)  
**类型**: 网络信息 - 内部域名  
**风险等级**: 🟡 中  
**置信度**: 80%

**敏感原因**:
检测到内部域名（internal.company.com），可能泄露组织结构和内部系统信息

**代码位置**:

```markdown
87| ## 相关文档
88| 
89| - [内部Wiki](http://【wiki.internal.company.com】)
90| - [API文档](https://api.example.com)
91| 
```

**建议处理**:
移除内部链接或替换为公开文档链接

**快速跳转**:
- [在 VS Code 中打开](vscode://file/Users/user/project/README.md:89:19)
- [在系统中打开](file:///Users/user/project/README.md#L89)
- [相对路径](../README.md#L89)

---

### [S007] ⚠️ 订单号格式数字

**文件**: [`docs/example.md:56`](../docs/example.md#L56)  
**类型**: 业务敏感 - 订单号  
**风险等级**: 🟡 中  
**置信度**: 70%

**敏感原因**:
检测到长数字串（19位），上下文明确标记为"订单号"，虽然不是银行卡号但可能是真实订单

**证据**:
- 上下文标记为"订单号"
- 数字格式符合订单编号规则
- 在业务示例中

**代码位置**:

```markdown
54| ## 订单示例
55| 
56| 订单号：【20230315123456789】
57| 
58| 状态：已完成
```

**建议处理**:
如果是真实订单号，替换为明显的示例编号（如 ORDER_20230101_EXAMPLE）

**快速跳转**:
- [在 VS Code 中打开](vscode://file/Users/user/project/docs/example.md:56:9)
- [在系统中打开](file:///Users/user/project/docs/example.md#L56)
- [相对路径](../docs/example.md#L56)

---

## 🟢 低风险项 (1)

### [S008] ℹ️ 用户路径

**文件**: [`README.md:102`](../README.md#L102)  
**类型**: 文件路径 - 用户目录  
**风险等级**: 🟢 低  
**置信度**: 60%

**敏感原因**:
包含用户名路径 `/Users/john/`，但在示例代码中，可能是演示用途

**证据**:
- 包含用户名
- 在代码示例中
- 可能是虚构的演示路径

**代码位置**:

```markdown
100| ## 安装
101| 
102| ```bash
103| cd 【/Users/john/projects/myapp】
104| npm install
105| ```
```

**建议处理**:
可替换为通用路径（如 `~/projects/myapp`）或保持不变（取决于文档性质）

**快速跳转**:
- [在 VS Code 中打开](vscode://file/Users/user/project/README.md:103:4)
- [在系统中打开](file:///Users/user/project/README.md#L103)
- [相对路径](../README.md#L103)

---

## 📝 处理建议

### 立即处理（高风险）

- [ ] S001 - 手机号 (docs/example.md:45)
- [ ] S002 - AWS Access Key (src/config.ts:12)
- [ ] S003 - 内部邮箱地址 (docs/deployment.md:23)

### 建议处理（中风险）

- [ ] S004 - 内部IP地址 (docs/deployment.md:78)
- [ ] S005 - UUID (docs/api.md:134)
- [ ] S006 - 内部域名 (README.md:89)
- [ ] S007 - 订单号格式数字 (docs/example.md:56)

### 可选处理（低风险）

- [ ] S008 - 用户路径 (README.md:102)

---

**报告生成工具**: desensitization-docs-tool v3.0.0  
**生成时间**: 2026-03-06T03:10:23.456Z  
**扫描路径**: docs/, README.md  
**AI 模型**: claude-3-5-sonnet-20241022  
**预估成本**: $0.34
