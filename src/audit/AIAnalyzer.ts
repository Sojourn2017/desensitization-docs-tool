import Anthropic from '@anthropic-ai/sdk';
import { AuditCandidate, AISensitivityAnalysis, RiskLevel } from '../types';

export interface AIAnalyzerConfig {
  apiKey: string;
  apiEndpoint?: string;
  model?: string;
  maxRetries?: number;
  timeoutMs?: number;
}

export interface AnalysisResult {
  candidate: AuditCandidate;
  analysis: AISensitivityAnalysis;
  tokensUsed: number;
  costUSD: number;
  usedFallback: boolean;
}

export class AIAnalyzer {
  private client: Anthropic;
  private config: AIAnalyzerConfig;
  private readonly SYSTEM_PROMPT = `你是一个敏感信息检测专家。你的任务是分析给定的代码/文档片段，判断是否包含敏感信息。

### 判断标准

**敏感信息包括**:
- 个人身份信息：真实姓名、身份证号、手机号、邮箱（非公开）
- 凭证密钥：API Key、密码、JWT Token、私钥
- 网络信息：内部IP、内网域名、MAC地址（非示例）
- 业务敏感：真实订单号、用户ID、交易流水

**不算敏感信息**:
- 示例/占位符数据（如 13800138000、user@example.com）
- 公开API端点（如 api.github.com）
- 技术术语和通用配置
- 版本号（如 1.2.3.4）

### 判断方法

1. **看上下文**：
   - 有"示例"、"example"、"demo" 等关键词 → 可能不敏感
   - 有"联系"、"真实"、"生产" 等关键词 → 可能敏感
   
2. **看格式**：
   - 手机号：13800138000 (示例) vs 13812345678 (可能真实)
   - 邮箱：test@example.com (示例) vs admin@company-internal.cn (可能真实)
   
3. **看位置**：
   - 在代码注释/文档示例中 → 可能不敏感
   - 在配置文件/环境变量中 → 可能敏感

### 输出格式

对每个检测项，输出 JSON 对象（不要包装在markdown代码块中）：

{
  "is_sensitive": true,
  "confidence": 0.95,
  "category": "个人身份信息",
  "sub_category": "手机号",
  "risk_level": "high",
  "reason": "检测到真实手机号格式，上下文包含'联系方式'关键词",
  "evidence": ["上下文有'联系'", "非示例号码", "在正文中"],
  "suggested_action": "脱敏替换为 138****5678 或使用示例号码"
}

risk_level 必须是: "high", "medium", 或 "low"`;

  constructor(config: AIAnalyzerConfig) {
    this.config = {
      maxRetries: 3,
      timeoutMs: 30000,
      model: 'claude-3-5-sonnet-20241022',
      ...config,
    };

    this.client = new Anthropic({
      apiKey: config.apiKey,
      baseURL: config.apiEndpoint,
    });
  }

  async analyze(candidate: AuditCandidate): Promise<AnalysisResult> {
    const userPrompt = this.buildUserPrompt(candidate);
    
    let attempt = 0;
    let lastError: Error | null = null;

    while (attempt < this.config.maxRetries!) {
      try {
        const response = await this.callClaude(userPrompt);
        const contentText = this.extractTextFromContent(response.content);
        const analysis = this.parseAnalysisResult(contentText);
        const tokensUsed = response.usage.input_tokens + response.usage.output_tokens;
        const costUSD = this.estimateCost(tokensUsed);

        return {
          candidate,
          analysis,
          tokensUsed,
          costUSD,
          usedFallback: false,
        };
      } catch (error) {
        lastError = error as Error;
        attempt++;
        
        if (attempt < this.config.maxRetries!) {
          const delay = Math.pow(2, attempt) * 1000;
          await this.sleep(delay);
        }
      }
    }

    console.warn(`AI 分析失败，使用降级判断: ${lastError?.message}`);
    return this.fallbackAnalysis(candidate);
  }

