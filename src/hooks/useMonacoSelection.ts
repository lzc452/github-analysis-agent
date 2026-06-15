import { useState, useEffect, useRef, useCallback } from 'react';
import { useDebounce } from './useDebounce';

interface SelectionPosition {
  x: number;
  y: number;
}

interface UseMonacoSelectionResult {
  selectedText: string | null;
  selectedPosition: SelectionPosition | null;
  showFloatButton: boolean;
  resetSelection: () => void;
}

/**
 * 监听 Monaco Editor 的选中事件
 * 检测有效选中（非空、非拖动）
 */
export function useMonacoSelection(
  editorInstance: any | null
): UseMonacoSelectionResult {
  const [selectedText, setSelectedText] = useState<string | null>(null);
  const [selectedPosition, setSelectedPosition] = useState<SelectionPosition | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const debouncedIsSelecting = useDebounce(isSelecting, 200);

  const handleSelectionChange = useCallback((text: string) => {
    if (!text || text.trim().length < 2) {
      setIsSelecting(false);
      setSelectedText(null);
      setSelectedPosition(null);
      return;
    }

    setIsSelecting(true);
    setSelectedText(text);

    // Try to get cursor position for float button placement
    if (editorInstance) {
      const position = editorInstance.getPosition();
      if (position) {
        // Get editor container rect for positioning
        const editorDom = editorInstance.getDomNode?.();
        if (editorDom) {
          const rect = editorDom.getBoundingClientRect();
          const lineHeight = editorInstance.getOption?.(
            // Monaco Editor.FontSize
            49
          ) || 14;

          setSelectedPosition({
            x: rect.left + 10,
            y: rect.top + position.lineNumber * (lineHeight + 4),
          });
        }
      }
    }
  }, [editorInstance]);

  // Expose setSelectionText for use by external components
  const resetSelection = useCallback(() => {
    setIsSelecting(false);
    setSelectedText(null);
    setSelectedPosition(null);
  }, []);

  return {
    selectedText,
    selectedPosition,
    showFloatButton: debouncedIsSelecting && selectedText !== null && selectedText.trim().length >= 2,
    resetSelection,
  };
}
