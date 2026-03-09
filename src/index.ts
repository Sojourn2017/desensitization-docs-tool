import * as fs from 'fs-extra';
import * as path from 'path';
import { RuleEngine } from './core/RuleEngine';
import { ProcessorRegistry } from './core/Processor';
import { createLogger, DesensitizedLogger } from './core/Logger';
import { MarkdownProcessor } from './processors/MarkdownProcessor';
import { ChangeTracker } from './core/ChangeTracker';
import { ReviewReport } from './core/ReviewReport';
import {
  loadRulesFromFile,
  loadTaskRequirement,
  saveTaskRequirement,
  collectFiles,
  buildOutputPath,
  desensitizePath,
  generateTaskId,
  getCurrentTimestamp,
} from './utils/fileUtils';
import { RulesConfig, MergedRules, TaskRequirement } from './types';

export class DesensitizationTool {
  private processorRegistry: ProcessorRegistry;
  private logger: DesensitizedLogger | null = null;

  constructor() {
    this.processorRegistry = new ProcessorRegistry();
    this.processorRegistry.register(new MarkdownProcessor());
  }

  async executeTask(taskDir: string): Promise<void> {
    const requirement = await loadTaskRequirement(taskDir);
    if (!requirement) {
      throw new Error(`Failed to load requirement from ${taskDir}`);
    }

    await fs.ensureDir(path.dirname(requirement.logs.log_file));
    
    const rules = await this.loadAndMergeRules(requirement);
    
    this.logger = createLogger(requirement.logs.log_file, rules);
    
    this.logger.info(`Starting desensitization task: ${requirement.task_info.id}`);
    this.logger.info(`Description: ${requirement.task_info.description}`);

    const startTime = Date.now();
    let totalFilesProcessed = 0;
    let totalReplacements = 0;
    const allRuleHits: Record<string, number> = {};
    const allChangeTrackers: ChangeTracker[] = [];
    const allProcessedFiles: string[] = [];  // Track all processed files

    await fs.ensureDir(requirement.output.preview_dir);

    for (const source of requirement.input.sources) {
      this.logger.info(`Processing source: ${desensitizePath(source.path)}`);
      
      const files = await collectFiles(source);
      this.logger.info(`Found ${files.length} files to process`);

      for (const file of files) {
        try {
          const processor = this.processorRegistry.getProcessor(file);
          
          if (!processor) {
            this.logger.warn(`No processor found for file: ${desensitizePath(file)}`);
            continue;
          }

          const content = await fs.readFile(file, 'utf8');
          const result = processor.process(content, rules);

          const baseDir = source.type === 'directory' ? source.path : path.dirname(source.path);
          const outputPath = buildOutputPath(
            file,
            requirement.output.preview_dir,
            requirement.output.preserve_structure,
            baseDir
          );

          await fs.ensureDir(path.dirname(outputPath));
          await fs.writeFile(outputPath, result.content, 'utf8');

          // Track relative path for all processed files
          const relativePath = path.relative(baseDir, file);
          allProcessedFiles.push(relativePath);

          // Always create a change tracker for every file, even if no changes
          // This ensures all processed files appear in the review report
          const changeTracker = this.createChangeTrackerFromDiff(
            relativePath,  // Use relative path instead of desensitized absolute path
            content,
            result.content,
            result.stats.ruleHits
          );
          allChangeTrackers.push(changeTracker);

          totalFilesProcessed++;
          totalReplacements += result.stats.totalReplacements;
          
          for (const [key, value] of Object.entries(result.stats.ruleHits)) {
            allRuleHits[key] = (allRuleHits[key] || 0) + value;
          }

          this.logger.info(
            `Processed: ${desensitizePath(file)} → ${desensitizePath(outputPath)} ` +
            `(${result.stats.totalReplacements} replacements)`
          );

          if (result.warnings.length > 0) {
            for (const warning of result.warnings) {
              this.logger.warn(`  └─ ${warning}`);
            }
          }
        } catch (error) {
          this.logger.error(`Failed to process file: ${desensitizePath(file)}`, error as Error);
        }
      }
    }

    const processingTimeMs = Date.now() - startTime;

    if (requirement.logs.include_statistics) {
      this.logger.logStatistics({
        filesProcessed: totalFilesProcessed,
        totalReplacements,
        ruleHits: allRuleHits,
        processingTimeMs,
      });
    }

    const reviewConfig = requirement.review || {
      enable_report: true,
      diff_context_chars: 50,
      group_by: ['file'],
    };

    if (reviewConfig.enable_report && allChangeTrackers.length > 0) {
      const mergedTracker = ChangeTracker.mergeTrackers(allChangeTrackers);
      const allChanges = mergedTracker.getAllChanges();

      const changesJsonPath = path.join(taskDir, 'changes.json');
      await mergedTracker.saveToFile(changesJsonPath, requirement.task_info.id);
      this.logger.info(`Changes data saved to: ${desensitizePath(changesJsonPath)}`);

      // Always generate review report, even if no changes (to show all processed files)
      const reviewReport = new ReviewReport(allChanges, {
        taskId: requirement.task_info.id,
        totalFiles: totalFilesProcessed,
        processingTimeMs,
        reviewConfig,
        taskDir,
        processedFiles: allProcessedFiles,  // Include all processed files
      });

      await reviewReport.generate();
      
      const reportMode = reviewConfig.report_mode || 'directory';
      const reportLocation = reportMode === 'directory' 
        ? path.join(taskDir, 'review-report')
        : path.join(taskDir, 'review-report.md');
      this.logger.info(`Review report generated: ${desensitizePath(reportLocation)}`);
    }

    this.logger.info('Desensitization task completed');
    this.logger.info(`Preview documents available at: ${requirement.output.preview_dir}`);
    this.logger.close();
  }