  async analyzeBatch(candidates: AuditCandidate[]): Promise<AnalysisResult[]> {
    const results: AnalysisResult[] = [];
    const batchSize = 15;

    for (let i = 0; i < candidates.length; i += batchSize) {
      const batch = candidates.slice(i, i + batchSize);
      const batchPrompt = this.buildBatchUserPrompt(batch);
      
      try {
        const response = await this.callClaude(batchPrompt);
        const contentText = this.extractTextFromContent(response.content);
        const analyses = this.parseBatchAnalysisResult(contentText, batch.length);
        const tokensUsed = response.usage.input_tokens + response.usage.output_tokens;
        const costUSD = this.estimateCost(tokensUsed);
        const costPerItem = costUSD / batch.length;

        for (let j = 0; j < batch.length; j++) {
          results.push({
            candidate: batch[j],
            analysis: analyses[j],
            tokensUsed: Math.floor(tokensUsed / batch.length),
            costUSD: costPerItem,
            usedFallback: false,
          });
        }
      } catch (error) {
        console.warn(`批量分析失败，使用逐个分析: ${(error as Error).message}`);
        for (const candidate of batch) {
          const result = await this.analyze(candidate);
          results.push(result);
        }
      }
    }

    return results;
  }

  estimateBatchCost(candidateCount: number, avgContextLength: number = 500): number {
    const avgTokensPerCandidate = avgContextLength / 4 + 50;
    const totalInputTokens = candidateCount * avgTokensPerCandidate;
    const totalOutputTokens = candidateCount * 100;
    const totalTokens = totalInputTokens + totalOutputTokens;
    
    return this.estimateCost(totalTokens);
  }

