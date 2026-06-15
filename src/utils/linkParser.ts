import { JUMP_LINK_REGEX } from '@/config/constants';
import type { JumpLink } from '@/types';

/**
 * 从文本中提取所有跳转链接。
 * 匹配格式: `path#L42` 或 `src/main.js#L42`
 */
export function extractLinks(text: string): JumpLink[] {
  const links: JumpLink[] = [];
  const seen = new Set<string>();
  let match: RegExpExecArray | null;

  const regex = new RegExp(JUMP_LINK_REGEX.source, 'g');
  while ((match = regex.exec(text)) !== null) {
    const fullText = match[1];
    // Parse filePath and line number
    const hashIndex = fullText.lastIndexOf('#L');
    if (hashIndex === -1) continue;

    const filePath = fullText.substring(0, hashIndex);
    const lineStr = fullText.substring(hashIndex + 2);
    const line = parseInt(lineStr, 10);

    if (isNaN(line) || line < 1) continue;
    if (seen.has(fullText)) continue;
    seen.add(fullText);

    links.push({ filePath, line, fullText });
  }

  return links;
}

/**
 * 将文本中的跳转链接替换为可交互的 HTML。
 * 替换格式: `<a class="jump-link" data-path="..." data-line="...">...</a>`
 */
export function replaceLinksWithHtml(text: string): string {
  return text.replace(
    JUMP_LINK_REGEX,
    (_match, fullText: string) => {
      const hashIndex = fullText.lastIndexOf('#L');
      if (hashIndex === -1) return fullText;
      const filePath = fullText.substring(0, hashIndex);
      const line = fullText.substring(hashIndex + 2);
      return `<a class="jump-link" data-path="${filePath}" data-line="${line}">${fullText}</a>`;
    }
  );
}