  async finalizeTask(taskDir: string): Promise<void> {
    const requirement = await loadTaskRequirement(taskDir);
    if (!requirement) {
      throw new Error(`Failed to load requirement from ${taskDir}`);
    }

    if (!await fs.pathExists(requirement.output.preview_dir)) {
      throw new Error('Preview directory does not exist. Run execution first.');
    }

    await fs.ensureDir(requirement.output.final_dir);
    await fs.copy(requirement.output.preview_dir, requirement.output.final_dir);

    const logContent = `\n[${getCurrentTimestamp()}] Task finalized. Final output saved to: ${requirement.output.final_dir}\n`;
    await fs.appendFile(requirement.logs.log_file, logContent);

    console.log(`Final desensitized documents saved to: ${requirement.output.final_dir}`);
  }

  private createChangeTrackerFromDiff(
    filePath: string,
    original: string,
    desensitized: string,
    ruleHits: Record<string, number>
  ): ChangeTracker {
    const tracker = new ChangeTracker(filePath, 50);

    const originalLines = original.split('\n');
    const desensitizedLines = desensitized.split('\n');

    interface DiffBlock {
      startLine: number;
      endLine: number;
      originalText: string;
      desensitizedText: string;
      ruleName: string;
      ruleType: 'pattern' | 'keyword' | 'structure';
    }

    const diffBlocks: DiffBlock[] = [];
    let currentBlock: DiffBlock | null = null;

    for (let i = 0; i < Math.max(originalLines.length, desensitizedLines.length); i++) {
      const origLine = originalLines[i] || '';
      const desenLine = desensitizedLines[i] || '';

      if (origLine !== desenLine) {
        const primaryRule = Object.keys(ruleHits)[0] || 'unknown';
        const ruleType = this.inferRuleType(primaryRule);

        if (currentBlock && 
            currentBlock.endLine === i && 
            currentBlock.ruleName === primaryRule) {
          currentBlock.endLine = i + 1;
          currentBlock.originalText += '\n' + origLine;
          currentBlock.desensitizedText += '\n' + desenLine;
        } else {
          if (currentBlock) {
            diffBlocks.push(currentBlock);
          }
          currentBlock = {
            startLine: i + 1,
            endLine: i + 1,
            originalText: origLine,
            desensitizedText: desenLine,
            ruleName: primaryRule,
            ruleType,
          };
        }
      } else {
        if (currentBlock) {
          diffBlocks.push(currentBlock);
          currentBlock = null;
        }
      }
    }

    if (currentBlock) {
      diffBlocks.push(currentBlock);
    }

    diffBlocks.forEach((block) => {
      const contextBefore = block.startLine > 1 
        ? originalLines[block.startLine - 2].substring(0, 50) 
        : '';
      const contextAfter = block.endLine < originalLines.length 
        ? originalLines[block.endLine].substring(0, 50) 
        : '';

      tracker.recordChange({
        lineNumber: block.startLine,
        endLineNumber: block.endLine > block.startLine ? block.endLine : undefined,
        ruleName: block.ruleName,
        ruleType: block.ruleType,
        originalText: block.originalText,
        desensitizedText: block.desensitizedText,
        contextBefore,
        contextAfter,
        confidence: 0.8,
      });
    });

    return tracker;
  }

