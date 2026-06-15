import { describe, it, expect } from 'vitest';
import { estimateTokens } from '@/utils/tokenCounter';

describe('estimateTokens', () => {
  it('英文内容应按 ~1/4 字符每 token 计算', () => {
    // "hello" = 5 chars => ceil(5/4) = 2
    expect(estimateTokens('hello')).toBe(2);
  });

  it('中文内容应按 ~2 token 每字计算', () => {
    // "你好" = 2 Chinese chars => ceil(2*2) = 4
    expect(estimateTokens('你好')).toBe(4);
  });

  it('混合中英文应分别计算', () => {
    // "你好hello" => 2 Chinese * 2 = 4 + 5 English/4 = 1.25 => ceil(4 + 1.25) = 6
    expect(estimateTokens('你好hello')).toBe(6);
  });

  it('空字符串应返回 0', () => {
    expect(estimateTokens('')).toBe(0);
  });

  it('纯数字和符号应作为非中文计算', () => {
    // "123!@#" = 6 chars => ceil(6/4) = 2
    expect(estimateTokens('123!@#')).toBe(2);
  });

  it('空格应作为非中文计算', () => {
    // "a b" = 3 chars => ceil(3/4) = 1
    expect(estimateTokens('a b')).toBe(1);
  });

  it('长英文文本应正确估算', () => {
    // "this is a long text to test token counting" = 41 chars => ceil(41/4) = 11
    const text = 'this is a long text to test token counting';
    expect(estimateTokens(text)).toBe(11);
  });

  it('长中文文本应正确估算', () => {
    // "这是一个很长的中文文本来测试token计数" = 16 Chinese chars + 5 non-Chinese => ceil(16*2 + 5/4) = ceil(33.25) = 34
    const text = '这是一个很长的中文文本来测试token计数';
    expect(estimateTokens(text)).toBe(34);
  });

  it('特殊 Unicode 字符（非CJK）应作为非中文处理', () => {
    // "éñü" = 3 non-Chinese chars => ceil(3/4) = 1
    expect(estimateTokens('éñü')).toBe(1);
  });
});
