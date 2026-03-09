#!/usr/bin/env ts-node

/**
 * 技能文件验证工具
 * 
 * 验证 ai-config/skills/ 和 .cursor/skills/ 下的技能文件：
 * 1. frontmatter 格式和必需字段
 * 2. YAML 语法正确性
 * 3. 技能名称唯一性
 * 4. 文件结构规范
 */

import * as fs from 'fs-extra';
import * as path from 'path';
import * as yaml from 'js-yaml';

const rootDir = path.resolve(__dirname, '..');

// 终端颜色代码
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  gray: '\x1b[90m',
  bold: '\x1b[1m',
};

// 技能 frontmatter 接口
interface SkillFrontmatter {
  name: string;
  description: string;
  license?: string;
  compatibility?: string;
  metadata?: {
    author?: string;
    version?: string;
    generatedBy?: string;
  };
}

// 验证结果接口
interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

// 技能文件信息
interface SkillFile {
  path: string;
  frontmatter: SkillFrontmatter | null;
  content: string;
}

/**
 * 解析 Markdown 文件的 frontmatter
 */
function parseFrontmatter(content: string): { frontmatter: any | null; body: string } {
  const frontmatterRegex = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
  const match = content.match(frontmatterRegex);
  
  if (!match) {
    return { frontmatter: null, body: content };
  }
  
  try {
    const frontmatter = yaml.load(match[1]);
    const body = match[2];
    return { frontmatter, body };
  } catch (error) {
    return { frontmatter: null, body: content };
  }
}

/**
 * 验证单个技能文件
 */
async function validateSkill(skillPath: string, relativePath: string): Promise<ValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // 检查文件是否存在
  if (!await fs.pathExists(skillPath)) {
    errors.push(`文件不存在: ${relativePath}`);
    return { valid: false, errors, warnings };
  }
  
  // 读取文件内容
  let content: string;
  try {
    content = await fs.readFile(skillPath, 'utf8');
  } catch (error) {
    errors.push(`无法读取文件: ${relativePath} - ${error}`);
    return { valid: false, errors, warnings };
  }
  
  // 解析 frontmatter
  const { frontmatter, body } = parseFrontmatter(content);
  
  if (!frontmatter) {
    errors.push(`缺少 frontmatter: ${relativePath}`);
    return { valid: false, errors, warnings };
  }
  
  // 验证必需字段
  if (!frontmatter.name || typeof frontmatter.name !== 'string') {
    errors.push(`缺少或无效的 name 字段: ${relativePath}`);
  }
  
  if (!frontmatter.description || typeof frontmatter.description !== 'string') {
    errors.push(`缺少或无效的 description 字段: ${relativePath}`);
  }
  
  // 验证技能名称格式（kebab-case）
  if (frontmatter.name && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(frontmatter.name)) {
    warnings.push(`技能名称建议使用 kebab-case 格式: ${frontmatter.name}`);
  }
  
  // 验证可选字段格式
  if (frontmatter.metadata) {
    if (frontmatter.metadata.version && typeof frontmatter.metadata.version !== 'string') {
      warnings.push(`metadata.version 应为字符串: ${relativePath}`);
    }
  }
  
  // 验证文件内容不为空
  if (!body.trim()) {
    errors.push(`技能内容为空: ${relativePath}`);
  }
  
  // 检查是否有基本的技能说明结构
  if (!body.includes('##') && !body.includes('**Steps**')) {
    warnings.push(`技能内容可能缺少结构化说明: ${relativePath}`);
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * 扫描目录下的所有技能文件
 */
async function scanSkills(skillsDir: string): Promise<SkillFile[]> {
  const skills: SkillFile[] = [];
  
  if (!await fs.pathExists(skillsDir)) {
    return skills;
  }
  
  const entries = await fs.readdir(skillsDir, { withFileTypes: true });
  
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const skillPath = path.join(skillsDir, entry.name, 'SKILL.md');
      if (await fs.pathExists(skillPath)) {
        const content = await fs.readFile(skillPath, 'utf8');
        const { frontmatter } = parseFrontmatter(content);
        
        skills.push({
          path: skillPath,
          frontmatter: frontmatter as SkillFrontmatter | null,
          content,
        });
      }
    }
  }
  
  return skills;
}

/**
 * 验证技能名称唯一性
 */