  private inferRuleType(ruleName: string): 'pattern' | 'keyword' | 'structure' {
    if (ruleName.startsWith('pattern:')) return 'pattern';
    if (ruleName.startsWith('keyword:')) return 'keyword';
    if (ruleName.startsWith('structure:')) return 'structure';
    return 'pattern';
  }

  private async loadAndMergeRules(requirement: TaskRequirement): Promise<MergedRules> {
    const configs: RulesConfig[] = [];

    if (requirement.rules.use_default) {
      const defaultRules = await loadRulesFromFile('rules/default-rules.yaml');
      if (defaultRules) {
        configs.push(defaultRules);
      }
    }

    if (requirement.rules.custom_rules_file) {
      const customRules = await loadRulesFromFile(requirement.rules.custom_rules_file);
      if (customRules) {
        configs.push(customRules);
      }
    }

    if (requirement.rules.additional_keywords && requirement.rules.additional_keywords.length > 0) {
      configs.push({
        version: '1.0',
        priority: 5,
        keywords: requirement.rules.additional_keywords,
      });
    }

    return RuleEngine.merge(...configs);
  }

  async createTask(
    description: string,
    sources: Array<{ type: 'directory' | 'file'; path: string; patterns?: string[] }>,
    useDefaultRules: boolean = true,
    customRulesFile?: string
  ): Promise<string> {
    const taskId = generateTaskId();
    const taskDir = path.join('tasks', taskId);
    
    await fs.ensureDir(taskDir);
    await fs.ensureDir(path.join(taskDir, 'preview'));
    await fs.ensureDir(path.join(taskDir, 'output'));

    const requirement: TaskRequirement = {
      task_info: {
        id: taskId,
        description,
        created_at: getCurrentTimestamp(),
      },
      input: {
        sources: sources.map(s => ({
          type: s.type,
          path: s.path,
          recursive: s.type === 'directory' ? true : undefined,
          include_patterns: s.patterns || (s.type === 'directory' ? ['*.md'] : undefined),
          exclude_patterns: s.type === 'directory' ? ['node_modules/**', '**/test/**'] : undefined,
        })),
      },
      rules: {
        use_default: useDefaultRules,
        custom_rules_file: customRulesFile,
        additional_keywords: [],
      },
      output: {
        preview_dir: path.join(taskDir, 'preview'),
        final_dir: path.join(taskDir, 'output'),
        preserve_structure: true,
        add_watermark: false,
      },
      logs: {
        log_file: path.join(taskDir, 'execution.log'),
        include_statistics: true,
      },
      history: {
        iterations: [{
          timestamp: getCurrentTimestamp(),
          changes: 'Initial task creation',
          feedback: '',
        }],
      },
    };

    await saveTaskRequirement(taskDir, requirement);
    
    return taskDir;
  }
}

export * from './types';
export * from './core/RuleEngine';
export * from './core/Processor';
export * from './core/Logger';
export * from './processors/MarkdownProcessor';
export * from './utils/fileUtils';
