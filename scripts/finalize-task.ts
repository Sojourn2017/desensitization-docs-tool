#!/usr/bin/env ts-node
/**
 * Finalize a desensitization task (copy preview to final output)
 * Usage: ts-node scripts/finalize-task.ts <task_id>
 */

import { DesensitizationTool } from '../src/index';
import * as path from 'path';

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.error('Usage: ts-node scripts/finalize-task.ts <task_id>');
    console.error('Example: ts-node scripts/finalize-task.ts desentask_20260305_160114');
    process.exit(1);
  }

  const taskId = args[0];
  const taskDir = path.join(process.cwd(), 'tasks', taskId);

  console.log(`\n====================================`);
  console.log(`🎯 最终化脱敏任务: ${taskId}`);
  console.log(`====================================\n`);

  const tool = new DesensitizationTool();

  try {
    await tool.finalizeTask(taskDir);
    console.log(`\n✅ 任务已最终化！`);
    console.log(`📁 最终输出已保存\n`);
  } catch (error) {
    console.error(`\n❌ 最终化失败:`, error);
    process.exit(1);
  }
}

main();
