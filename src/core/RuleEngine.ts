import { RulesConfig, MergedRules, PatternRule, KeywordRule, StructureRule } from '../types';

export class RuleEngine {
  private rules: MergedRules;

  constructor(rules: MergedRules) {
    this.rules = rules;
  }

  static merge(...rulesConfigs: (RulesConfig | null | undefined)[]): MergedRules {
    const allConfigs = rulesConfigs.filter((config): config is RulesConfig => config != null);
    
    if (allConfigs.length === 0) {
      return { patterns: [], keywords: [], structures: [] };
    }

    allConfigs.sort((a, b) => b.priority - a.priority);

    const mergedPatterns: PatternRule[] = [];
    const mergedKeywords: KeywordRule[] = [];
    const mergedStructures: StructureRule[] = [];
    const seenPatternNames = new Set<string>();
    const seenKeywordMatches = new Set<string>();

    for (const config of allConfigs) {
      if (config.patterns) {
        for (const pattern of config.patterns) {
          if (!seenPatternNames.has(pattern.name)) {
            if (pattern.enabled !== false) {
              mergedPatterns.push(pattern);
            }
            seenPatternNames.add(pattern.name);
          }
        }
      }

      if (config.keywords) {
        for (const keyword of config.keywords) {
          const key = `${keyword.match.toLowerCase()}:${keyword.case_sensitive || false}`;
          if (!seenKeywordMatches.has(key)) {
            mergedKeywords.push(keyword);
            seenKeywordMatches.add(key);
          }
        }
      }

      if (config.structures) {
        mergedStructures.push(...config.structures);
      }
    }

    return {
      patterns: mergedPatterns,
      keywords: mergedKeywords,
      structures: mergedStructures,
    };
  }

  applyKeywordRules(content: string): { content: string; hits: Record<string, number> } {
    let result = content;
    const hits: Record<string, number> = {};

    for (const rule of this.rules.keywords) {
      const flags = rule.case_sensitive ? 'g' : 'gi';
      const pattern = rule.whole_word 
        ? new RegExp(`\\b${this.escapeRegex(rule.match)}\\b`, flags)
        : new RegExp(this.escapeRegex(rule.match), flags);
      
      const matches = result.match(pattern);
      if (matches) {
        hits[`keyword:${rule.match}`] = matches.length;
        result = result.replace(pattern, rule.replace);
      }
    }

    return { content: result, hits };
  }

  applyPatternRules(content: string): { content: string; hits: Record<string, number> } {
    let result = content;
    const hits: Record<string, number> = {};

    for (const rule of this.rules.patterns) {
      const regex = new RegExp(rule.pattern, 'g');
      const matches = result.match(regex);
      
      if (matches) {
        hits[`pattern:${rule.name}`] = matches.length;
        result = result.replace(regex, rule.replacement);
      }
    }

    return { content: result, hits };
  }

  applyStructureRules(content: string, nodeType?: string): { content: string; hits: Record<string, number> } {
    const hits: Record<string, number> = {};
    
    return { content, hits };
  }

  applyAllRules(content: string): { content: string; totalReplacements: number; ruleHits: Record<string, number> } {
    let result = content;
    const allHits: Record<string, number> = {};

    const keywordResult = this.applyKeywordRules(result);
    result = keywordResult.content;
    Object.assign(allHits, keywordResult.hits);

    const patternResult = this.applyPatternRules(result);
    result = patternResult.content;
    Object.assign(allHits, patternResult.hits);

    const totalReplacements = Object.values(allHits).reduce((sum, count) => sum + count, 0);

    return {
      content: result,
      totalReplacements,
      ruleHits: allHits,
    };
  }

  getRules(): MergedRules {
    return this.rules;
  }

  private escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  static validate(config: RulesConfig): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!config.version) {
      errors.push('Missing required field: version');
    }

    if (config.priority === undefined) {
      errors.push('Missing required field: priority');
    }

    if (config.patterns) {
      for (let i = 0; i < config.patterns.length; i++) {
        const pattern = config.patterns[i];
        if (!pattern.name) {
          errors.push(`Pattern at index ${i} missing name`);
        }
        if (!pattern.pattern) {
          errors.push(`Pattern at index ${i} missing pattern`);
        } else {
          try {
            new RegExp(pattern.pattern);
          } catch (e) {
            errors.push(`Invalid regex in pattern "${pattern.name}": ${e}`);
          }
        }
        if (pattern.replacement === undefined) {
          errors.push(`Pattern "${pattern.name}" missing replacement`);
        }
        
        // 验证可选的 ai_hints 字段（如果存在）
        if ((pattern as any).ai_hints) {
          const hints = (pattern as any).ai_hints;
          if (hints.context_keywords && !Array.isArray(hints.context_keywords)) {
            errors.push(`Pattern "${pattern.name}": ai_hints.context_keywords must be an array`);
          }
          if (hints.false_positive_indicators && !Array.isArray(hints.false_positive_indicators)) {
            errors.push(`Pattern "${pattern.name}": ai_hints.false_positive_indicators must be an array`);
          }
        }
        
        // 验证可选的 examples 字段（如果存在）
        if ((pattern as any).examples) {
          const examples = (pattern as any).examples;
          if (examples.positive && !Array.isArray(examples.positive)) {
            errors.push(`Pattern "${pattern.name}": examples.positive must be an array`);
          }
          if (examples.negative && !Array.isArray(examples.negative)) {
            errors.push(`Pattern "${pattern.name}": examples.negative must be an array`);
          }
        }
      }
    }

    if (config.keywords) {
      for (let i = 0; i < config.keywords.length; i++) {
        const keyword = config.keywords[i];
        if (!keyword.match) {
          errors.push(`Keyword at index ${i} missing match field`);
        }
        if (keyword.replace === undefined) {
          errors.push(`Keyword at index ${i} missing replace field`);
        }
        
        // 验证可选的 ai_hints 字段（如果存在）
        if ((keyword as any).ai_hints) {
          const hints = (keyword as any).ai_hints;
          if (hints.context_keywords && !Array.isArray(hints.context_keywords)) {
            errors.push(`Keyword at index ${i}: ai_hints.context_keywords must be an array`);
          }
          if (hints.false_positive_indicators && !Array.isArray(hints.false_positive_indicators)) {
            errors.push(`Keyword at index ${i}: ai_hints.false_positive_indicators must be an array`);
          }
        }
        
        // 验证可选的 examples 字段（如果存在）
        if ((keyword as any).examples) {
          const examples = (keyword as any).examples;
          if (examples.positive && !Array.isArray(examples.positive)) {
            errors.push(`Keyword at index ${i}: examples.positive must be an array`);
          }
          if (examples.negative && !Array.isArray(examples.negative)) {
            errors.push(`Keyword at index ${i}: examples.negative must be an array`);
          }
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
