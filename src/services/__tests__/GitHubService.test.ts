import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GitHubService } from '@/services/GitHubService';

const mockFetch = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  globalThis.fetch = mockFetch;
});

describe('GitHubService', () => {
  const token = 'ghp_test_token';
  let service: GitHubService;

  beforeEach(() => {
    service = new GitHubService(token);
  });

  describe('constructor', () => {
    it('应使用提供的 token 创建实例', () => {
      expect(service).toBeInstanceOf(GitHubService);
    });

    it('应接受空 token', () => {
      const emptyTokenService = new GitHubService('');
      expect(emptyTokenService).toBeInstanceOf(GitHubService);
    });
  });

  describe('validateRepo', () => {
    const owner = 'facebook';
    const repo = 'react';

    it('应成功验证仓库并返回元信息', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            full_name: 'facebook/react',
            default_branch: 'main',
            updated_at: '2024-01-01T00:00:00Z',
            description: 'A declarative UI library',
          }),
      });

      const result = await service.validateRepo(owner, repo);

      expect(result.repoId).toBe('facebook/react');
      expect(result.fullName).toBe('facebook/react');
      expect(result.defaultBranch).toBe('main');
      expect(result.branch).toBe('main');
      expect(result.lastUpdated).toBe('2024-01-01T00:00:00Z');
      expect(result.lastAccessed).toBeDefined();

      // Verify correct API call
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.github.com/repos/facebook/react',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer ghp_test_token',
            Accept: 'application/vnd.github.v3+json',
          }),
        })
      );
    });

    it('token 无效时应抛出错误', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
      });

      await expect(service.validateRepo(owner, repo)).rejects.toThrow(
        'Token 无效或已过期'
      );
    });

    it('权限不足时应抛出错误', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        headers: new Headers({ 'X-RateLimit-Remaining': '100' }),
      });

      await expect(service.validateRepo(owner, repo)).rejects.toThrow(
        '权限不足'
      );
    });

    it('API 频率超限时应抛出错误', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        headers: new Headers({ 'X-RateLimit-Remaining': '0' }),
      });

      await expect(service.validateRepo(owner, repo)).rejects.toThrow(
        '请求频率已达上限'
      );
    });

    it('仓库不存在时应抛出错误', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
      });

      await expect(service.validateRepo(owner, repo)).rejects.toThrow(
        '仓库或文件不存在'
      );
    });

    it('未知状态码应抛出通用错误', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });

      await expect(service.validateRepo(owner, repo)).rejects.toThrow(
        '请求失败 (500)'
      );
    });
  });

  describe('fetchDir', () => {
    const owner = 'facebook';
    const repo = 'react';
    const branch = 'main';

    it('应获取目录内容并转换为 TreeNode 格式', async () => {
      const mockItems = [
        { name: 'src', path: 'src', type: 'dir', sha: 'abc123' },
        { name: 'README.md', path: 'README.md', type: 'file', sha: 'def456', size: 1024 },
      ];
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockItems),
      });

      const result = await service.fetchDir(owner, repo, '', branch);

      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({
        name: 'src',
        path: 'src',
        type: 'tree',
        sha: 'abc123',
      });
      expect(result[1]).toMatchObject({
        name: 'README.md',
        path: 'README.md',
        type: 'blob',
        size: 1024,
      });
    });

    it('单文件响应应包装为数组', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            name: 'README.md',
            path: 'README.md',
            type: 'file',
            sha: 'def456',
          }),
      });

      const result = await service.fetchDir(owner, repo, 'README.md', branch);
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('README.md');
    });
  });

  describe('fetchFile', () => {
    it('应解码 base64 编码的文件内容', async () => {
      const encoded = btoa('console.log("hello");');
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({ content: encoded, encoding: 'base64' }),
      });

      const result = await service.fetchFile('facebook', 'react', 'index.js', 'main');
      expect(result).toBe('console.log("hello");');
    });
  });
});
