import { AuditOrchestrator } from '../src/audit/AuditOrchestrator';
import { RuleEngine } from '../src/core/RuleEngine';
import { AuditConfig } from '../src/types';
import * as fs from 'fs-extra';
import * as path from 'path';
import * as yaml from 'js-yaml';

async function testAudit() {
  console.log('🧪 测试 AI 审计功能...\n');

  const defaultRulesPath = path.join(process.cwd(), 'rules', 'default-rules.yaml');
  const defaultRulesContent = await fs.readFile(defaultRulesPath, 'utf8');
  const defaultRules = yaml.load(defaultRulesContent) as any;
  
  const rules = RuleEngine.merge(defaultRules);

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.log('⚠️  未配置 ANTHROPIC_API_KEY，将使用降级模式\n');
  }

  const config: AuditConfig = {
    mode: 'audit',
    apiKey,
    allowFallback: true,
    verbose: true,
    outputDir: 'examples/test-audit-output',
  };

  const orchestrator = new AuditOrchestrator(
    rules,
    config,
    (progress) => {
      console.log(`[${progress.stage}] ${progress.message}`);
      if (progress.estimatedCostUSD !== undefined) {
        console.log(`   💰 预估成本: $${progress.estimatedCostUSD.toFixed(3)}`);
      }
    }
  );

  try {
    const testFile = path.join(process.cwd(), 'examples', 'test-audit-sample.md');
    const result = await orchestrator.audit([testFile]);

    console.log('\n✅ 测试完成！\n');
    console.log('📊 结果摘要:');
    console.log(`   总敏感项: ${result.summary.totalItems}`);
    console.log(`   🔴 高风险: ${result.summary.highRisk}`);
    console.log(`   🟡 中风险: ${result.summary.mediumRisk}`);
    console.log(`   🟢 低风险: ${result.summary.lowRisk}`);
    console.log(`\n📄 报告路径: ${result.reportPath}`);
    console.log(`💰 实际成本: $${result.summary.actualCostUSD.toFixed(3)}\n`);

    const errors = orchestrator.getErrors();
    if (errors.length > 0) {
      console.log(`⚠️  警告: ${errors.length} 个非致命错误`);
      errors.forEach(({ stage, error }) => {
        console.log(`   [${stage}] ${error.message}`);
      });
    }

  } catch (error) {
    console.error('\n❌ 测试失败:', (error as Error).message);
    if ((error as Error).stack) {
      console.error((error as Error).stack);
    }
    process.exit(1);
  }
}

testAudit();
