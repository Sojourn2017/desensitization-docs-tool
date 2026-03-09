import { ProcessResult, MergedRules } from '../types';

export abstract class DocumentProcessor {
  abstract readonly supportedExtensions: string[];
  abstract readonly name: string;

  abstract validate(content: string): boolean;
  
  abstract process(content: string, rules: MergedRules): ProcessResult;

  supportsFile(filePath: string): boolean {
    const ext = this.getExtension(filePath);
    return this.supportedExtensions.includes(ext);
  }

  protected getExtension(filePath: string): string {
    const match = filePath.match(/\.([^.]+)$/);
    return match ? `.${match[1].toLowerCase()}` : '';
  }

  protected createEmptyResult(): ProcessResult {
    return {
      content: '',
      stats: {
        totalReplacements: 0,
        ruleHits: {},
      },
      warnings: [],
    };
  }

  protected mergeResults(result1: ProcessResult, result2: ProcessResult): ProcessResult {
    const mergedHits = { ...result1.stats.ruleHits };
    
    for (const [key, value] of Object.entries(result2.stats.ruleHits)) {
      mergedHits[key] = (mergedHits[key] || 0) + value;
    }

    return {
      content: result2.content,
      stats: {
        totalReplacements: result1.stats.totalReplacements + result2.stats.totalReplacements,
        ruleHits: mergedHits,
      },
      warnings: [...result1.warnings, ...result2.warnings],
    };
  }
}

export class ProcessorRegistry {
  private processors: DocumentProcessor[] = [];

  register(processor: DocumentProcessor): void {
    this.processors.push(processor);
  }

  getProcessor(filePath: string): DocumentProcessor | null {
    return this.processors.find(p => p.supportsFile(filePath)) || null;
  }

  getAllProcessors(): DocumentProcessor[] {
    return [...this.processors];
  }

  getSupportedExtensions(): string[] {
    return this.processors.flatMap(p => p.supportedExtensions);
  }
}
