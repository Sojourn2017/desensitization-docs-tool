#!/usr/bin/env ts-node

/**
 * AI 工具配置初始化脚本
 * 
 * 本脚本将 ai-config/ 下的配置文件和技能复制到对应 AI 工具的预期位置：
 * - Cursor: 复制到 .cursor/ 和 .cursor/skills/
 * - Claude Code: 复制到 .claude/skills/
 * 
 * 注意：生成的 .cursor/、.claude/ 等目录被 .gitignore 忽略，
 * 团队成员克隆项目后需要运行 npm run init 来生成这些配置。
 */

import inquirer from 'inquirer';
import * as fs from 'fs-extra';
import * as path from 'path';
import { execSync } from 'child_process';
import { validateAllSkills } from './validate-skills';

const rootDir = path.resolve(__dirname, '..');

/**
 * 同步文件（从源复制到目标，覆盖目标）
 * @param source 源路径（相对于项目根目录）
 * @param target 目标路径（相对于项目根目录）
 */
async function syncFile(source: string, target: string): Promise<void> {
  const sourcePath = path.resolve(rootDir, source);
  const targetPath = path.resolve(rootDir, target);

  // 检查源是否存在
  if (!await fs.pathExists(sourcePath)) {
    console.error(`❌ 源路径不存在: ${source}`);
    return;
  }

  // 确保目标目录的父目录存在
  const targetDir = path.dirname(targetPath);
  await fs.ensureDir(targetDir);

  // 复制文件
  await fs.copy(sourcePath, targetPath, { overwrite: true });
  console.log(`✅ 已同步: ${source} -> ${target}`);
}

/**
 * 为 Cursor 复制配置文件
 */
async function setupCursor(): Promise<void> {
  console.log('\n📦 配置 Cursor...');
  
  // 1. 验证源技能文件
  console.log('\n🔍 验证源技能文件...');
  const sourceValidation = await validateAllSkills(path.resolve(rootDir, 'ai-config/skills'));
  
  if (!sourceValidation.valid) {
    console.error('\n❌ 源技能文件验证失败，请先修复错误后再运行初始化。');
    console.error('运行 npm run validate:skills 查看详细信息。\n');
    throw new Error('源技能文件验证失败');
  }
  
  // 2. 复制 AI 配置文件到 .cursor/
  await fs.copy('ai-config/adapters/cursor/AGENTS.md', '.cursor/AGENTS.md');
  await fs.copy('ai-config/adapters/cursor/AI_README.md', '.cursor/AI_README.md');
  console.log('✅ 已复制 Cursor 配置文件');
  
  // 3. 复制技能到 .cursor/skills/
  await fs.ensureDir('.cursor/skills');
  await fs.copy('ai-config/skills/desensitization-docs-tool-desensitize', '.cursor/skills/desensitization-docs-tool-desensitize');
  await fs.copy('ai-config/skills/desensitization-docs-tool-review', '.cursor/skills/desensitization-docs-tool-review');
  await fs.copy('ai-config/skills/desensitization-docs-tool-ai-assisted', '.cursor/skills/desensitization-docs-tool-ai-assisted');
  await fs.copy('ai-config/skills/desensitization-docs-tool-comparison', '.cursor/skills/desensitization-docs-tool-comparison');
  await fs.copy('ai-config/skills/desensitization-docs-tool-rule-optimization', '.cursor/skills/desensitization-docs-tool-rule-optimization');
  console.log('✅ 已复制技能文件到 .cursor/skills/');
  
  // 4. 验证生成的技能文件
  console.log('\n🔍 验证生成的技能文件...');
  const targetValidation = await validateAllSkills(path.resolve(rootDir, '.cursor/skills'));
  
  if (!targetValidation.valid) {
    console.error('\n❌ 生成的技能文件验证失败');
    throw new Error('技能文件生成后验证失败');
  }
  
  console.log('✅ 技能验证通过');
  console.log('✅ Cursor 配置完成');
}

