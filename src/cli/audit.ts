#!/usr/bin/env node

import { AuditOrchestrator, AuditProgress } from '../audit/AuditOrchestrator';
import { RuleEngine } from '../core/RuleEngine';
import { AuditConfig } from '../types';
import * as fs from 'fs-extra';
import * as path from 'path';
import * as yaml from 'js-yaml';

interface CliArgs {
  source: string[];
  output?: string;
  maxCost?: number;
  verbose?: boolean;
  noFallback?: boolean;
  apiKey?: string;
}

function parseArgs(args: string[]): CliArgs {
  const result: CliArgs = {
    source: [],
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    if (arg === '--source' && i + 1 < args.length) {
      result.source.push(args[++i]);
    } else if (arg === '--output' && i + 1 < args.length) {
      result.output = args[++i];
    } else if (arg === '--max-cost' && i + 1 < args.length) {
      result.maxCost = parseFloat(args[++i]);
    } else if (arg === '--verbose') {
      result.verbose = true;
    } else if (arg === '--no-fallback') {
      result.noFallback = true;
    } else if (arg === '--api-key' && i + 1 < args.length) {
      result.apiKey = args[++i];
    }
  }

  return result;
}

async function loadRules() {
  const defaultRulesPath = path.join(process.cwd(), 'rules', 'default-rules.yaml');
  const customRulesPath = path.join(process.cwd(), 'rules', 'custom-rules.yaml');

  const defaultRulesContent = await fs.readFile(defaultRulesPath, 'utf8');
  const defaultRules = yaml.load(defaultRulesContent) as any;

  let customRules = null;
  if (await fs.pathExists(customRulesPath)) {
    const customRulesContent = await fs.readFile(customRulesPath, 'utf8');
    customRules = yaml.load(customRulesContent) as any;
  }

  return RuleEngine.merge(defaultRules, customRules);
}

function displayProgress(progress: AuditProgress): void {
  const stageEmojis = {
    scanning: '🔍',
    prefiltering: '📊',
    analyzing: '🤖',
    generating: '📝',
    complete: '✅',
  };

  const emoji = stageEmojis[progress.stage];
  const percentage = progress.total > 0 ? Math.floor((progress.current / progress.total) * 100) : 0;
  
  let message = `${emoji} ${progress.message}`;
  if (progress.total > 0) {
    message += ` (${percentage}%)`;
  }
  if (progress.estimatedCostUSD !== undefined) {
    message += ` 💰 预估成本: $${progress.estimatedCostUSD.toFixed(2)}`;
  }
  
  console.log(message);
}

function displaySummary(result: any): void {
  console.log('\n' + '='.repeat(60));
  console.log('✅ 审计完成！\n');
  console.log(`📊 发现敏感项: ${result.summary.totalItems} 个`);
  console.log(`   🔴 高风险: ${result.summary.highRisk}`);
  console.log(`   🟡 中风险: ${result.summary.mediumRisk}`);
  console.log(`   🟢 低风险: ${result.summary.lowRisk}`);
  console.log(`\n⏱️  扫描耗时: ${(result.summary.scanTimeMs / 1000).toFixed(1)}s`);
  console.log(`💰 实际成本: $${result.summary.actualCostUSD.toFixed(2)}`);
  console.log(`\n📄 报告已生成: ${result.reportPath}`);
  console.log('\n💡 提示: 在 VS Code 中打开报告文件，点击链接可快速跳转到敏感位置\n');
  console.log('='.repeat(60) + '\n');
}

async function main() {
  try {
    const args = parseArgs(process.argv.slice(2));

    if (args.source.length === 0) {
      console.error('错误: 必须指定至少一个源路径 (--source)');
      console.log('\n用法: npm run audit -- --source <path> [options]');
      console.log('\n选项:');
      console.log('  --source <path>      源文件或目录路径（可多次指定）');
      console.log('  --output <dir>       自定义输出目录（默认: desensitization-report）');
      console.log('  --max-cost <amount>  成本上限（美元）');
      console.log('  --api-key <key>      Claude API Key（或使用环境变量 ANTHROPIC_API_KEY）');
      console.log('  --no-fallback        禁用降级模式（AI 不可用时报错而非使用正则）');
      console.log('  --verbose            显示详细日志');
      console.log('\n示例:');
      console.log('  npm run audit -- --source docs/ --source README.md');
      console.log('  npm run audit -- --source docs/ --max-cost 0.5 --verbose');
      process.exit(1);
    }

    const apiKey = args.apiKey || process.env.ANTHROPIC_API_KEY;
    if (!apiKey && !args.noFallback) {
      console.warn('⚠️  警告: 未配置 ANTHROPIC_API_KEY，将使用降级模式（基于正则判断）\n');
      console.warn('提示: 设置环境变量或使用 --api-key 参数可启用 AI 精确分析\n');
    }

    console.log('🚀 开始审计...\n');
    console.log(`📂 扫描路径: ${args.source.join(', ')}`);
    if (args.output) {
      console.log(`📁 输出目录: ${args.output}`);
    }
    if (args.maxCost) {
      console.log(`💰 成本上限: $${args.maxCost}`);
    }
    console.log('');

    const rules = await loadRules();
    
    const config: AuditConfig = {
      mode: 'audit',
      apiKey: apiKey || undefined,
      maxCost: args.maxCost,
      allowFallback: !args.noFallback,
      verbose: args.verbose,
      outputDir: args.output,
    };

    const orchestrator = new AuditOrchestrator(
      rules,
      config,
      displayProgress
    );

    const result = await orchestrator.audit(args.source);
    
    displaySummary(result);

    const errors = orchestrator.getErrors();
    if (errors.length > 0) {
      console.warn(`\n⚠️  处理过程中遇到 ${errors.length} 个警告:\n`);
      errors.forEach(({ stage, error }) => {
        console.warn(`  [${stage}] ${error.message}`);
      });
    }

  } catch (error) {
    console.error('\n❌ 审计失败:', (error as Error).message);
    if ((error as any).stack && process.argv.includes('--verbose')) {
      console.error('\n堆栈跟踪:');
      console.error((error as Error).stack);
    }
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

export { main };
