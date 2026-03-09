# 文档目录

此目录包含组织化的技术和项目文档。

## 目录结构

```
docs/
├── technical/          # 技术规范
│   └── OPENSPEC.md     # API 规范、Schema、接口
└── project/            # 项目管理文档
    ├── PROJECT_STATUS.md   # 当前项目状态
    └── PROJECT_OVERVIEW.md # 可视化概览和图表
```

## 文档用途

### 技术文档

**OPENSPEC.md**
- API 规范和接口
- 规则 Schema 定义
- 任务需求文档 Schema
- 扩展点和插件系统
- 安全考量

### 项目文档

**PROJECT_STATUS.md**
- 当前功能完成状态
- 项目统计和指标
- 已知限制
- 已测试场景
- 下一步和路线图

**PROJECT_OVERVIEW.md**
- 可视化架构图（Mermaid）
- 完整的工作流序列图
- 数据流可视化
- 快速参考表
- 成功指标

## 主要文档（在根目录中）

根目录包含面向用户的核心文档：

- **README.md** - 项目概述和快速开始
- **QUICKSTART.md** - 5 分钟快速上手指南
- **USAGE.md** - 详细使用场景
- **ARCHITECTURE.md** - 开发者的系统架构
- **CONTRIBUTING.md** - 贡献指南
- **CHANGELOG.md** - 版本历史

## 面向不同受众

**用户**：阅读根目录文档（README、QUICKSTART、USAGE）

**开发者**：阅读根目录 + docs/technical/

**项目管理者**：阅读 docs/project/

**AI 代理**：阅读 .cursor/ 和 .skills/

## 导航

- 快速开始 → [../QUICKSTART.md](../QUICKSTART.md)
- 架构说明 → [../ARCHITECTURE.md](../ARCHITECTURE.md)
- 技术规范 → [technical/OPENSPEC.md](technical/OPENSPEC.md)
- 项目状态 → [project/PROJECT_STATUS.md](project/PROJECT_STATUS.md)
