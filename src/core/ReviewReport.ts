import { DesensitizationChange, ReviewConfig, FileReportData } from '../types';
import * as fs from 'fs-extra';
import * as path from 'path';
import { flattenPath, detectFileNameConflicts, resolveFileNameConflicts } from '../utils/fileUtils';

export interface ReviewReportConfig {
  taskId: string;
  totalFiles: number;
  processingTimeMs: number;
  reviewConfig: ReviewConfig;
  taskDir: string;
  processedFiles?: string[];  // All processed files, even if no changes
}

export interface ReportStats {
  totalChanges: number;
  byFile: Record<string, number>;
  byRuleType: Record<string, number>;
  byRule: Record<string, number>;
}

export class ReviewReport {
  private changes: DesensitizationChange[];
  private config: ReviewReportConfig;

  constructor(changes: DesensitizationChange[], config: ReviewReportConfig) {
    this.changes = changes;
    this.config = config;
  }

  async generate(): Promise<void> {
    const reportMode = this.config.reviewConfig.report_mode || 'directory';
    
    if (reportMode === 'directory') {
      await this.generateDirectory();
    } else {
      await this.generateSingleFileMode();
    }
  }

  private async generateSingleFileMode(): Promise<void> {
    const reportContent = this.generateSingleFile();
    const reportPath = path.join(this.config.taskDir, 'review-report.md');
    await fs.writeFile(reportPath, reportContent, 'utf8');
    console.log(`生成审核报告：${reportPath}`);
  }

  generateSingleFile(): string {
    const sections: string[] = [];

    sections.push(this.generateHeader());
    sections.push(this.generateSummary());

    if (this.config.reviewConfig.group_by.includes('file')) {
      sections.push(this.generateFileGrouping());
    }

    if (this.config.reviewConfig.group_by.includes('rule_type')) {
      sections.push(this.generateRuleGrouping());
    }

    sections.push(this.generateFeedbackGuide());

    return sections.join('\n\n');
  }

  private generateHeader(): string {
    return `# 脱敏审核报告

**任务 ID:** \`${this.config.taskId}\`  
**生成时间:** ${new Date().toISOString()}  
**处理文件数:** ${this.config.totalFiles}  
**总变更数:** ${this.changes.length}  
**处理时间:** ${this.config.processingTimeMs}ms

---`;
  }

  private generateSummary(): string {
    const byFile: Record<string, number> = {};
    const byRule: Record<string, number> = {};
    const byRuleType: Record<string, number> = {};

    this.changes.forEach((change) => {
      byFile[change.fileRelativePath] = (byFile[change.fileRelativePath] || 0) + 1;
      byRule[change.ruleName] = (byRule[change.ruleName] || 0) + 1;
      byRuleType[change.ruleType] = (byRuleType[change.ruleType] || 0) + 1;
    });

    // Add files with no changes if processedFiles is provided
    if (this.config.processedFiles) {
      this.config.processedFiles.forEach((file) => {
        if (!byFile[file]) {
          byFile[file] = 0;
        }
      });
    }

    let summary = `## 📊 执行摘要\n\n`;
    summary += `### 按文件统计\n\n`;
    Object.entries(byFile)
      .sort(([fileA], [fileB]) => fileA.localeCompare(fileB))
      .forEach(([file, count]) => {
        const status = count > 0 ? `${count} 次变更` : '✓ 无需脱敏';
        summary += `- \`${file}\`: ${status}\n`;
      });

    if (Object.keys(byRuleType).length > 0) {
      summary += `\n### 按规则类型统计\n\n`;
      Object.entries(byRuleType).forEach(([type, count]) => {
        summary += `- **${type}**: ${count} 次\n`;
      });

      summary += `\n### 规则命中详情\n\n`;
      Object.entries(byRule)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .forEach(([rule, count]) => {
          summary += `- \`${rule}\`: ${count} 次\n`;
        });
    }

    return summary;
  }

  private generateFileGrouping(): string {
    const byFile: Map<string, DesensitizationChange[]> = new Map();

    this.changes.forEach((change) => {
      if (!byFile.has(change.fileRelativePath)) {
        byFile.set(change.fileRelativePath, []);
      }
      byFile.get(change.fileRelativePath)!.push(change);
    });

    let section = `## 📂 按文件分组\n\n`;

    Array.from(byFile.entries())
      .sort(([fileA], [fileB]) => fileA.localeCompare(fileB))
      .forEach(([file, fileChanges]) => {
        section += `### 📄 ${file}\n\n`;
        section += `**变更数:** ${fileChanges.length}\n\n`;

        fileChanges.forEach((change) => {
          section += this.generateChangeEntry(change);
          section += '\n---\n\n';
        });
      });

    return section;
  }