  private async callClaude(userPrompt: string): Promise<Anthropic.Message> {
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error('AI API timeout')), this.config.timeoutMs)
    );

    const requestPromise = this.client.messages.create({
      model: this.config.model!,
      max_tokens: 1024,
      system: this.SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: userPrompt,
        },
      ],
    });

    return Promise.race([requestPromise, timeoutPromise]);
  }

  private buildUserPrompt(candidate: AuditCandidate): string {
    const contextWindow = this.truncateContext(candidate.contextBefore, candidate.contextAfter);
    
    return `请分析以下代码片段，判断是否包含敏感信息：

**文件**: \`${candidate.fileRelativePath}\`
**行号**: ${candidate.lineNumber}
**候选内容**: \`${candidate.content}\`

**上下文**:
\`\`\`
${contextWindow.before}
【→ ${candidate.content} ←】
${contextWindow.after}
\`\`\`

**预筛选原因**: 匹配到规则 "${candidate.rule.name}" (${candidate.rule.description || candidate.rule.type})

请判断这是否是真实的敏感信息，并给出JSON格式的结构化分析。只返回JSON对象，不要包含任何其他文字或markdown标记。`;
  }

  private buildBatchUserPrompt(candidates: AuditCandidate[]): string {
    let prompt = `请分析以下 ${candidates.length} 个代码片段，判断每个是否包含敏感信息。\n\n`;
    
    candidates.forEach((candidate, index) => {
      const contextWindow = this.truncateContext(candidate.contextBefore, candidate.contextAfter);
      prompt += `### 候选项 #${index + 1}\n`;
      prompt += `**文件**: \`${candidate.fileRelativePath}\`\n`;
      prompt += `**行号**: ${candidate.lineNumber}\n`;
      prompt += `**候选内容**: \`${candidate.content}\`\n`;
      prompt += `**上下文**:\n\`\`\`\n${contextWindow.before}\n【→ ${candidate.content} ←】\n${contextWindow.after}\n\`\`\`\n\n`;
    });

    prompt += `\n请对每个候选项给出JSON格式的分析。返回一个JSON数组，数组中每个元素对应一个候选项的分析结果。只返回JSON数组，不要包含任何其他文字或markdown标记。`;
    
    return prompt;
  }

  private truncateContext(before: string, after: string, maxLines: number = 5): { before: string; after: string } {
    const beforeLines = before.split('\n').slice(-maxLines);
    const afterLines = after.split('\n').slice(0, maxLines);
    
    return {
      before: beforeLines.join('\n'),
      after: afterLines.join('\n'),
    };
  }

  private parseAnalysisResult(content: string): AISensitivityAnalysis {
    try {
      let jsonStr = content.trim();
      
      if (jsonStr.startsWith('```')) {
        const match = jsonStr.match(/```(?:json)?\s*\n([\s\S]*?)\n```/);
        if (match) {
          jsonStr = match[1];
        }
      }

      const parsed = JSON.parse(jsonStr);
      
      return {
        is_sensitive: parsed.is_sensitive ?? false,
        confidence: this.clamp(parsed.confidence ?? 0.5, 0, 1),
        category: parsed.category || 'unknown',
        sub_category: parsed.sub_category || 'unknown',
        risk_level: this.normalizeRiskLevel(parsed.risk_level),
        reason: parsed.reason || '无法判断',
        evidence: Array.isArray(parsed.evidence) ? parsed.evidence : [],
        suggested_action: parsed.suggested_action || '需人工审阅',
      };
    } catch (error) {
      console.error('Failed to parse AI response:', error);
      throw new Error(`Invalid AI response format: ${error}`);
    }
  }

  private parseBatchAnalysisResult(content: string, expectedCount: number): AISensitivityAnalysis[] {
    try {
      let jsonStr = content.trim();
      
      if (jsonStr.startsWith('```')) {
        const match = jsonStr.match(/```(?:json)?\s*\n([\s\S]*?)\n```/);
        if (match) {
          jsonStr = match[1];
        }
      }

      const parsed = JSON.parse(jsonStr);
      const array = Array.isArray(parsed) ? parsed : [parsed];
      
      const results: AISensitivityAnalysis[] = [];
      for (let i = 0; i < expectedCount; i++) {
        const item = array[i] || {};
        results.push({
          is_sensitive: item.is_sensitive ?? false,
          confidence: this.clamp(item.confidence ?? 0.5, 0, 1),
          category: item.category || 'unknown',
          sub_category: item.sub_category || 'unknown',
          risk_level: this.normalizeRiskLevel(item.risk_level),
          reason: item.reason || '无法判断',
          evidence: Array.isArray(item.evidence) ? item.evidence : [],
          suggested_action: item.suggested_action || '需人工审阅',
        });
      }
      
      return results;
    } catch (error) {
      console.error('Failed to parse batch AI response:', error);
      throw new Error(`Invalid batch AI response format: ${error}`);
    }
  }

  private normalizeRiskLevel(level: any): RiskLevel {
    const normalized = String(level).toLowerCase();
    if (normalized === 'high' || normalized === '高') return 'high';
    if (normalized === 'medium' || normalized === '中') return 'medium';
    if (normalized === 'low' || normalized === '低') return 'low';
    return 'medium';
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  private estimateCost(tokens: number): number {
    const inputCostPer1M = 3.0;
    const outputCostPer1M = 15.0;
    
    const inputTokens = tokens * 0.7;
    const outputTokens = tokens * 0.3;
    
    return (inputTokens / 1000000 * inputCostPer1M) + (outputTokens / 1000000 * outputCostPer1M);
  }

  private fallbackAnalysis(candidate: AuditCandidate): AnalysisResult {
    const analysis: AISensitivityAnalysis = {
      is_sensitive: true,
      confidence: 0.5,
      category: candidate.rule.category || 'unknown',
      sub_category: candidate.rule.name,
      risk_level: 'medium',
      reason: 'AI 分析不可用，使用基础正则判断',
      evidence: [`匹配规则: ${candidate.rule.name}`],
      suggested_action: '建议人工审阅确认',
    };

    return {
      candidate,
      analysis,
      tokensUsed: 0,
      costUSD: 0,
      usedFallback: true,
    };
  }

  private extractTextFromContent(content: Anthropic.ContentBlock[]): string {
    const textBlocks = content.filter(block => block.type === 'text');
    return textBlocks.map((block: any) => block.text).join('\n');
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  static validateConfig(config: AIAnalyzerConfig): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!config.apiKey || config.apiKey.trim() === '') {
      errors.push('API Key is required');
    }

    if (config.apiKey && !config.apiKey.startsWith('sk-ant-')) {
      errors.push('Invalid API Key format (should start with sk-ant-)');
    }

    if (config.maxRetries !== undefined && (config.maxRetries < 0 || config.maxRetries > 10)) {
      errors.push('maxRetries must be between 0 and 10');
    }

    if (config.timeoutMs !== undefined && config.timeoutMs < 1000) {
      errors.push('timeoutMs must be at least 1000ms');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
