import * as fs from 'fs-extra';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { RulesConfig, TaskRequirement, SourceConfig } from '../types';

export async function loadRulesFromFile(filePath: string): Promise<RulesConfig | null> {
  try {
    if (!await fs.pathExists(filePath)) {
      return null;
    }
    
    const content = await fs.readFile(filePath, 'utf8');
    const rules = yaml.load(content) as RulesConfig;
    return rules;
  } catch (error) {
    console.error(`Failed to load rules from ${filePath}:`, error);
    return null;
  }
}

export async function loadTaskRequirement(taskDir: string): Promise<TaskRequirement | null> {
  try {
    const requirementPath = path.join(taskDir, 'requirement.yaml');
    
    if (!await fs.pathExists(requirementPath)) {
      return null;
    }
    
    const content = await fs.readFile(requirementPath, 'utf8');
    const requirement = yaml.load(content) as TaskRequirement;
    return requirement;
  } catch (error) {
    console.error(`Failed to load task requirement from ${taskDir}:`, error);
    return null;
  }
}

export async function saveTaskRequirement(taskDir: string, requirement: TaskRequirement): Promise<void> {
  const requirementPath = path.join(taskDir, 'requirement.yaml');
  const content = yaml.dump(requirement, {
    indent: 2,
    lineWidth: 100,
    noRefs: true,
  });
  await fs.writeFile(requirementPath, content, 'utf8');
}

export async function collectFiles(source: SourceConfig, basePath: string = ''): Promise<string[]> {
  const files: string[] = [];
  const sourcePath = path.isAbsolute(source.path) ? source.path : path.join(basePath, source.path);

  if (source.type === 'file') {
    if (await fs.pathExists(sourcePath)) {
      files.push(sourcePath);
    }
    return files;
  }

  if (source.type === 'directory') {
    const recursive = source.recursive !== false;
    await collectFilesFromDirectory(
      sourcePath,
      files,
      recursive,
      source.include_patterns || [],
      source.exclude_patterns || []
    );
  }

  return files;
}

async function collectFilesFromDirectory(
  dir: string,
  files: string[],
  recursive: boolean,
  includePatterns: string[],
  excludePatterns: string[]
): Promise<void> {
  if (!await fs.pathExists(dir)) {
    return;
  }

  const entries = await fs.readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (shouldExclude(fullPath, entry.name, excludePatterns)) {
      continue;
    }

    if (entry.isDirectory()) {
      if (recursive) {
        await collectFilesFromDirectory(fullPath, files, recursive, includePatterns, excludePatterns);
      }
    } else if (entry.isFile()) {
      if (includePatterns.length === 0 || matchesAnyPattern(entry.name, includePatterns)) {
        files.push(fullPath);
      }
    }
  }
}

function shouldExclude(fullPath: string, fileName: string, patterns: string[]): boolean {
  if (patterns.length === 0) {
    return false;
  }

  for (const pattern of patterns) {
    if (matchesPattern(fullPath, pattern) || matchesPattern(fileName, pattern)) {
      return true;
    }
  }

  return false;
}

function matchesAnyPattern(fileName: string, patterns: string[]): boolean {
  return patterns.some(pattern => matchesPattern(fileName, pattern));
}

function matchesPattern(str: string, pattern: string): boolean {
  const regexPattern = pattern
    .replace(/\./g, '\\.')
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.');
  
  const regex = new RegExp(`^${regexPattern}$`);
  return regex.test(str) || str.includes(pattern.replace(/\*/g, ''));
}

export function buildOutputPath(
  inputPath: string,
  outputDir: string,
  preserveStructure: boolean,
  baseInputDir?: string
): string {
  if (!preserveStructure) {
    return path.join(outputDir, path.basename(inputPath));
  }

  if (baseInputDir) {
    const relativePath = path.relative(baseInputDir, inputPath);
    return path.join(outputDir, relativePath);
  }

  return path.join(outputDir, path.basename(inputPath));
}

export function desensitizePath(filePath: string): string {
  let result = filePath;
  
  result = result.replace(/\/Users\/[^\/]+\//g, '/Users/[USER]/');
  result = result.replace(/\/home\/[^\/]+\//g, '/home/[USER]/');
  result = result.replace(/C:\\Users\\[^\\]+\\/g, 'C:\\Users\\[USER]\\');
  
  const parts = result.split(/[\/\\]/);
  if (parts.length > 6) {
    const start = parts.slice(0, 3).join('/');
    const end = parts.slice(-2).join('/');
    result = `${start}/[...REDACTED...]/${end}`;
  }

  return result;
}

export function generateTaskId(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  
  return `desentask_${year}${month}${day}_${hours}${minutes}${seconds}`;
}

export function getCurrentTimestamp(): string {
  return new Date().toISOString();
}

export function flattenPath(filePath: string): string {
  return filePath.replace(/\//g, '-').replace(/\\/g, '-');
}

export function detectFileNameConflicts(paths: string[]): Map<string, string[]> {
  const flattenedPaths = new Map<string, string[]>();
  
  for (const p of paths) {
    const flattened = flattenPath(p);
    if (!flattenedPaths.has(flattened)) {
      flattenedPaths.set(flattened, []);
    }
    flattenedPaths.get(flattened)!.push(p);
  }
  
  const conflicts = new Map<string, string[]>();
  for (const [flattened, originals] of flattenedPaths.entries()) {
    if (originals.length > 1) {
      conflicts.set(flattened, originals);
    }
  }
  
  return conflicts;
}

export function resolveFileNameConflicts(conflicts: Map<string, string[]>): Map<string, string> {
  const resolved = new Map<string, string>();
  
  for (const [flattenedBase, originals] of conflicts.entries()) {
    originals.forEach((original, index) => {
      const ext = path.extname(flattenedBase);
      const base = flattenedBase.slice(0, flattenedBase.length - ext.length);
      const resolvedName = `${base}-${index + 1}${ext}`;
      resolved.set(original, resolvedName);
    });
  }
  
  return resolved;
}