/**
 * 为 Claude Code 复制配置文件
 */
async function setupClaude(): Promise<void> {
  console.log('\n📦 配置 Claude Code...');
  
  // 确保 .claude 目录存在
  await fs.ensureDir(path.resolve(rootDir, '.claude'));
  
  // 复制技能到 .claude/skills/
  await fs.copy('ai-config/skills/desensitization-docs-tool-desensitize', '.claude/skills/desensitization-docs-tool-desensitize');
  await fs.copy('ai-config/skills/desensitization-docs-tool-review', '.claude/skills/desensitization-docs-tool-review');
  await fs.copy('ai-config/skills/desensitization-docs-tool-ai-assisted', '.claude/skills/desensitization-docs-tool-ai-assisted');
  await fs.copy('ai-config/skills/desensitization-docs-tool-comparison', '.claude/skills/desensitization-docs-tool-comparison');
  await fs.copy('ai-config/skills/desensitization-docs-tool-rule-optimization', '.claude/skills/desensitization-docs-tool-rule-optimization');
  console.log('✅ 已复制技能文件到 .claude/skills/');
  
  // 验证生成的技能文件
  console.log('\n🔍 验证生成的技能文件...');
  const targetValidation = await validateAllSkills(path.resolve(rootDir, '.claude/skills'));
  
  if (!targetValidation.valid) {
    console.error('\n❌ 生成的技能文件验证失败');
    throw new Error('技能文件生成后验证失败');
  }
  
  console.log('✅ 技能验证通过');
  console.log('✅ Claude Code 配置完成');
}

/**
 * 清理旧配置
 */
async function cleanupOldConfig(): Promise<void> {
  console.log('\n🧹 清理旧配置...');
  
  // 清理旧的 .skills/ 目录（如果存在）
  const oldSkillsPath = path.resolve(rootDir, '.skills');
  if (await fs.pathExists(oldSkillsPath)) {
    const stat = await fs.lstat(oldSkillsPath);
    if (stat.isSymbolicLink()) {
      await fs.remove(oldSkillsPath);
      console.log(`🗑️  已删除旧软链接: .skills`);
    } else if (stat.isDirectory()) {
      console.log(`⚠️  发现旧的 .skills/ 目录，请手动检查并删除`);
    }
  }
  
  // 清理可能的软链接
  const possibleSymlinks = ['.cursor', '.cursorrules', '.claude/skills'];
  for (const link of possibleSymlinks) {
    const linkPath = path.resolve(rootDir, link);
    if (await fs.pathExists(linkPath)) {
      const stat = await fs.lstat(linkPath);
      if (stat.isSymbolicLink()) {
        await fs.remove(linkPath);
        console.log(`🗑️  已删除软链接: ${link}`);
      }
    }
  }
}

/**
 * 检查 OpenSpec 是否全局安装
 * 注意: 不能直接用 which/where,因为在 npm run 环境中 node_modules/.bin/ 会被添加到 PATH
 */
function isOpenSpecGloballyInstalled(): boolean {
  try {
    // 获取 npm 全局安装路径
    const npmGlobalPrefix = execSync('npm config get prefix', { 
      encoding: 'utf-8',
      stdio: 'pipe' 
    }).trim();
    
    // 检查全局安装路径下是否存在 openspec
    const globalBinPath = process.platform === 'win32' 
      ? path.join(npmGlobalPrefix, 'openspec.cmd')  // Windows
      : path.join(npmGlobalPrefix, 'bin', 'openspec'); // macOS/Linux
    
    return fs.existsSync(globalBinPath);
  } catch {
    return false;
  }
}

/**
 * 获取本地安装的 OpenSpec 版本
 */
function getLocalOpenSpecVersion(): string | null {
  try {
    const packageJsonPath = path.resolve(rootDir, 'node_modules/@fission-ai/openspec/package.json');
    if (fs.existsSync(packageJsonPath)) {
      const packageJson = fs.readJSONSync(packageJsonPath);
      return packageJson.version;
    }
  } catch {
    // 忽略错误
  }
  return null;
}

