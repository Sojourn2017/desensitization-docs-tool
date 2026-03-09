import { PatternPrefilter, PrefilterResult } from './PatternPrefilter';
import { AIAnalyzer, AnalysisResult } from './AIAnalyzer';
import { AuditReportGenerator } from './AuditReportGenerator';
import { LinkBuilder } from './LinkBuilder';
import { MergedRules, AuditReport, AuditConfig, SensitiveItem } from '../types';
import * as fs from 'fs-extra';
import * as path from 'path';

export interface AuditProgress {
  stage: 'scanning' | 'prefiltering' | 'analyzing' | 'generating' | 'complete';
  current: number;
  total: number;
  message: string;
  estimatedCostUSD?: number;
}

export interface AuditResult {
  report: AuditReport;
  reportPath: string;
  summary: {
    totalItems: number;
    highRisk: number;
    mediumRisk: number;
    lowRisk: number;
    scanTimeMs: number;
    actualCostUSD: number;
  };
}

export class AuditOrchestrator {
  private rules: MergedRules;
  private config: AuditConfig;
  private onProgress?: (progress: AuditProgress) => void;
  private errors: Array<{ stage: string; error: Error }> = [];

  constructor(rules: MergedRules, config: AuditConfig, onProgress?: (progress: AuditProgress) => void) {
    this.rules = rules;
    this.config = {
      contextLines: 5,
      batchSize: 15,
      allowFallback: true,
      outputDir: 'desensitization-report',
      ...config,
    };
    this.onProgress = onProgress;
  }

  async audit(sourcePaths: string[]): Promise<AuditResult> {
    const startTime = Date.now();
    
    try {
      this.reportProgress('scanning', 0, sourcePaths.length, '正在扫描文件...');
      const files = await this.collectFiles(sourcePaths);

      this.reportProgress('prefiltering', 0, files.length, '正在预筛选候选项...');
      const prefilterResult = await this.prefilter(files);

      const estimatedCost = this.estimateCost(prefilterResult);
      if (this.config.maxCost && estimatedCost > this.config.maxCost) {
        throw new Error(`预估成本 $${estimatedCost.toFixed(2)} 超过上限 $${this.config.maxCost}`);
      }

      this.reportProgress(
        'analyzing', 
        0, 
        prefilterResult.candidates.length, 
        `正在 AI 分析候选项... (预估成本: $${estimatedCost.toFixed(2)})`,
        estimatedCost
      );
      
      const analysisResults = await this.analyzeWithAI(prefilterResult);

      this.reportProgress('generating', 0, 1, '正在生成审计报告...');
      const report = await this.generateReport(analysisResults, sourcePaths, startTime);

      const reportPath = await this.saveReport(report);

      this.reportProgress('complete', 1, 1, '审计完成！');

      return {
        report,
        reportPath,
        summary: {
          totalItems: report.stats.totalItems,
          highRisk: report.stats.byRiskLevel.high || 0,
          mediumRisk: report.stats.byRiskLevel.medium || 0,
          lowRisk: report.stats.byRiskLevel.low || 0,
          scanTimeMs: Date.now() - startTime,
          actualCostUSD: report.stats.estimatedCost,
        },
      };
    } catch (error) {
      this.errors.push({ stage: 'orchestration', error: error as Error });
      throw error;
    }
  }

  private async collectFiles(sourcePaths: string[]): Promise<string[]> {
    const files: string[] = [];

    for (const sourcePath of sourcePaths) {
      const absolutePath = path.resolve(sourcePath);
      const stats = await fs.stat(absolutePath);

      if (stats.isFile()) {
        files.push(absolutePath);
      } else if (stats.isDirectory()) {
        const dirFiles = await this.scanDirectory(absolutePath);
        files.push(...dirFiles);
      }
    }

    return files;
  }

  private async scanDirectory(dirPath: string): Promise<string[]> {
    const files: string[] = [];
    const entries = await fs.readdir(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      
      if (entry.isFile() && this.shouldIncludeFile(entry.name)) {
        files.push(fullPath);
      } else if (entry.isDirectory() && !this.shouldExcludeDirectory(entry.name)) {
        const subFiles = await this.scanDirectory(fullPath);
        files.push(...subFiles);
      }
    }

    return files;
  }

  private shouldIncludeFile(filename: string): boolean {
    const supportedExtensions = ['.md', '.markdown', '.txt', '.ts', '.js', '.json', '.yaml', '.yml'];
    return supportedExtensions.some(ext => filename.endsWith(ext));
  }

  private shouldExcludeDirectory(dirname: string): boolean {
    const excludedDirs = ['node_modules', '.git', 'dist', 'build', 'coverage'];
    return excludedDirs.includes(dirname);
  }

  private async prefilter(files: string[]): Promise<PrefilterResult> {
    const prefilter = new PatternPrefilter(this.rules, {
      contextLines: this.config.contextLines,
      enableDedup: true,
      onProgress: (current, total) => {
        this.reportProgress('prefiltering', current, total, `正在预筛选: ${current}/${total} 文件`);
      },
    });

    return await prefilter.scan(files);
  }

  private estimateCost(prefilterResult: PrefilterResult): number {
    if (!this.config.apiKey) {
      return 0;
    }

    const avgContextLength = 500;
    const analyzer = new AIAnalyzer({
      apiKey: this.config.apiKey,
      apiEndpoint: this.config.apiEndpoint,
    });

    return analyzer.estimateBatchCost(prefilterResult.candidates.length, avgContextLength);
  }

