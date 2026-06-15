import { describe, it, expect, beforeEach } from 'vitest';
import { getItem, setItem, removeItem } from '@/utils/storage';

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('setItem / getItem', () => {
    it('应能写入并读取字符串值', () => {
      setItem('testKey', 'hello');
      expect(getItem('testKey')).toBe('hello');
    });

    it('应能写入并读取对象值', () => {
      const obj = { a: 1, b: [2, 3] };
      setItem('testObj', obj);
      expect(getItem<typeof obj>('testObj')).toEqual(obj);
    });

    it('应能写入并读取数字值', () => {
      setItem('testNum', 42);
      expect(getItem<number>('testNum')).toBe(42);
    });

    it('应能写入并读取布尔值', () => {
      setItem('testBool', true);
      expect(getItem<boolean>('testBool')).toBe(true);
    });

    it('应能写入并读取数组值', () => {
      const arr = [1, 'two', true];
      setItem('testArr', arr);
      expect(getItem<typeof arr>('testArr')).toEqual(arr);
    });

    it('不存在的 key 应返回 null', () => {
      expect(getItem('nonExistent')).toBeNull();
    });

    it('应使用 "codewhisper_" 前缀存储', () => {
      setItem('myKey', 'value');
      expect(localStorage.getItem('codewhisper_myKey')).toBe('"value"');
    });

    it('null 值应能被存储和读取', () => {
      setItem('nullKey', null);
      expect(getItem('nullKey')).toBeNull();
    });
  });

  describe('removeItem', () => {
    it('应能删除已存储的值', () => {
      setItem('toBeRemoved', 'value');
      removeItem('toBeRemoved');
      expect(getItem('toBeRemoved')).toBeNull();
    });

    it('删除不存在的 key 不应报错', () => {
      expect(() => removeItem('nonExistent')).not.toThrow();
    });
  });

  describe('edge cases', () => {
    it('应处理空字符串', () => {
      setItem('empty', '');
      expect(getItem('empty')).toBe('');
    });

    it('多次写入同一 key 应覆盖', () => {
      setItem('overwrite', 'first');
      setItem('overwrite', 'second');
      expect(getItem('overwrite')).toBe('second');
    });
  });
});
