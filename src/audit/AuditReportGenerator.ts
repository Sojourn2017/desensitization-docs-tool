import { SensitiveItem, AuditReport, AuditReportStats, RiskLevel } from '../types';
import { LinkBuilder } from './LinkBuilder';
import * as path from 'path';

export interface ReportGeneratorConfig {
  reportDir: string;
  toolVersion: string;
  includeMetadata?: boolean;
  validateFormat?: boolean;
}

export class AuditReportGenerator {
  private config: ReportGeneratorConfig;
  private linkBuilder: LinkBuilder;

  constructor(config: ReportGeneratorConfig) {
    this.config = {
      includeMetadata: true,
      validateFormat: true,
      ...config,
    };
    this.linkBuilder = new LinkBuilder(config.reportDir);
  }

  generate(report: AuditReport): string {
    const sections: string[] = [];

    sections.push(this.generateHeader(report));
    sections.push(this.generateStatsSummary(report.stats));
    
    if (report.items.length === 0) {
      sections.push(this.generateEmptyReport());
    } else {
      sections.push(this.generateItemsByRiskLevel(report.items, 'high'));
      sections.push(this.generateItemsByRiskLevel(report.items, 'medium'));
      sections.push(this.generateItemsByRiskLevel(report.items, 'low'));
      sections.push(this.generateActionChecklist(report.items));
    }

    if (this.config.includeMetadata) {
      sections.push(this.generateMetadata(report));
    }

    const markdown = sections.join('\n\n');

    if (this.config.validateFormat) {
      this.validateMarkdown(markdown);
    }

    return markdown;
  }

  private generateHeader(report: AuditReport): string {
    const timestamp = new Date(report.timestamp).toLocaleString('zh-CN');
    const riskEmojis = {
      high: '🔴',
      medium: '🟡',
      low: '🟢',
    };

    const riskSummary = Object.entries(report.stats.byRiskLevel)
      .map(([level, count]) => `${riskEmojis[level as RiskLevel]} ${this.getRiskLevelText(level as RiskLevel)}: ${count}`)
      .join(', ');

    return `# 敏感信息审计报告

**扫描时间**: ${timestamp}  
**扫描路径**: ${report.scanPaths.map(p => `\`${p}\``).join(', ')}  
**发现敏感项**: ${report.stats.totalItems} 个 (${riskSummary})  
**扫描耗时**: ${(report.stats.scanTimeMs / 1000).toFixed(1)}s