function validateUniqueness(skills: SkillFile[]): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const nameMap = new Map<string, string[]>();
  
  for (const skill of skills) {
    if (skill.frontmatter?.name) {
      const name = skill.frontmatter.name;
      if (!nameMap.has(name)) {
        nameMap.set(name, []);
      }
      nameMap.get(name)!.push(skill.path);
    }
  }
  
  // 检查重复
  for (const [name, paths] of nameMap.entries()) {
    if (paths.length > 1) {
      errors.push(`技能名称重复: "${name}" 在以下文件中: ${paths.join(', ')}`);
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * 验证所有技能
 */
async function validateAllSkills(skillsDir: string): Promise<ValidationResult> {
  const allErrors: string[] = [];
  const allWarnings: string[] = [];
  
  console.log(`\n🔍 验证技能目录: ${path.relative(rootDir, skillsDir)}`);
  
  const skills = await scanSkills(skillsDir);
  
  if (skills.length === 0) {
    console.log(`${colors.yellow}  ⚠️  未找到技能文件${colors.reset}`);
    return { valid: true, errors: [], warnings: ['未找到技能文件'] };
  }
  
  console.log(`  找到 ${skills.length} 个技能文件\n`);
  
  // 验证每个技能文件
  for (const skill of skills) {
    const relativePath = path.relative(rootDir, skill.path);
    const result = await validateSkill(skill.path, relativePath);
    
    if (result.valid) {
      console.log(`${colors.green}  ✓ ${relativePath}${colors.reset}`);
      if (skill.frontmatter?.name) {
        console.log(`${colors.gray}    名称: ${skill.frontmatter.name}${colors.reset}`);
      }
    } else {
      console.log(`${colors.red}  ✗ ${relativePath}${colors.reset}`);
    }
    
    result.errors.forEach(error => {
      console.log(`${colors.red}    错误: ${error}${colors.reset}`);
      allErrors.push(error);
    });
    
    result.warnings.forEach(warning => {
      console.log(`${colors.yellow}    警告: ${warning}${colors.reset}`);
      allWarnings.push(warning);
    });
  }
  
  // 验证唯一性
  console.log('\n🔍 验证技能名称唯一性...');
  const uniquenessResult = validateUniqueness(skills);
  
  uniquenessResult.errors.forEach(error => {
    console.log(`${colors.red}  ✗ ${error}${colors.reset}`);
    allErrors.push(error);
  });
  
  if (uniquenessResult.errors.length === 0) {
    console.log(`${colors.green}  ✓ 所有技能名称唯一${colors.reset}`);
  }
  
  return {
    valid: allErrors.length === 0,
    errors: allErrors,
    warnings: allWarnings,
  };
}

/**
 * 主函数
 */
async function main(): Promise<void> {
  console.log(`${colors.bold}\n🚀 技能文件验证工具\n${colors.reset}`);
  
  const args = process.argv.slice(2);
  const targetDir = args[0] || 'ai-config/skills';
  
  const skillsPath = path.resolve(rootDir, targetDir);
  
  if (!await fs.pathExists(skillsPath)) {
    console.error(`${colors.red}❌ 目录不存在: ${targetDir}${colors.reset}`);
    process.exit(1);
  }
  
  const result = await validateAllSkills(skillsPath);
  
  // 输出总结
  console.log('\n' + '═'.repeat(60));
  
  if (result.valid) {
    console.log(`${colors.green}${colors.bold}\n✓ 验证通过！\n${colors.reset}`);
    if (result.warnings.length > 0) {
      console.log(`${colors.yellow}  ${result.warnings.length} 个警告${colors.reset}`);
    }
    process.exit(0);
  } else {
    console.log(`${colors.red}${colors.bold}\n✗ 验证失败\n${colors.reset}`);
    console.log(`${colors.red}  ${result.errors.length} 个错误${colors.reset}`);
    if (result.warnings.length > 0) {
      console.log(`${colors.yellow}  ${result.warnings.length} 个警告${colors.reset}`);
    }
    console.log('\n请修复上述错误后重试。\n');
    process.exit(1);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  main().catch((error) => {
    console.error(`${colors.red}\n❌ 验证失败:${colors.reset}`, error);
    process.exit(1);
  });
}

// 导出函数供其他模块使用
export { validateAllSkills, validateSkill, parseFrontmatter };