  private async analyzeWithAI(prefilterResult: PrefilterResult): Promise<AnalysisResult[]> {
    if (!this.config.apiKey) {
      if (!this.config.allowFallback) {
        throw new Error('未配置 API Key 且禁用了降级模式');
      }
      console.warn('未配置 API Key，使用降级模式');
      return this.fallbackAnalysis(prefilterResult);
    }

    try {
      const analyzer = new AIAnalyzer({
        apiKey: this.config.apiKey,
        apiEndpoint: this.config.apiEndpoint,
        maxRetries: 3,
        timeoutMs: 30000,
      });

      const results: AnalysisResult[] = [];
      const candidates = prefilterResult.candidates;
      const batchSize = this.config.batchSize || 15;

      for (let i = 0; i < candidates.length; i += batchSize) {
        const batch = candidates.slice(i, i + batchSize);
        this.reportProgress(
          'analyzing',
          i,
          candidates.length,
          `AI 分析中: ${i}/${candidates.length} 候选项`
        );

        try {
          const batchResults = await analyzer.analyzeBatch(batch);
          results.push(...batchResults);
        } catch (error) {
          this.errors.push({ stage: 'ai_analysis', error: error as Error });
          
          if (this.config.allowFallback) {
            console.warn('批量分析失败，使用降级判断');
            for (const candidate of batch) {
              const fallbackResult = await analyzer.analyze(candidate);
              results.push(fallbackResult);
            }
          } else {
            throw error;
          }
        }
      }

      return results;
    } catch (error) {
      this.errors.push({ stage: 'ai_setup', error: error as Error });
      
      if (this.config.allowFallback) {
        console.warn('AI 分析不可用，使用降级模式');
        return this.fallbackAnalysis(prefilterResult);
      }
      
      throw error;
    }
  }

  private fallbackAnalysis(prefilterResult: PrefilterResult): AnalysisResult[] {
    return prefilterResult.candidates.map(candidate => ({
      candidate,
      analysis: {
        is_sensitive: true,
        confidence: 0.5,
        category: candidate.rule.category || 'unknown',
        sub_category: candidate.rule.name,
        risk_level: 'medium' as const,
        reason: '降级模式：基于正则规则判断',
        evidence: [`匹配规则: ${candidate.rule.name}`],
        suggested_action: '建议人工审阅确认',
      },
      tokensUsed: 0,
      costUSD: 0,
      usedFallback: true,
    }));
  }

  private async generateReport(
    analysisResults: AnalysisResult[],
    sourcePaths: string[],
    startTime: number
  ): Promise<AuditReport> {
    const sensitiveItems = analysisResults
      .filter(r => r.analysis.is_sensitive)
      .map((r, index) => this.createSensitiveItem(r, index + 1));

    const stats = this.calculateStats(sensitiveItems, analysisResults, startTime);

    return {
      reportId: this.generateReportId(),
      timestamp: new Date().toISOString(),
      scanPaths: sourcePaths,
      toolVersion: this.getToolVersion(),
      aiModel: 'claude-3-5-sonnet-20241022',
      stats,
      items: sensitiveItems,
    };
  }

  private createSensitiveItem(result: AnalysisResult, index: number): SensitiveItem {
    const reportDir = path.resolve(this.config.outputDir || 'desensitization-report');
    const linkBuilder = new LinkBuilder(reportDir);
    
    const links = linkBuilder.buildLinks({
      absolutePath: result.candidate.fileAbsolutePath,
      relativePath: result.candidate.fileRelativePath,
      lineNumber: result.candidate.lineNumber,
      columnNumber: result.candidate.columnStart,
    });

    return {
      id: `S${index.toString().padStart(3, '0')}`,
      candidate: result.candidate,
      analysis: result.analysis,
      links,
    };
  }

  private calculateStats(items: SensitiveItem[], allResults: AnalysisResult[], startTime: number) {
    const byRiskLevel = { high: 0, medium: 0, low: 0 };
    const byCategory: Record<string, number> = {};
    const byFile: Record<string, number> = {};

    items.forEach(item => {
      byRiskLevel[item.analysis.risk_level]++;
      
      const category = item.analysis.category;
      byCategory[category] = (byCategory[category] || 0) + 1;
      
      const file = item.candidate.fileRelativePath;
      byFile[file] = (byFile[file] || 0) + 1;
    });

    const totalCost = allResults.reduce((sum, r) => sum + r.costUSD, 0);

    return {
      totalItems: items.length,
      byRiskLevel,
      byCategory,
      byFile,
      scanTimeMs: Date.now() - startTime,
      estimatedCost: totalCost,
    };
  }

  private async saveReport(report: AuditReport): Promise<string> {
    const outputDir = path.resolve(this.config.outputDir || 'desensitization-report');
    await fs.ensureDir(outputDir);

    const timestamp = new Date(report.timestamp);
    let filename = AuditReportGenerator.generateFilename(timestamp, 'audit');
    
    const existingFiles = await fs.readdir(outputDir);
    filename = AuditReportGenerator.resolveFilenameConflict(filename, existingFiles);

    const reportPath = path.join(outputDir, filename);
    
    const generator = new AuditReportGenerator({
      reportDir: outputDir,
      toolVersion: report.toolVersion,
    });

    const markdown = generator.generate(report);
    await fs.writeFile(reportPath, markdown, 'utf8');

    return reportPath;
  }

  private reportProgress(
    stage: AuditProgress['stage'],
    current: number,
    total: number,
    message: string,
    estimatedCostUSD?: number
  ): void {
    if (this.onProgress) {
      this.onProgress({
        stage,
        current,
        total,
        message,
        estimatedCostUSD,
      });
    }
  }

  private generateReportId(): string {
    return `R${Date.now().toString(36).toUpperCase()}`;
  }

  private getToolVersion(): string {
    try {
      const packageJson = require('../../package.json');
      return packageJson.version;
    } catch {
      return '3.0.0';
    }
  }

  getErrors(): Array<{ stage: string; error: Error }> {
    return this.errors;
  }
}
