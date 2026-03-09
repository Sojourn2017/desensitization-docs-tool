# 文档导航指南

重组后的项目文档简化导航指南。

## 根目录（核心文档 - 6 个文件）

根目录中的**必读**文档：

| 文件 | 用途 | 适合读者 |
|------|---------|-----------------|
| **README.md** | 项目概述、功能特性、快速开始 | 所有人 |
| **QUICKSTART.md** | 5 分钟快速上手指南 | 新用户 |
| **USAGE.md** | 详细使用场景和故障排除 | 活跃用户 |
| **ARCHITECTURE.md** | 系统架构和设计模式 | 开发者 |
| **CONTRIBUTING.md** | 如何为项目做贡献 | 贡献者 |
| **CHANGELOG.md** | 版本历史和变更记录 | 所有人 |

## 组织化文档

### 📁 docs/ 目录

按类别组织的专门文档：

#### docs/technical/
- **OPENSPEC.md** - API 规范、Schema 定义、接口、扩展点

#### docs/project/
- **PROJECT_STATUS.md** - 当前功能、指标、路线图
- **PROJECT_OVERVIEW.md** - 可视化概览和架构图表

### 📁 .cursor/ 目录

AI 代理配置和指引：

- **AGENTS.md** - 三个 AI 代理的角色定义和工作流程
- **AI_README.md** - AI 代理快速参考

### 📁 .skills/ 目录

AI 代理的分步说明：

- **desensitize/SKILL.md** - 脱敏执行工作流程
- **review/SKILL.md** - 审核和迭代工作流程

## 快速导航

### 我想要...

| 目标 | 阅读此文档 |
|------|-----------|
| 开始使用工具 | [QUICKSTART.md](QUICKSTART.md) |
| 了解功能特性 | [README.md](README.md) |
| 学习详细用法 | [USAGE.md](USAGE.md) |
| 理解架构 | [ARCHITECTURE.md](ARCHITECTURE.md) |
| 查看技术规范 | [docs/technical/OPENSPEC.md](docs/technical/OPENSPEC.md) |
| 查看当前状态 | [docs/project/PROJECT_STATUS.md](docs/project/PROJECT_STATUS.md) |
| 查看架构图 | [docs/project/PROJECT_OVERVIEW.md](docs/project/PROJECT_OVERVIEW.md) |
| 贡献代码 | [CONTRIBUTING.md](CONTRIBUTING.md) |
| 查看版本历史 | [CHANGELOG.md](CHANGELOG.md) |

### 我是...

**用户**：阅读根目录文档（README → QUICKSTART → USAGE）

**开发者**：阅读根目录 + [docs/technical/](docs/technical/)

**AI 代理**：阅读 [.cursor/](.cursor/) + [.skills/](.skills/)

**项目管理者**：阅读 [docs/project/](docs/project/)

## 为什么这样组织？

### 重组前（根目录 17 个文件）
- 过于混乱
- 难以找到相关文档
- 许多重复的状态报告

### 重组后（根目录 6 个文件）
- 清晰专注
- 核心文档易于访问
- 专门文档按用途组织
- 无重复

## 文档层次

```
根目录层级（核心）
  ├── README.md（从这里开始）
  ├── QUICKSTART.md
  └── USAGE.md

技术层级（docs/technical/）
  └── OPENSPEC.md

项目层级（docs/project/）
  ├── PROJECT_STATUS.md
  └── PROJECT_OVERVIEW.md

AI 层级（.cursor/ + .skills/）
  ├── AGENTS.md
  ├── AI_README.md
  └── Skills（desensitize、review）
```

## 已删除的文档

删除了 7 个冗余的状态报告文档：
- PROJECT_INIT_SUMMARY.md（已合并到 PROJECT_STATUS.md）
- PROJECT_COMPLETE.md（冗余）
- SETUP_COMPLETE.md（信息在 QUICKSTART.md 中）
- VERIFICATION_REPORT.md（已合并到 PROJECT_STATUS.md）
- INIT_COMPLETE_REPORT.md（冗余）
- FINAL_SUMMARY.txt（冗余）
- INDEX.md（由本指南替代）

**结果**：更清晰的结构，信息无损失。

## 推荐阅读路径

### 首次使用者

1. [README.md](README.md) - 5 分钟
2. [QUICKSTART.md](QUICKSTART.md) - 5 分钟
3. 开始使用 AI！

### 深入理解

1. [ARCHITECTURE.md](ARCHITECTURE.md) - 15 分钟
2. [docs/technical/OPENSPEC.md](docs/technical/OPENSPEC.md) - 20 分钟
3. [docs/project/PROJECT_OVERVIEW.md](docs/project/PROJECT_OVERVIEW.md) - 10 分钟

### AI 代理

1. [.cursor/AI_README.md](.cursor/AI_README.md) - 5 分钟
2. [.cursor/AGENTS.md](.cursor/AGENTS.md) - 10 分钟
3. [.skills/](.skills/) - 按需阅读

---

**核心阅读时间**：10-15 分钟即可开始使用

**深入理解时间**：45-60 分钟

现在更易管理了！
