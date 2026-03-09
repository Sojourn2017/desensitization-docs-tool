export interface PatternRule {
  name: string;
  pattern: string;
  replacement: string;
  enabled?: boolean;
}

export interface KeywordRule {
  match: string;
  replace: string;
  case_sensitive?: boolean;
  whole_word?: boolean;
}

export interface StructureRule {
  type: string;
  action: 'mask' | 'remove' | 'keep' | 'replace';
  languages?: string[];
  pattern?: string;
  replacement?: string;
  mask_text?: string;
  match_content?: string;
}

export interface RulesConfig {
  version: string;
  priority: number;
  patterns?: PatternRule[];
  keywords?: KeywordRule[];
  structures?: StructureRule[];
  metadata?: {
    description?: string;
    last_updated?: string;
    maintainer?: string;
    notes?: string;
  };
}

export interface MergedRules {
  patterns: PatternRule[];
  keywords: KeywordRule[];
  structures: StructureRule[];
}

export enum ChangeStatus {
  Pending = 'pending',
  Accepted = 'accepted',
  Rejected = 'rejected',
  Unknown = 'unknown',
}

export interface DesensitizationChange {
  id: string;
  fileRelativePath: string;
  lineNumber: number;
  endLineNumber?: number;
  columnNumber?: number;
  ruleName: string;
  ruleType: 'pattern' | 'keyword' | 'structure';
  originalText: string;
  desensitizedText: string;
  contextBefore: string;
  contextAfter: string;
  confidence: number;
  timestamp: string;
  status?: ChangeStatus;
}

export interface ReviewFeedback {
  changeIds: string[];
  action: 'accept' | 'reject' | 'modify';
  reason: string;
  timestamp: string;
  appliedRuleAdjustments?: string[];
}

export interface ChangesData {
  taskId: string;
  timestamp: string;
  totalChanges: number;
  changes: DesensitizationChange[];
  summary: {
    byFile: Record<string, number>;
    byRule: Record<string, number>;
  };
}

export interface ReviewConfig {
  enable_report: boolean;
  report_mode?: 'directory' | 'single-file';
  diff_context_chars: number;
  context_lines?: number;
  group_by: Array<'file' | 'rule_type'>;
}

export interface FileReportData {
  filePath: string;
  changes: DesensitizationChange[];
  stats: {
    totalChanges: number;
    byRuleType: Record<string, number>;
  };
}

export interface ProcessResult {
  content: string;
  stats: {
    totalReplacements: number;
    ruleHits: Record<string, number>;
  };
  warnings: string[];
  changes?: DesensitizationChange[];
}

export interface SourceConfig {
  type: 'directory' | 'file';
  path: string;
  recursive?: boolean;
  include_patterns?: string[];
  exclude_patterns?: string[];
}

export interface OutputConfig {
  preview_dir: string;
  final_dir: string;
  preserve_structure: boolean;
  add_watermark?: boolean;
}

export interface TaskRequirement {
  task_info: {
    id: string;
    description: string;
    created_at?: string;
  };
  input: {
    sources: SourceConfig[];
  };
  rules: {
    use_default: boolean;
    custom_rules_file?: string;
    additional_keywords?: KeywordRule[];
  };
  output: OutputConfig;
  logs: {
    log_file: string;
    include_statistics: boolean;
  };
  review?: ReviewConfig;
  feedback?: ReviewFeedback[];
  history?: {
    iterations: Array<{
      timestamp: string;
      changes: string;
      feedback: string;
    }>;
  };
}

export type RiskLevel = 'high' | 'medium' | 'low';

export interface AISensitivityAnalysis {
  is_sensitive: boolean;
  confidence: number;
  category: string;
  sub_category: string;
  risk_level: RiskLevel;
  reason: string;
  evidence: string[];
  suggested_action: string;
}

export interface AuditCandidate {
  id: string;
  content: string;
  fileAbsolutePath: string;
  fileRelativePath: string;
  lineNumber: number;
  lineEnd?: number;
  columnStart?: number;
  columnEnd?: number;
  contextBefore: string;
  contextAfter: string;
  rule: {
    name: string;
    type: 'pattern' | 'keyword' | 'structure';
    description?: string;
    category?: string;
  };
  timestamp: string;
}

export interface SensitiveItem {
  id: string;
  candidate: AuditCandidate;
  analysis: AISensitivityAnalysis;
  links: {
    vscode: string;
    file: string;
    relative: string;
  };
}

export interface AuditReportStats {
  totalItems: number;
  byRiskLevel: Record<RiskLevel, number>;
  byCategory: Record<string, number>;
  byFile: Record<string, number>;
  scanTimeMs: number;
  estimatedCost: number;
}

export interface AuditReport {
  reportId: string;
  timestamp: string;
  scanPaths: string[];
  toolVersion: string;
  aiModel: string;
  stats: AuditReportStats;
  items: SensitiveItem[];
}

export interface AuditConfig {
  mode: 'audit' | 'desensitize';
  apiKey?: string;
  apiEndpoint?: string;
  maxCost?: number;
  allowFallback?: boolean;
  verbose?: boolean;
  outputDir?: string;
  contextLines?: number;
  batchSize?: number;
}
