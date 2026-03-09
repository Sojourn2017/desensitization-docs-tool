import * as fs from 'fs-extra';
import { DesensitizationChange, ChangeStatus, ChangesData } from '../types';

export class ChangeTracker {
  private changes: DesensitizationChange[] = [];
  private contextChars: number;
  private fileRelativePath: string;

  constructor(fileRelativePath: string, contextChars: number = 50) {
    this.fileRelativePath = fileRelativePath;
    this.contextChars = contextChars;
  }

  recordChange(params: {
    lineNumber: number;
    endLineNumber?: number;
    columnNumber?: number;
    ruleName: string;
    ruleType: 'pattern' | 'keyword' | 'structure';
    originalText: string;
    desensitizedText: string;
    contextBefore: string;
    contextAfter: string;
    confidence: number;
  }): string {
    const id = this.generateId();
    const timestamp = new Date().toISOString();

    const limitedContextBefore = this.limitContext(params.contextBefore, true);
    const limitedContextAfter = this.limitContext(params.contextAfter, false);

    const change: DesensitizationChange = {
      id,
      fileRelativePath: this.fileRelativePath,
      lineNumber: params.lineNumber,
      endLineNumber: params.endLineNumber,
      columnNumber: params.columnNumber,
      ruleName: params.ruleName,
      ruleType: params.ruleType,
      originalText: this.partiallyMaskText(params.originalText),
      desensitizedText: params.desensitizedText,
      contextBefore: limitedContextBefore,
      contextAfter: limitedContextAfter,
      confidence: params.confidence,
      timestamp,
      status: ChangeStatus.Pending,
    };

    this.changes.push(change);
    return id;
  }

  private generateId(): string {
    const nextIndex = this.changes.length + 1;
    return `D${nextIndex.toString().padStart(3, '0')}`;
  }

  private limitContext(text: string, isBefore: boolean): string {
    if (text.length <= this.contextChars) {
      return text;
    }

    if (isBefore) {
      return '...' + text.slice(-this.contextChars);
    } else {
      return text.slice(0, this.contextChars) + '...';
    }
  }

  private partiallyMaskText(text: string): string {
    if (text.length <= 6) {
      return text;
    }

    const visibleChars = 3;
    const start = text.slice(0, visibleChars);
    const end = text.slice(-visibleChars);
    return `${start}***${end}`;
  }

  getAllChanges(): DesensitizationChange[] {
    return [...this.changes];
  }

  getChangeById(id: string): DesensitizationChange | undefined {
    return this.changes.find((change) => change.id === id);
  }

  getChangeCount(): number {
    return this.changes.length;
  }

  async saveToFile(filePath: string, taskId: string): Promise<void> {
    const byFile: Record<string, number> = {};
    const byRule: Record<string, number> = {};

    this.changes.forEach((change) => {
      byFile[change.fileRelativePath] = (byFile[change.fileRelativePath] || 0) + 1;
      byRule[change.ruleName] = (byRule[change.ruleName] || 0) + 1;
    });

    const data: ChangesData = {
      taskId,
      timestamp: new Date().toISOString(),
      totalChanges: this.changes.length,
      changes: this.changes,
      summary: {
        byFile,
        byRule,
      },
    };

    await fs.writeJSON(filePath, data, { spaces: 2 });
  }

  static mergeTrackers(trackers: ChangeTracker[]): ChangeTracker {
    const merged = new ChangeTracker('merged', 50);
    
    let globalId = 1;
    trackers.forEach((tracker) => {
      tracker.getAllChanges().forEach((change) => {
        const newChange = {
          ...change,
          id: `D${globalId.toString().padStart(3, '0')}`,
        };
        merged.changes.push(newChange);
        globalId++;
      });
    });

    return merged;
  }
}
