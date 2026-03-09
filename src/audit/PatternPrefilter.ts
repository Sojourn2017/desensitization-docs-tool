import { RuleEngine } from '../core/RuleEngine';
import { MergedRules, AuditCandidate } from '../types';
import * as fs from 'fs-extra';

export interface PrefilterOptions {
  contextLines?: number;
  categoryFilter?: string[];
  enableDedup?: boolean;
  onProgress?: (current: number, total: number) => void;
}

export interface PrefilterResult {
  candidates: AuditCandidate[];
  stats: {
    totalFiles: number;
    totalCandidates: number;
    byCategory: Record<string, number>;
    scanTimeMs: number;
  };
}

export class PatternPrefilter {
  private rules: MergedRules;
  private options: PrefilterOptions;

  constructor(rules: MergedRules, options: PrefilterOptions = {}) {
    this.rules = rules;
    this.options = options;
  }

  async scan(filePaths: string[]): Promise<PrefilterResult> {
    const startTime = Date.now();
    const allCandidates: AuditCandidate[] = [];
    const byCategory: Record<string, number> = {};

    for (let i = 0; i < filePaths.length; i++) {
      const filePath = filePaths[i];
      
      if (this.options.onProgress) {
        this.options.onProgress(i + 1, filePaths.length);
      }

      try {
        const content = await fs.readFile(filePath, 'utf8');
        const relativePath = this.getRelativePath(filePath);
        
        const engine = new RuleEngine(this.rules, 'collect', {
          contextLines: this.options.contextLines,
        });
        
        const result = engine.collectMatches(content, filePath, relativePath);
        let candidates = result.candidates;

        if (this.options.categoryFilter && this.options.categoryFilter.length > 0) {
          candidates = candidates.filter(c => 
            c.rule.category && this.options.categoryFilter!.includes(c.rule.category)
          );
        }

        for (const candidate of candidates) {
          const category = candidate.rule.category || 'unknown';
          byCategory[category] = (byCategory[category] || 0) + 1;
        }

        allCandidates.push(...candidates);
      } catch (error) {
        console.warn(`Failed to scan file ${filePath}:`, error);
      }
    }

    const dedupedCandidates = this.options.enableDedup 
      ? this.deduplicateCandidates(allCandidates)
      : allCandidates;

    const scanTimeMs = Date.now() - startTime;

    return {
      candidates: dedupedCandidates,
      stats: {
        totalFiles: filePaths.length,
        totalCandidates: dedupedCandidates.length,
        byCategory,
        scanTimeMs,
      },
    };
  }

  async scanLargeFile(filePath: string, chunkSizeMB: number = 10): Promise<AuditCandidate[]> {
    const candidates: AuditCandidate[] = [];
    const chunkSize = chunkSizeMB * 1024 * 1024;
    
    const stats = await fs.stat(filePath);
    if (stats.size <= chunkSize) {
      const content = await fs.readFile(filePath, 'utf8');
      const relativePath = this.getRelativePath(filePath);
      const engine = new RuleEngine(this.rules, 'collect', {
        contextLines: this.options.contextLines,
      });
      const result = engine.collectMatches(content, filePath, relativePath);
      return result.candidates;
    }

    const content = await fs.readFile(filePath, 'utf8');
    const relativePath = this.getRelativePath(filePath);
    const engine = new RuleEngine(this.rules, 'collect', {
      contextLines: this.options.contextLines,
    });
    const result = engine.collectMatches(content, filePath, relativePath);
    
    return result.candidates;
  }

  private deduplicateCandidates(candidates: AuditCandidate[]): AuditCandidate[] {
    const seen = new Map<string, AuditCandidate>();
    const deduplicated: AuditCandidate[] = [];

    for (const candidate of candidates) {
      const key = `${candidate.content}:${candidate.fileRelativePath}`;
      
      if (!seen.has(key)) {
        seen.set(key, candidate);
        deduplicated.push(candidate);
      } else {
        const existing = seen.get(key)!;
        if (!existing.lineEnd) {
          existing.lineEnd = candidate.lineNumber;
        }
      }
    }

    return deduplicated;
  }

  private getRelativePath(absolutePath: string): string {
    const cwd = process.cwd();
    if (absolutePath.startsWith(cwd)) {
      return absolutePath.slice(cwd.length + 1);
    }
    return absolutePath;
  }
}
