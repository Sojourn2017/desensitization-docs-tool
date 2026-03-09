import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkStringify from 'remark-stringify';
import { visit } from 'unist-util-visit';
import { DocumentProcessor } from '../core/Processor';
import { ProcessResult, MergedRules, StructureRule } from '../types';
import { RuleEngine } from '../core/RuleEngine';

export class MarkdownProcessor extends DocumentProcessor {
  readonly supportedExtensions = ['.md', '.markdown'];
  readonly name = 'MarkdownProcessor';

  validate(content: string): boolean {
    if (!content || typeof content !== 'string') {
      return false;
    }
    return true;
  }

  process(content: string, rules: MergedRules): ProcessResult {
    if (!this.validate(content)) {
      return {
        ...this.createEmptyResult(),
        warnings: ['Invalid markdown content'],
      };
    }

    const ruleEngine = new RuleEngine(rules);
    let totalReplacements = 0;
    const allRuleHits: Record<string, number> = {};
    const warnings: string[] = [];

    try {
      const processor = unified()
        .use(remarkParse)
        .use(() => (tree: any) => {
          visit(tree, (node: any) => {
            if (node.type === 'text' && node.value) {
              const result = ruleEngine.applyAllRules(node.value);
              node.value = result.content;
              totalReplacements += result.totalReplacements;
              
              for (const [key, value] of Object.entries(result.ruleHits)) {
                allRuleHits[key] = (allRuleHits[key] || 0) + value;
              }
            }

            if (node.type === 'code' && node.value) {
              const codeResult = this.processCodeBlock(node, rules);
              if (codeResult.modified) {
                node.value = codeResult.content;
                totalReplacements += codeResult.replacements;
                for (const [key, value] of Object.entries(codeResult.hits)) {
                  allRuleHits[key] = (allRuleHits[key] || 0) + value;
                }
              }
            }

            if (node.type === 'inlineCode' && node.value) {
              const result = ruleEngine.applyAllRules(node.value);
              node.value = result.content;
              totalReplacements += result.totalReplacements;
              
              for (const [key, value] of Object.entries(result.ruleHits)) {
                allRuleHits[key] = (allRuleHits[key] || 0) + value;
              }
            }

            if (node.type === 'link' && node.url) {
              const urlResult = this.processLink(node.url, rules);
              if (urlResult.modified) {
                node.url = urlResult.content;
                totalReplacements += urlResult.replacements;
                allRuleHits['structure:link'] = (allRuleHits['structure:link'] || 0) + 1;
              }
            }

            if (node.type === 'image' && node.url) {
              const imgResult = this.processImagePath(node.url, rules);
              if (imgResult.modified) {
                node.url = imgResult.content;
                totalReplacements += imgResult.replacements;
                allRuleHits['structure:image_path'] = (allRuleHits['structure:image_path'] || 0) + 1;
              }
            }

            if (node.type === 'heading' && node.children) {
              for (const child of node.children) {
                if (child.type === 'text' && child.value) {
                  const result = ruleEngine.applyAllRules(child.value);
                  child.value = result.content;
                  totalReplacements += result.totalReplacements;
                  
                  for (const [key, value] of Object.entries(result.ruleHits)) {
                    allRuleHits[key] = (allRuleHits[key] || 0) + value;
                  }
                }
              }
            }
          });
        })
        .use(remarkStringify, {
          bullet: '-',
          fence: '`',
          fences: true,
          incrementListMarker: true,
        });

      const result = processor.processSync(content);
      let desensitizedContent = String(result);

      // Fix: Restore escaped markdown checkboxes
      // Remark-stringify escapes square brackets to avoid conflicts with links
      // but this breaks task list syntax: - [x] and - [ ]
      desensitizedContent = desensitizedContent.replace(/- \\([[\]])/g, '- $1');
      desensitizedContent = desensitizedContent.replace(/\n([*+-]) \\([[\]])/g, '\n$1 $2');

      return {
        content: desensitizedContent,
        stats: {
          totalReplacements,
          ruleHits: allRuleHits,
        },
        warnings,
      };
    } catch (error) {
      return {
        content,
        stats: {
          totalReplacements: 0,
          ruleHits: {},
        },
        warnings: [`Failed to process markdown: ${error instanceof Error ? error.message : String(error)}`],
      };
    }
  }

