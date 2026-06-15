import { describe, it, expect } from 'vitest';
import { EditorController } from '@/services/EditorController';

describe('EditorController', () => {
  let controller: EditorController;

  beforeEach(() => {
    controller = new EditorController();
  });

  describe('constructor', () => {
    it('应创建 EditorController 实例', () => {
      expect(controller).toBeInstanceOf(EditorController);
    });
  });

  describe('interface completeness', () => {
    it('应暴露所有预期的方法', () => {
      expect(typeof controller.setEditor).toBe('function');
      expect(typeof controller.jumpToFile).toBe('function');
      expect(typeof controller.highlightLine).toBe('function');
      expect(typeof controller.getSelection).toBe('function');
      expect(typeof controller.onSelectionChanged).toBe('function');
      expect(typeof controller.revealPosition).toBe('function');
      expect(typeof controller.destroy).toBe('function');
    });
  });

  describe('getSelection', () => {
    it('未设置 editor 时应返回 null', () => {
      expect(controller.getSelection()).toBeNull();
    });
  });

  describe('jumpToFile', () => {
    it('未设置 editor 时应静默返回', async () => {
      // Should not throw
      await expect(controller.jumpToFile('src/index.js', 42)).resolves.toBeUndefined();
    });
  });

  describe('highlightLine', () => {
    it('未设置 editor 时应静默返回', () => {
      // Should not throw
      expect(() => controller.highlightLine(42)).not.toThrow();
    });
  });

  describe('revealPosition', () => {
    it('未设置 editor 时应静默返回', () => {
      // Should not throw
      expect(() => controller.revealPosition(42)).not.toThrow();
    });
  });

  describe('destroy', () => {
    it('应清理资源且可多次安全调用', () => {
      controller.destroy();
      expect(() => controller.destroy()).not.toThrow();
      expect(controller.getSelection()).toBeNull();
    });
  });
});