/**
 * 安装 OpenSpec 到全局
 */
async function installOpenSpecGlobally(version?: string): Promise<boolean> {
  try {
    console.log('\n📦 正在全局安装 @fission-ai/openspec...');
    
    const packageName = version ? `@fission-ai/openspec@${version}` : '@fission-ai/openspec@latest';
    execSync(`npm install -g ${packageName}`, { stdio: 'inherit' });
    
    console.log('✅ OpenSpec 全局安装成功！');
    return true;
  } catch (error) {
    console.error('❌ OpenSpec 全局安装失败:', error instanceof Error ? error.message : error);
    return false;
  }
}

/**
 * 检查并处理 OpenSpec 安装
 */
async function checkAndSetupOpenSpec(): Promise<void> {
  console.log('\n🔍 检查 OpenSpec CLI...');
  
  const isGlobalInstalled = isOpenSpecGloballyInstalled();
  
  if (isGlobalInstalled) {
    console.log('✅ OpenSpec 已全局安装');
    return;
  }
  
  console.log('⚠️  OpenSpec 未全局安装');
  console.log('\n说明:');
  console.log('  • OpenSpec 的 /opsx:* 命令需要全局安装才能在 AI 工具中正常使用');
  console.log('  • 虽然本地已安装在 devDependencies,但 AI 执行 Shell 命令时无法直接访问');
  console.log('  • 全局安装后,命令如 openspec list、openspec status 等可以在任何位置执行\n');
  
  const localVersion = getLocalOpenSpecVersion();
  const versionNote = localVersion ? ` (当前项目使用版本: ${localVersion})` : '';
  
  const answers = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'installGlobally',
      message: `是否现在全局安装 @fission-ai/openspec${versionNote}?`,
      default: true,
    },
  ]);
  
  if (answers.installGlobally) {
    const success = await installOpenSpecGlobally(localVersion || undefined);
    if (!success) {
      console.log('\n💡 提示: 您可以稍后手动安装:');
      console.log(`   npm install -g @fission-ai/openspec${localVersion ? `@${localVersion}` : '@latest'}`);
    }
  } else {
    console.log('\n⏭️  跳过全局安装');
    console.log('💡 注意: 某些 OpenSpec 命令可能无法在 AI 工具中正常使用');
    console.log('   如需安装,请运行:');
    console.log(`   npm install -g @fission-ai/openspec${localVersion ? `@${localVersion}` : '@latest'}`);
  }
}

/**
 * 主函数
 */
async function main(): Promise<void> {
  console.log('🚀 脱敏文档工具 - AI 工具配置初始化\n');
  
  // 第一步: 检查并设置 OpenSpec
  await checkAndSetupOpenSpec();
  
  console.log('\n本工具支持多种 AI 代码助手。请选择您使用的工具：\n');

  const answers = await inquirer.prompt([
    {
      type: 'list',
      name: 'aiTool',
      message: '请选择您使用的 AI 工具：',
      choices: [
        { name: 'Cursor (VS Code fork)', value: 'cursor' },
        { name: 'Claude Code (Terminal-based)', value: 'claude' },
        { name: '两者都用', value: 'both' },
      ],
    },
  ]);

  // 先清理旧配置
  await cleanupOldConfig();

  // 根据选择复制配置文件
  switch (answers.aiTool) {
    case 'cursor':
      await setupCursor();
      break;
    case 'claude':
      await setupClaude();
      break;
    case 'both':
      await setupCursor();
      await setupClaude();
      break;
  }

  console.log('\n🎉 配置完成！');
  console.log('\n下一步：');
  console.log('  1. 运行 npm run build 构建项目');
  console.log('  2. 查看 README.md 了解使用方法');
  console.log('  3. 运行 npm run example 测试示例\n');
}

// 执行主函数
main().catch((error) => {
  console.error('❌ 初始化失败:', error);
  process.exit(1);
});
