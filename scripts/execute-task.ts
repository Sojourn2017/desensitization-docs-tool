#!/usr/bin/env ts-node
/**
 * Execute a desensitization task
 * Usage: ts-node scripts/execute-task.ts <task_id>
 */

import { DesensitizationTool } from '../src/index';
import * as path from 'path';

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.error('Usage: ts-node scripts/execute-task.ts <task_id>');
    console.error('Example: ts-node scripts/execute-task.ts desentask_20260305_160114');
    process.exit(1);
  }

  const taskId = args[0];
  const taskDir = path.join(process.cwd(), 'tasks', taskId);

  console.log(`\n====================================`);
  console.log(`📋 执行脱敏任务: ${taskId}`);
  console.log(`====================================\n`);

  const tool = new DesensitizationTool();

  try {
    await tool.executeTask(taskDir);
    console.log(`\n✅ 任务执行完成！`);
    console.log(`📁 预览目录: ${taskDir}/preview`);
    console.log(`📄 执行日志: ${taskDir}/execution.log`);
    console.log(`\n请审阅预览结果，确认无误后可运行最终化命令。\n`);
  } catch (error) {
    console.error(`\n❌ 任务执行失败:`, error);
    process.exit(1);
  }
}

main();
