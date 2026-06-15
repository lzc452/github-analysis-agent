/**
 * 估算文本的 token 数量。
 * 中文 ≈ 2 token/字，英文 ≈ 1 token/4 字符。
 */
export function estimateTokens(text: string): number {
  let chineseChars = 0;
  let nonChineseChars = 0;

  for (const ch of text) {
    if (/[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/.test(ch)) {
      chineseChars++;
    } else {
      nonChineseChars++;
    }
  }

  // Chinese: ~2 tokens per character
  // Non-Chinese (English, numbers, symbols): ~1 token per 4 characters
  return Math.ceil(chineseChars * 2 + nonChineseChars / 4);
}