  private processCodeBlock(
    node: any,
    rules: MergedRules
  ): { content: string; modified: boolean; replacements: number; hits: Record<string, number> } {
    const language = node.lang || '';
    const codeContent = node.value;
    
    const matchingRules = rules.structures?.filter(
      rule => rule.type === 'code_block' && 
              (!rule.languages || rule.languages.includes(language))
    ) || [];

    for (const rule of matchingRules) {
      if (rule.action === 'mask') {
        const maskText = rule.mask_text || '[CODE_BLOCK_MASKED]';
        return {
          content: maskText,
          modified: true,
          replacements: 1,
          hits: { 'structure:code_block_mask': 1 },
        };
      }
      
      if (rule.action === 'remove') {
        return {
          content: '',
          modified: true,
          replacements: 1,
          hits: { 'structure:code_block_remove': 1 },
        };
      }
      
      if (rule.action === 'keep') {
        if (rule.match_content && codeContent.includes(rule.match_content)) {
          return {
            content: codeContent,
            modified: false,
            replacements: 0,
            hits: {},
          };
        }
      }
      
      if (rule.action === 'replace' && rule.pattern) {
        const regex = new RegExp(rule.pattern, 'gm');
        const modified = regex.test(codeContent);
        if (modified) {
          const newContent = codeContent.replace(regex, rule.replacement || '');
          const matches = codeContent.match(regex);
          return {
            content: newContent,
            modified: true,
            replacements: matches ? matches.length : 0,
            hits: { 'structure:code_block_replace': matches ? matches.length : 0 },
          };
        }
      }
    }

    const ruleEngine = new RuleEngine(rules);
    const result = ruleEngine.applyAllRules(codeContent);
    
    return {
      content: result.content,
      modified: result.totalReplacements > 0,
      replacements: result.totalReplacements,
      hits: result.ruleHits,
    };
  }

  private processLink(
    url: string,
    rules: MergedRules
  ): { content: string; modified: boolean; replacements: number } {
    const linkRules = rules.structures?.filter(rule => rule.type === 'link') || [];
    
    let result = url;
    let modified = false;
    let replacements = 0;

    for (const rule of linkRules) {
      if (rule.action === 'replace' && rule.pattern) {
        const regex = new RegExp(rule.pattern, 'g');
        if (regex.test(result)) {
          result = result.replace(regex, rule.replacement || '');
          modified = true;
          replacements++;
        }
      }
    }

    if (!modified) {
      const ruleEngine = new RuleEngine(rules);
      const ruleResult = ruleEngine.applyAllRules(result);
      result = ruleResult.content;
      modified = ruleResult.totalReplacements > 0;
      replacements = ruleResult.totalReplacements;
    }

    return { content: result, modified, replacements };
  }

  private processImagePath(
    url: string,
    rules: MergedRules
  ): { content: string; modified: boolean; replacements: number } {
    const imageRules = rules.structures?.filter(rule => rule.type === 'image_path') || [];
    
    let result = url;
    let modified = false;
    let replacements = 0;

    for (const rule of imageRules) {
      if (rule.action === 'replace' && rule.pattern) {
        const regex = new RegExp(rule.pattern, 'g');
        if (regex.test(result)) {
          result = result.replace(regex, rule.replacement || '');
          modified = true;
          replacements++;
        }
      }
    }

    if (!modified) {
      const ruleEngine = new RuleEngine(rules);
      const ruleResult = ruleEngine.applyAllRules(result);
      result = ruleResult.content;
      modified = ruleResult.totalReplacements > 0;
      replacements = ruleResult.totalReplacements;
    }

    return { content: result, modified, replacements };
  }
}