---`;
  }

  private generateStatsSummary(stats: AuditReportStats): string {
    let summary = `## 📊 统计摘要\n\n`;
    
    summary += `| 类型 | 数量 | 高风险 | 中风险 | 低风险 |\n`;
    summary += `|------|------|--------|--------|--------|\n`;
    
    const categoryStats = new Map<string, { total: number; high: number; medium: number; low: number }>();
    
    Object.entries(stats.byCategory).forEach(([category, count]) => {
      categoryStats.set(category, { total: count, high: 0, medium: 0, low: 0 });
    });

    summary += `| **总计** | **${stats.totalItems}** | **${stats.byRiskLevel.high || 0}** | **${stats.byRiskLevel.medium || 0}** | **${stats.byRiskLevel.low || 0}** |\n`;

    return summary;
  }

  private generateEmptyReport(): string {
    return `## ✅ 扫描结果

未发现敏感信息。所有扫描的文档均符合安全要求。`;
  }

  private generateItemsByRiskLevel(items: SensitiveItem[], riskLevel: RiskLevel): string {
    const filtered = items.filter(item => item.analysis.risk_level === riskLevel);
    
    if (filtered.length === 0) {
      return '';
    }

    const emoji = {
      high: '🔴',
      medium: '🟡',
      low: '🟢',
    }[riskLevel];

    const title = `${emoji} ${this.getRiskLevelText(riskLevel)}项 (${filtered.length})`;
    
    let section = `## ${title}\n\n`;

    for (const item of filtered) {
      section += this.generateItemDetail(item);
      section += '\n---\n\n';
    }

    return section;
  }

  private generateItemDetail(item: SensitiveItem): string {
    const riskEmoji = {
      high: '🚨',
      medium: '⚠️',
      low: 'ℹ️',
    }[item.analysis.risk_level];

    let detail = `### [${item.id}] ${riskEmoji} ${item.analysis.sub_category}\n\n`;
    
    detail += `**文件**: [\`${item.candidate.fileRelativePath}:${item.candidate.lineNumber}\`](${item.links.relative})  \n`;
    detail += `**类型**: ${item.analysis.category} - ${item.analysis.sub_category}  \n`;
    detail += `**风险等级**: ${this.getRiskEmoji(item.analysis.risk_level)} ${this.getRiskLevelText(item.analysis.risk_level)}  \n`;
    detail += `**置信度**: ${(item.analysis.confidence * 100).toFixed(0)}%\n\n`;

    detail += `**敏感原因**:\n`;
    detail += `${item.analysis.reason}\n\n`;
    
    if (item.analysis.evidence.length > 0) {
      detail += `**证据**:\n`;
      item.analysis.evidence.forEach(e => {
        detail += `- ${e}\n`;
      });
      detail += `\n`;
    }

    detail += `**代码位置**:\n\n`;
    detail += this.generateCodeSnippet(item);
    detail += `\n`;

    detail += `**建议处理**:\n`;
    detail += `${item.analysis.suggested_action}\n\n`;

    detail += LinkBuilder.formatForDisplay(item.links);
    detail += `\n\n`;

    return detail;
  }

  private generateCodeSnippet(item: SensitiveItem): string {
    const contextBefore = item.candidate.contextBefore.split('\n').filter(l => l.trim());
    const contextAfter = item.candidate.contextAfter.split('\n').filter(l => l.trim());
    
    let snippet = '```markdown\n';
    
    const startLine = item.candidate.lineNumber - contextBefore.length;
    contextBefore.forEach((line, i) => {
      snippet += `${startLine + i}| ${line}\n`;
    });
    
    snippet += `${item.candidate.lineNumber}| ${this.highlightMatch(item.candidate.content)}\n`;
    
    const afterStartLine = item.candidate.lineNumber + 1;
    contextAfter.forEach((line, i) => {
      snippet += `${afterStartLine + i}| ${line}\n`;
    });
    
    snippet += '```';
    
    return snippet;
  }

  private highlightMatch(content: string): string {
    return `【${content}】`;
  }

  private generateActionChecklist(items: SensitiveItem[]): string {
    const byRisk = {
      high: items.filter(i => i.analysis.risk_level === 'high'),
      medium: items.filter(i => i.analysis.risk_level === 'medium'),
      low: items.filter(i => i.analysis.risk_level === 'low'),
    };

    let checklist = `## 📝 处理建议\n\n`;

    if (byRisk.high.length > 0) {
      checklist += `### 立即处理（高风险）\n\n`;
      byRisk.high.forEach(item => {
        checklist += `- [ ] ${item.id} - ${item.analysis.sub_category} (${item.candidate.fileRelativePath}:${item.candidate.lineNumber})\n`;
      });
      checklist += `\n`;
    }

    if (byRisk.medium.length > 0) {
      checklist += `### 建议处理（中风险）\n\n`;
      byRisk.medium.forEach(item => {
        checklist += `- [ ] ${item.id} - ${item.analysis.sub_category} (${item.candidate.fileRelativePath}:${item.candidate.lineNumber})\n`;
      });
      checklist += `\n`;
    }

    if (byRisk.low.length > 0) {
      checklist += `### 可选处理（低风险）\n\n`;
      byRisk.low.forEach(item => {
        checklist += `- [ ] ${item.id} - ${item.analysis.sub_category} (${item.candidate.fileRelativePath}:${item.candidate.lineNumber})\n`;
      });
      checklist += `\n`;
    }

    return checklist;
  }

  private generateMetadata(report: AuditReport): string {
    return `---

**报告生成工具**: desensitization-docs-tool v${this.config.toolVersion}  
**生成时间**: ${new Date(report.timestamp).toISOString()}  
**扫描路径**: ${report.scanPaths.join(', ')}  
**AI 模型**: ${report.aiModel}  
**预估成本**: $${report.stats.estimatedCost.toFixed(2)}`;
  }

  private getRiskLevelText(level: RiskLevel): string {
    const texts = {
      high: '高风险',
      medium: '中风险',
      low: '低风险',
    };
    return texts[level];
  }

  private getRiskEmoji(level: RiskLevel): string {
    const emojis = {
      high: '🔴',
      medium: '🟡',
      low: '🟢',
    };
    return emojis[level];
  }

  private validateMarkdown(markdown: string): void {
    const issues: string[] = [];

    const codeBlockCount = (markdown.match(/```/g) || []).length;
    if (codeBlockCount % 2 !== 0) {
      issues.push('检测到未闭合的代码块');
    }

    const linkPattern = /\[([^\]]+)\]\(([^)]+)\)/g;
    let match;
    while ((match = linkPattern.exec(markdown)) !== null) {
      const link = match[2];
      if (link.includes(' ') && !link.startsWith('http') && !link.startsWith('file://')) {
        issues.push(`链接包含未编码的空格: ${link}`);
      }
    }

    if (issues.length > 0) {
      console.warn('Markdown 格式警告:', issues);
    }
  }

  static generateFilename(timestamp: Date, description: string = 'audit'): string {
    const year = timestamp.getFullYear();
    const month = (timestamp.getMonth() + 1).toString().padStart(2, '0');
    const day = timestamp.getDate().toString().padStart(2, '0');
    const hour = timestamp.getHours().toString().padStart(2, '0');
    const minute = timestamp.getMinutes().toString().padStart(2, '0');
    
    return `${year}${month}${day}${hour}${minute}-${description}-report.md`;
  }

  static resolveFilenameConflict(baseFilename: string, existingFiles: string[]): string {
    if (!existingFiles.includes(baseFilename)) {
      return baseFilename;
    }

    const match = baseFilename.match(/^(.+?)(-(\d+))?(\.[^.]+)$/);
    if (!match) {
      return baseFilename;
    }

    const [, base, , currentNum, ext] = match;
    let num = currentNum ? parseInt(currentNum, 10) + 1 : 2;

    while (existingFiles.includes(`${base}-${num}${ext}`)) {
      num++;
    }

    return `${base}-${num}${ext}`;
  }
}
