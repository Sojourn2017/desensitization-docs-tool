import * as winston from 'winston';
import * as path from 'path';
import { RuleEngine } from './RuleEngine';
import { MergedRules } from '../types';

export class DesensitizedLogger {
  private logger: winston.Logger;
  private ruleEngine: RuleEngine | null = null;

  constructor(logFilePath: string, ruleEngine?: RuleEngine) {
    this.ruleEngine = ruleEngine || null;

    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.printf((info) => {
          const timestamp = info.timestamp as string;
          const level = info.level as string;
          const message = info.message as string;
          const desensitizedMessage = this.ruleEngine 
            ? this.desensitize(message)
            : message;
          return `[${timestamp}] ${level.toUpperCase()}: ${desensitizedMessage}`;
        })
      ),
      transports: [
        new winston.transports.File({ filename: logFilePath }),
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.printf((info) => {
              const timestamp = info.timestamp as string;
              const level = info.level as string;
              const message = info.message as string;
              const desensitizedMessage = this.ruleEngine 
                ? this.desensitize(message)
                : message;
              return `[${timestamp}] ${level}: ${desensitizedMessage}`;
            })
          ),
        }),
      ],
    });
  }

  setRuleEngine(ruleEngine: RuleEngine): void {
    this.ruleEngine = ruleEngine;
  }

  private desensitize(message: string): string {
    if (!this.ruleEngine) {
      return message;
    }

    let result = this.desensitizePaths(message);
    
    const ruleResult = this.ruleEngine.applyAllRules(result);
    result = ruleResult.content;

    return result;
  }

  private desensitizePaths(message: string): string {
    let result = message;
    
    result = result.replace(/\/Users\/[^\/\s]+\//g, '/Users/[USER]/');
    
    result = result.replace(/\/home\/[^\/\s]+\//g, '/home/[USER]/');
    
    result = result.replace(/C:\\Users\\[^\\s]+\\/g, 'C:\\Users\\[USER]\\');
    
    const hostname = process.env.HOSTNAME || process.env.COMPUTERNAME;
    if (hostname) {
      const hostnameRegex = new RegExp(hostname, 'g');
      result = result.replace(hostnameRegex, '[HOSTNAME]');
    }

    return result;
  }

  info(message: string): void {
    this.logger.info(message);
  }

  warn(message: string): void {
    this.logger.warn(message);
  }

  error(message: string, error?: Error): void {
    if (error) {
      const errorMessage = `${message} - ${error.message}`;
      this.logger.error(this.desensitize(errorMessage));
    } else {
      this.logger.error(message);
    }
  }

  debug(message: string): void {
    this.logger.debug(message);
  }

  logStatistics(stats: {
    filesProcessed: number;
    totalReplacements: number;
    ruleHits: Record<string, number>;
    processingTimeMs: number;
  }): void {
    this.info('=== Desensitization Statistics ===');
    this.info(`Files processed: ${stats.filesProcessed}`);
    this.info(`Total replacements: ${stats.totalReplacements}`);
    this.info(`Processing time: ${stats.processingTimeMs}ms`);
    
    if (Object.keys(stats.ruleHits).length > 0) {
      this.info('Rule hits breakdown:');
      for (const [rule, count] of Object.entries(stats.ruleHits)) {
        this.info(`  - ${rule}: ${count}`);
      }
    }
    
    this.info('=================================');
  }

  close(): void {
    this.logger.close();
  }
}

export function createLogger(logFilePath: string, rules?: MergedRules): DesensitizedLogger {
  const ruleEngine = rules ? new RuleEngine(rules) : undefined;
  return new DesensitizedLogger(logFilePath, ruleEngine);
}