  private generateRuleGrouping(): string {
    const byRule: Map<string, DesensitizationChange[]> = new Map();

    this.changes.forEach((change) => {
      if (!byRule.has(change.ruleName)) {
        byRule.set(change.ruleName, []);
      }
      byRule.get(change.ruleName)!.push(change);
    });

    let section = `## 🏷️ 按规则类型分组\n\n`;

    Array.from(byRule.entries())
      .sort(([, a], [, b]) => b.length - a.length)
      .forEach(([rule, ruleChanges]) => {
        section += `### ${rule} (${ruleChanges.length} 次)\n\n`;
        
        const changeIds = ruleChanges.map((c) => c.id).join(', ');
        section += `**变更 ID:** ${changeIds}\n\n`;

        section += `**类型:** \`${ruleChanges[0].ruleType}\`\n\n`;

        section += `**示例：**\n\n`;
        const example = ruleChanges[0];
        section += `- **位置:** \`${example.fileRelativePath}\` 第 ${example.lineNumber} 行\n`;
        section += `- **原文:** \`${example.originalText}\`\n`;
        section += `- **替换:** \`${example.desensitizedText}\`\n\n`;
      });

    return section;
  }

  private generateChangeEntry(change: DesensitizationChange): string {
    let entry = `#### [${change.id}] 第 ${change.lineNumber} 行\n\n`;
    
    entry += `- **规则:** \`${change.ruleName}\` (${change.ruleType})\n`;
    entry += `- **置信度:** ${(change.confidence * 100).toFixed(0)}%\n`;
    entry += `- **时间:** ${change.timestamp}\n\n`;

    entry += `**原文：**\n\n\`\`\`\n${change.originalText}\n\`\`\`\n\n`;

    entry += `**脱敏后：**\n\n\`\`\`\n${change.desensitizedText}\n\`\`\`\n\n`;

    if (change.contextBefore || change.contextAfter) {
      entry += `**上下文：**\n\n\`\`\`\n${change.contextBefore}【此处变更】${change.contextAfter}\n\`\`\`\n\n`;
    }

    return entry;
  }

  private generateFeedbackGuide(): string {
    return `## 📝 反馈指南

### 如何提供反馈

在 AI 会话中，你可以通过变更 ID 来引用和反馈：

**接受变更：**
- "D001 正确，保留"
- "D003-D005 都没问题"

**拒绝变更（误报）：**
- "D001 不应该脱敏，这是日期格式"
- "D007 和 D012 是误报，请排除"

**批量操作：**
- "D001, D003, D007 都是误报"
- "除了 D002 外，其他都正确"

### 变更 ID 格式

- 格式：\`D{序号:03d}\`（如 D001, D002, D100）
- 作用域：当前任务内唯一
- 顺序：按处理顺序分配

### 反馈后的流程

1. AI 会分析你的反馈，识别误报原因
2. 生成规则调整建议（如添加排除模式）
3. 请你确认建议
4. 自动更新需求文档并重新执行
5. 生成新的审核报告供你复审

---

**准备好了吗？** 请审阅上面的变更，并告诉我你的反馈！`;
  }

  private extractContextLines(
    fileContent: string,
    lineNumber: number,
    contextLines: number
  ): { before: string[]; after: string[] } {
    const lines = fileContent.split('\n');
    const targetIndex = lineNumber - 1;
    
    const startBefore = Math.max(0, targetIndex - contextLines);
    const endBefore = targetIndex;
    const before = lines.slice(startBefore, endBefore);
    
    const startAfter = targetIndex + 1;
    const endAfter = Math.min(lines.length, targetIndex + 1 + contextLines);
    const after = lines.slice(startAfter, endAfter);
    
    return { before, after };
  }

  private generatePerFileReport(fileData: FileReportData, fileContent?: string): string {
    const sections: string[] = [];
    
    sections.push(this.generatePerFileHeader(fileData));
    
    // If no changes, show a clean status message
    if (fileData.changes.length === 0) {
      sections.push(`## ✅ 处理结果\n\n此文件无需脱敏，内容已保持原样。\n\n[返回总览](index.md) | [查看完整文件](../preview/${fileData.filePath})`);
    } else {
      sections.push(this.generateChangeTable(fileData.changes));
      sections.push(this.generatePerFileChangeDetails(fileData, fileContent));
    }
    
    return sections.join('\n\n');
  }

