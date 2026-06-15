import { describe, it, expect } from 'vitest';
import { parseRepoInput, buildRepoUrl } from '@/utils/repoParser';

describe('parseRepoInput', () => {
  // Happy paths - short format
  it('应该解析 "owner/repo" 格式', () => {
    const result = parseRepoInput('facebook/react');
    expect(result).toEqual({ owner: 'facebook', repo: 'react' });
  });

  it('应该解析带数字和连字符的 owner/repo', () => {
    const result = parseRepoInput('my-org_123/my-repo-2');
    expect(result).toEqual({ owner: 'my-org_123', repo: 'my-repo-2' });
  });

  it('应该解析带点的 owner/repo', () => {
    const result = parseRepoInput('org.name/repo.name');
    expect(result).toEqual({ owner: 'org.name', repo: 'repo.name' });
  });

  // Happy paths - full URL format
  it('应该解析完整 HTTPS URL', () => {
    const result = parseRepoInput('https://github.com/facebook/react');
    expect(result).toEqual({ owner: 'facebook', repo: 'react' });
  });

  it('应该解析带 .git 后缀的 URL', () => {
    const result = parseRepoInput('https://github.com/facebook/react.git');
    expect(result).toEqual({ owner: 'facebook', repo: 'react' });
  });

  it('应该解析无协议头的 URL', () => {
    const result = parseRepoInput('github.com/facebook/react');
    expect(result).toEqual({ owner: 'facebook', repo: 'react' });
  });

  it('应该解析带 www 的 URL', () => {
    const result = parseRepoInput('https://www.github.com/facebook/react');
    expect(result).toEqual({ owner: 'facebook', repo: 'react' });
  });

  it('应该解析 HTTP URL', () => {
    const result = parseRepoInput('http://github.com/facebook/react');
    expect(result).toEqual({ owner: 'facebook', repo: 'react' });
  });

  // Edge cases
  it('应该去除输入前后空格', () => {
    const result = parseRepoInput('  facebook/react  ');
    expect(result).toEqual({ owner: 'facebook', repo: 'react' });
  });

  it('对于带 # 的 URL 应只解析到仓库名', () => {
    const result = parseRepoInput('https://github.com/facebook/react#readme');
    expect(result).toEqual({ owner: 'facebook', repo: 'react' });
  });

  it('对于带 ? 的 URL 应只解析到仓库名', () => {
    const result = parseRepoInput('https://github.com/facebook/react?tab=readme');
    expect(result).toEqual({ owner: 'facebook', repo: 'react' });
  });

  // Invalid inputs
  it('空输入应返回 null', () => {
    expect(parseRepoInput('')).toBeNull();
  });

  it('纯空格输入应返回 null', () => {
    expect(parseRepoInput('   ')).toBeNull();
  });

  it('无效格式应返回 null', () => {
    expect(parseRepoInput('not-a-valid-input')).toBeNull();
  });

  it('只有 owner 没有 repo 应返回 null', () => {
    expect(parseRepoInput('justowner/')).toBeNull();
  });

  it('非 GitHub URL 应返回 null', () => {
    expect(parseRepoInput('https://gitlab.com/owner/repo')).toBeNull();
  });

  it('仅斜杠应返回 null', () => {
    expect(parseRepoInput('/')).toBeNull();
  });
});

describe('buildRepoUrl', () => {
  it('应构建正确的 GitHub 仓库 URL', () => {
    expect(buildRepoUrl('facebook', 'react')).toBe(
      'https://github.com/facebook/react'
    );
  });

  it('应处理带特殊字符的 owner 和 repo', () => {
    expect(buildRepoUrl('my-org_123', 'my-repo')).toBe(
      'https://github.com/my-org_123/my-repo'
    );
  });
});
