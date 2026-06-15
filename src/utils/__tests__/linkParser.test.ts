import { describe, it, expect } from 'vitest';
import { extractLinks, replaceLinksWithHtml } from '@/utils/linkParser';

describe('extractLinks', () => {
  it('应从文本中提取单个跳转链接', () => {
    const text = '请查看 `src/main.js#L42` 文件';
    const links = extractLinks(text);
    expect(links).toHaveLength(1);
    expect(links[0]).toEqual({
      filePath: 'src/main.js',
      line: 42,
      fullText: 'src/main.js#L42',
    });
  });

  it('应从文本中提取多个跳转链接', () => {
    const text = '修改 `src/a.js#L10` 和 `src/b.js#L20`';
    const links = extractLinks(text);
    expect(links).toHaveLength(2);
    expect(links[0].filePath).toBe('src/a.js');
    expect(links[0].line).toBe(10);
    expect(links[1].filePath).toBe('src/b.js');
    expect(links[1].line).toBe(20);
  });

  it('应去重相同链接', () => {
    const text = '查看 `src/main.js#L42` 和 `src/main.js#L42`';
    const links = extractLinks(text);
    expect(links).toHaveLength(1);
  });

  it('应忽略行号小于 1 的链接', () => {
    const text = '查看 `src/main.js#L0`';
    const links = extractLinks(text);
    expect(links).toHaveLength(0);
  });

  it('应忽略无效行号的链接', () => {
    const text = '查看 `src/main.js#Labc`';
    const links = extractLinks(text);
    expect(links).toHaveLength(0);
  });

  it('无链接文本应返回空数组', () => {
    const text = '这是一段没有链接的普通文本';
    expect(extractLinks(text)).toEqual([]);
  });

  it('空文本应返回空数组', () => {
    expect(extractLinks('')).toEqual([]);
  });

  it('应匹配没有反引号包裹的链接', () => {
    const text = '请查看 src/main.js#L42 文件';
    const links = extractLinks(text);
    expect(links).toHaveLength(1);
    expect(links[0].fullText).toBe('src/main.js#L42');
  });

  it('应处理带深路径的链接', () => {
    const text = '查看 `src/components/common/Button.tsx#L100`';
    const links = extractLinks(text);
    expect(links).toHaveLength(1);
    expect(links[0].filePath).toBe('src/components/common/Button.tsx');
    expect(links[0].line).toBe(100);
  });
});

describe('replaceLinksWithHtml', () => {
  it('应将跳转链接替换为 HTML', () => {
    const text = '查看 `src/main.js#L42` 文件';
    const result = replaceLinksWithHtml(text);
    expect(result).toContain('<a class="jump-link"');
    expect(result).toContain('data-path="src/main.js"');
    expect(result).toContain('data-line="42"');
    expect(result).toContain('>src/main.js#L42</a>');
  });

  it('无链接文本应原样返回', () => {
    const text = '这是一段普通文本';
    expect(replaceLinksWithHtml(text)).toBe(text);
  });

  it('空文本应返回空字符串', () => {
    expect(replaceLinksWithHtml('')).toBe('');
  });
});