  private generatePerFileHeader(fileData: FileReportData): string {
    const ruleTypeStats = Object.keys(fileData.stats.byRuleType).length > 0
      ? Object.entries(fileData.stats.byRuleType)
          .map(([type, count]) => `${type} (${count} 次)`)
          .join(', ')
      : '无';
    
    return `# ${fileData.filePath} 脱敏报告

**文件路径:** ${fileData.filePath}  
**变更数:** ${fileData.stats.totalChanges}  
**规则类型:** ${ruleTypeStats}

[返回总览](index.md) | [查看完整文件](../preview/${fileData.filePath})

---`;
  }

  private generateChangeTable(changes: DesensitizationChange[]): string {
    let table = `## 📋 变更目录\n\n`;
    
    const sortedChanges = [...changes].sort((a, b) => a.lineNumber - b.lineNumber);
    
    sortedChanges.forEach((change, index) => {
      const anchorId = change.id.toLowerCase();
      const lineRange = this.formatLineRange(change);
      
      table += `${index + 1}. [${change.id} - ${lineRange}](#${anchorId}) - ${this.getRuleDisplayName(change)} (${change.ruleType})\n`;
    });
    
    table += `\n**提示:** 点击变更 ID 跳转到详细 diff\n\n---`;
    
    return table;
  }

  private formatLineRange(change: DesensitizationChange): string {
    if (change.endLineNumber && change.endLineNumber > change.lineNumber) {
      return `L${change.lineNumber}-L${change.endLineNumber}`;
    }
    return `L${change.lineNumber}`;
  }

  private getRuleDisplayName(change: DesensitizationChange): string {
    if (change.desensitizedText.includes('CODE_BLOCK_MASKED')) {
      return 'CODE_BLOCK_MASKED';
    }
    if (change.desensitizedText.includes('PHONE_REDACTED')) {
      return 'PHONE_REDACTED';
    }
    if (change.desensitizedText.includes('EMAIL_REDACTED')) {
      return 'EMAIL_REDACTED';
    }
    return change.ruleName.split(':').pop() || change.ruleName;
  }

  private generatePerFileChangeDetails(fileData: FileReportData, fileContent?: string): string {
    let details = `## 🔄 变更详情\n\n`;
    
    const sortedChanges = [...fileData.changes].sort((a, b) => a.lineNumber - b.lineNumber);
    const contextLines = this.config.reviewConfig.context_lines || 5;
    
    sortedChanges.forEach((change, index) => {
      const anchorId = change.id.toLowerCase();
      details += `<div id="${anchorId}"></div>\n\n`;
      details += this.generateChangeDetail(change, fileContent, contextLines);
      
      if (index < sortedChanges.length - 1) {
        details += '\n---\n\n';
      }
    });
    
    return details;
  }

  private generateChangeDetail(
    change: DesensitizationChange,
    fileContent: string | undefined,
    contextLines: number
  ): string {
    const lineRange = change.endLineNumber && change.endLineNumber > change.lineNumber
      ? `第 ${change.lineNumber}-${change.endLineNumber} 行`
      : `第 ${change.lineNumber} 行`;
    
    let detail = `### [${change.id}] ${lineRange}\n\n`;
    detail += `**规则:** \`${change.ruleName}\` (置信度: ${(change.confidence * 100).toFixed(0)}%)  \n`;
    detail += `**时间:** ${change.timestamp}\n\n`;
    
    let fullOriginalText = change.originalText;
    if (fileContent) {
      fullOriginalText = this.extractFullOriginalText(fileContent, change);
      
      if (contextLines > 0) {
        const context = this.extractContextLines(fileContent, change.lineNumber, contextLines);
        if (context.before.length > 0 || context.after.length > 0) {
          detail += `**上下文 (前后 ${contextLines} 行):**\n\n\`\`\`markdown\n`;
          
          const startLine = change.lineNumber - context.before.length;
          context.before.forEach((line, i) => {
            detail += `${startLine + i}: ${line}\n`;
          });
          
          const endLine = change.endLineNumber || change.lineNumber;
          const changeLines = fileContent.split('\n').slice(change.lineNumber - 1, endLine);
          changeLines.forEach((line, i) => {
            detail += `${change.lineNumber + i}: ${line}\n`;
          });
          
          const afterStartLine = endLine + 1;
          context.after.forEach((line, i) => {
            detail += `${afterStartLine + i}: ${line}\n`;
          });
          
          detail += `\`\`\`\n\n`;
        }
      }
    }
    
    detail += `**原文:**\n\n\`\`\`\n${fullOriginalText}\n\`\`\`\n\n`;
    detail += `**脱敏后:**\n\n\`\`\`\n${change.desensitizedText}\n\`\`\`\n\n`;
    
    const originalLines = fullOriginalText.split('\n');
    const desensitizedLines = change.desensitizedText.split('\n');
    
    detail += `**Diff:**\n\n\`\`\`diff\n`;
    originalLines.forEach(line => {
      detail += `- ${line}\n`;
    });
    desensitizedLines.forEach(line => {
      detail += `+ ${line}\n`;
    });
    detail += `\`\`\`\n\n`;
    
    detail += `[返回目录](#变更目录) | [查看完整文件](../preview/${change.fileRelativePath}#L${change.lineNumber})\n`;
    
    return detail;
  }

