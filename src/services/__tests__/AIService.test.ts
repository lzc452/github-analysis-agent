import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AIService } from '@/services/AIService';

describe('AIService', () => {
  describe('constructor', () => {
    it('应使用提供的 config 创建实例', () => {
      const service = new AIService({ apiKey: 'sk-test' });
      expect(service).toBeInstanceOf(AIService);
    });

    it('应使用默认值填充未提供的配置', () => {
      const service = new AIService({ apiKey: 'sk-test' });
      // Access private config via cast - testing the constructor behavior
      expect((service as any).config.baseUrl).toBe('https://api.deepseek.com/v1');
      expect((service as any).config.model).toBe('deepseek-v4-flash');
    });

    it('应允许覆盖默认配置', () => {
      const service = new AIService({
        apiKey: 'sk-test',
        baseUrl: 'https://custom.api.com/v1',
        model: 'gpt-4',
      });
      expect((service as any).config.baseUrl).toBe('https://custom.api.com/v1');
      expect((service as any).config.model).toBe('gpt-4');
    });
  });

  describe('buildPrompt', () => {
    it('应生成包含系统消息和用户消息的提示数组', () => {
      const service = new AIService({ apiKey: 'sk-test' });
      const result = service.buildPrompt({
        repoName: 'facebook/react',
        repoDescription: 'A UI library',
        rootFiles: ['src/', 'README.md', 'package.json'],
        question: '这个项目是做什么的？',
      });

      expect(result).toHaveLength(2);
      expect(result[0].role).toBe('system');
      expect(result[0].content).toContain('facebook/react');
      expect(result[0].content).toContain('A UI library');
      expect(result[0].content).toContain('src/, README.md, package.json');

      expect(result[1].role).toBe('user');
      expect(result[1].content).toContain('这个项目是做什么的？');
    });

    it('当选中有代码时应包含代码上下文', () => {
      const service = new AIService({ apiKey: 'sk-test' });
      const result = service.buildPrompt({
        repoName: 'facebook/react',
        rootFiles: [],
        question: '这段代码的作用？',
        selectedCode: 'function hello() { return "world"; }',
        selectedFilePath: 'src/index.js',
      });

      expect(result[1].content).toContain('用户选中的代码');
      expect(result[1].content).toContain('src/index.js');
      expect(result[1].content).toContain('function hello()');
    });

    it('相关符号信息应包含在提示中', () => {
      const service = new AIService({ apiKey: 'sk-test' });
      const result = service.buildPrompt({
        repoName: 'test/repo',
        rootFiles: [],
        question: '解释一下代码结构',
        relatedSymbols: 'function: hello (src/index.js:10)',
      });

      expect(result[1].content).toContain('相关代码结构');
      expect(result[1].content).toContain('hello');
    });

    it('无仓库描述时应不包含描述行', () => {
      const service = new AIService({ apiKey: 'sk-test' });
      const result = service.buildPrompt({
        repoName: 'test/repo',
        rootFiles: [],
        question: 'test',
      });

      expect(result[0].content).not.toContain('仓库描述:');
    });

    it('过长内容应被截断', () => {
      const service = new AIService({ apiKey: 'sk-test' });
      // 20000 'a's => 5000 non-Chinese tokens, exceeds MAX_TOKEN_LIMIT (3000)
      const longQuestion = 'a'.repeat(20000);
      const result = service.buildPrompt({
        repoName: 'test/repo',
        rootFiles: [],
        question: longQuestion,
      });

      expect(result[1].content).toContain('[内容已截断...]');
      expect(result[1].content.length).toBeLessThan(20000);
    });
  });
});