  private extractFullOriginalText(fileContent: string, change: DesensitizationChange): string {
    const lines = fileContent.split('\n');
    const startLine = change.lineNumber - 1;
    const endLine = (change.endLineNumber || change.lineNumber) - 1;
    
    return lines.slice(startLine, endLine + 1).join('\n');
  }

  private generateIndex(
    allFilesData: FileReportData[], 
    stats: ReportStats,
    filePathToReportName?: Map<string, string>
  ): string {
    const sections: string[] = [];
    
    sections.push(this.generateIndexHeader(stats));
    sections.push(this.generateIndexSummary(stats, allFilesData, filePathToReportName));
    sections.push(this.generateFileReportsList(allFilesData, filePathToReportName));
    sections.push(this.generateIndexUsageGuide());
    
    return sections.join('\n\n');
  }

  private generateIndexHeader(stats: ReportStats): string {
    return `# 脱敏审核报告总览

**任务 ID:** \`${this.config.taskId}\`  
**生成时间:** ${new Date().toISOString()}  
**处理文件数:** ${this.config.totalFiles}  
**总变更数:** ${stats.totalChanges}  
**处理时间:** ${this.config.processingTimeMs}ms

---`;
  }

  private generateIndexSummary(
    stats: ReportStats, 
    allFilesData: FileReportData[],
    filePathToReportName?: Map<string, string>
  ): string {
    let summary = `## 📊 统计摘要\n\n`;
    
    summary += `### 按文件统计\n\n`;
    const sortedByFile = Object.entries(stats.byFile)
      .sort(([, a], [, b]) => b - a);
    
    sortedByFile.forEach(([file, count]) => {
      const reportFileName = filePathToReportName?.get(file) || (flattenPath(file) + '.md');
      const status = count > 0 ? `${count} 次变更` : '✓ 无需脱敏';
      summary += `- ${file}: ${status} - [查看报告](${reportFileName})\n`;
    });
    
    if (Object.keys(stats.byRuleType).length > 0) {
      summary += `\n### 按规则类型统计\n\n`;
      Object.entries(stats.byRuleType)
        .sort(([, a], [, b]) => b - a)
        .forEach(([type, count]) => {
          summary += `- **${type}**: ${count} 次\n`;
        });
    }
    
    return summary;
  }

  private generateFileReportsList(
    allFilesData: FileReportData[],
    filePathToReportName?: Map<string, string>
  ): string {
    let list = `## 📂 文件报告列表\n\n`;
    
    const sortedFiles = [...allFilesData].sort((a, b) => 
      b.stats.totalChanges - a.stats.totalChanges
    );
    
    sortedFiles.forEach((fileData, index) => {
      const reportFileName = filePathToReportName?.get(fileData.filePath) || (flattenPath(fileData.filePath) + '.md');
      const status = fileData.stats.totalChanges > 0 
        ? `${fileData.stats.totalChanges} 处变更` 
        : '✓ 无需脱敏';
      list += `${index + 1}. [${fileData.filePath}](${reportFileName}) - ${status}\n`;
    });
    
    return list;
  }

  private generateIndexUsageGuide(): string {
    return `## 📝 使用指南

### 如何审核报告

1. **查看总览**: 在上方的统计摘要中了解整体变更情况
2. **选择文件**: 从文件报告列表中点击链接，进入具体文件的报告
3. **审阅变更**: 在文件报告中查看变更目录，点击跳转到详细 diff
4. **提供反馈**: 通过变更 ID 在 AI 会话中提供反馈

### 如何提供反馈

在 AI 会话中，你可以通过变更 ID 来引用和反馈：

**接受变更：**
- "D001 正确，保留"
- "D003-D005 都没问题"

**拒绝变更（误报）：**
- "D001 不应该脱敏，这是日期格式"
- "D007 和 D012 是误报，请排除"

**批量操作：**
- "D001, D003, D007 都是误报"
- "除了 D002 外，其他都正确"

### 变更 ID 格式

- 格式：\`D{序号:03d}\`（如 D001, D002, D100）
- 作用域：当前任务内唯一
- 顺序：按文件和行号排序分配

---

**准备好了吗？** 请从上方的文件列表选择一个文件开始审核！`;
  }

  async generateDirectory(): Promise<void> {
    const reportDir = path.join(this.config.taskDir, 'review-report');
    await fs.ensureDir(reportDir);
    
    const filesData = this.groupChangesByFile();
    
    const allFilePaths = filesData.map(fd => fd.filePath);
    const conflicts = detectFileNameConflicts(allFilePaths);
    const resolutions = resolveFileNameConflicts(conflicts);
    
    const fileContentsMap = await this.loadOriginalFileContents(filesData);
    
    // Build a map from filePath to reportFileName
    const filePathToReportName = new Map<string, string>();
    
    for (const fileData of filesData) {
      let reportFileName: string;
      if (resolutions.has(fileData.filePath)) {
        reportFileName = resolutions.get(fileData.filePath)!;
      } else {
        const flattenedPath = flattenPath(fileData.filePath);
        reportFileName = flattenedPath.endsWith('.md') ? flattenedPath : flattenedPath + '.md';
      }
      
      filePathToReportName.set(fileData.filePath, reportFileName);
      
      const reportPath = path.join(reportDir, reportFileName);
      const fileContent = fileContentsMap.get(fileData.filePath);
      const reportContent = this.generatePerFileReport(fileData, fileContent);
      
      await fs.writeFile(reportPath, reportContent, 'utf8');
    }
    
    const stats = this.calculateStats(filesData);
    const indexContent = this.generateIndex(filesData, stats, filePathToReportName);
    const indexPath = path.join(reportDir, 'index.md');
    await fs.writeFile(indexPath, indexContent, 'utf8');
    
    console.log(`生成审核报告目录：${reportDir}`);
    console.log(`- 文件报告数：${filesData.length}`);
    console.log(`- 总变更数：${stats.totalChanges}`);
  }

  private groupChangesByFile(): FileReportData[] {
    const byFile = new Map<string, DesensitizationChange[]>();
    
    // Group changes by file
    this.changes.forEach(change => {
      if (!byFile.has(change.fileRelativePath)) {
        byFile.set(change.fileRelativePath, []);
      }
      byFile.get(change.fileRelativePath)!.push(change);
    });
    
    // Add files with no changes if processedFiles is provided
    if (this.config.processedFiles) {
      this.config.processedFiles.forEach(file => {
        if (!byFile.has(file)) {
          byFile.set(file, []);  // Empty changes array for files with no changes
        }
      });
    }
    
    const filesData: FileReportData[] = [];
    
    byFile.forEach((changes, filePath) => {
      const byRuleType: Record<string, number> = {};
      changes.forEach(change => {
        byRuleType[change.ruleType] = (byRuleType[change.ruleType] || 0) + 1;
      });
      
      filesData.push({
        filePath,
        changes: changes.sort((a, b) => a.lineNumber - b.lineNumber),
        stats: {
          totalChanges: changes.length,
          byRuleType,
        },
      });
    });
    
    return filesData.sort((a, b) => a.filePath.localeCompare(b.filePath));
  }

  private async loadOriginalFileContents(filesData: FileReportData[]): Promise<Map<string, string>> {
    const contentsMap = new Map<string, string>();
    
    for (const fileData of filesData) {
      try {
        const possiblePaths = [
          path.join(process.cwd(), fileData.filePath),
          path.join(process.cwd(), 'docs', fileData.filePath),
          path.join(this.config.taskDir, '..', '..', fileData.filePath),
        ];
        
        for (const filePath of possiblePaths) {
          if (await fs.pathExists(filePath)) {
            const content = await fs.readFile(filePath, 'utf8');
            contentsMap.set(fileData.filePath, content);
            break;
          }
        }
      } catch (error) {
        // 上下文行显示是可选的，加载失败时跳过
      }
    }
    
    return contentsMap;
  }

  private calculateStats(filesData: FileReportData[]): ReportStats {
    const byFile: Record<string, number> = {};
    const byRuleType: Record<string, number> = {};
    const byRule: Record<string, number> = {};
    
    let totalChanges = 0;
    
    filesData.forEach(fileData => {
      byFile[fileData.filePath] = fileData.stats.totalChanges;
      totalChanges += fileData.stats.totalChanges;
      
      fileData.changes.forEach(change => {
        byRuleType[change.ruleType] = (byRuleType[change.ruleType] || 0) + 1;
        byRule[change.ruleName] = (byRule[change.ruleName] || 0) + 1;
      });
    });
    
    return { totalChanges, byFile, byRuleType, byRule };
  }
}
