const LINE_NUMBER_OFFSET = 1;
const NOT_FOUND_INDEX = -1;
const FIRST_ITEM_INDEX = 0;
const FIRST_CHARACTER_OFFSET = 1;
const MINIMUM_TAG_LENGTH = 1;

const C_STYLE_BLOCK_COMMENT = { start: '/*', end: '*/' } as const;
const HTML_BLOCK_COMMENT = { start: '<!--', end: '-->' } as const;

const C_STYLE_LINE_COMMENT_TOKENS = ['//'] as const;
const HASH_LINE_COMMENT_TOKENS = ['#'] as const;
const SQL_LINE_COMMENT_TOKENS = ['--'] as const;
const DEFAULT_LINE_COMMENT_TOKENS = ['//', '#', '--'] as const;

const C_STYLE_BLOCK_COMMENTS = [C_STYLE_BLOCK_COMMENT] as const;
const HTML_BLOCK_COMMENTS = [HTML_BLOCK_COMMENT] as const;
const DEFAULT_BLOCK_COMMENTS = [C_STYLE_BLOCK_COMMENT, HTML_BLOCK_COMMENT] as const;

const LANGUAGE_COMMENT_SYNTAX = new Map<string, CommentSyntax>([
  ['typescript', { lineTokens: C_STYLE_LINE_COMMENT_TOKENS, blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['typescriptreact', { lineTokens: C_STYLE_LINE_COMMENT_TOKENS, blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['javascript', { lineTokens: C_STYLE_LINE_COMMENT_TOKENS, blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['javascriptreact', { lineTokens: C_STYLE_LINE_COMMENT_TOKENS, blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['jsonc', { lineTokens: C_STYLE_LINE_COMMENT_TOKENS, blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['go', { lineTokens: C_STYLE_LINE_COMMENT_TOKENS, blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['rust', { lineTokens: C_STYLE_LINE_COMMENT_TOKENS, blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['java', { lineTokens: C_STYLE_LINE_COMMENT_TOKENS, blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['c', { lineTokens: C_STYLE_LINE_COMMENT_TOKENS, blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['cpp', { lineTokens: C_STYLE_LINE_COMMENT_TOKENS, blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['csharp', { lineTokens: C_STYLE_LINE_COMMENT_TOKENS, blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['php', { lineTokens: ['//', '#'], blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['css', { lineTokens: [], blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['scss', { lineTokens: C_STYLE_LINE_COMMENT_TOKENS, blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['less', { lineTokens: C_STYLE_LINE_COMMENT_TOKENS, blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['python', { lineTokens: HASH_LINE_COMMENT_TOKENS, blockPairs: [] }],
  ['shellscript', { lineTokens: HASH_LINE_COMMENT_TOKENS, blockPairs: [] }],
  ['ruby', { lineTokens: HASH_LINE_COMMENT_TOKENS, blockPairs: [] }],
  ['r', { lineTokens: HASH_LINE_COMMENT_TOKENS, blockPairs: [] }],
  ['yaml', { lineTokens: HASH_LINE_COMMENT_TOKENS, blockPairs: [] }],
  ['sql', { lineTokens: SQL_LINE_COMMENT_TOKENS, blockPairs: C_STYLE_BLOCK_COMMENTS }],
  ['lua', { lineTokens: SQL_LINE_COMMENT_TOKENS, blockPairs: [] }],
  ['markdown', { lineTokens: [], blockPairs: HTML_BLOCK_COMMENTS }],
  ['html', { lineTokens: [], blockPairs: HTML_BLOCK_COMMENTS }],
  ['xml', { lineTokens: [], blockPairs: HTML_BLOCK_COMMENTS }],
  ['vue', { lineTokens: C_STYLE_LINE_COMMENT_TOKENS, blockPairs: DEFAULT_BLOCK_COMMENTS }],
  ['svelte', { lineTokens: C_STYLE_LINE_COMMENT_TOKENS, blockPairs: DEFAULT_BLOCK_COMMENTS }]
]);

interface CommentSyntax {
  readonly lineTokens: readonly string[];
  readonly blockPairs: readonly BlockCommentPair[];
}

interface BlockCommentPair {
  readonly start: string;
  readonly end: string;
}

interface LineCommentParse {
  readonly token: string;
  readonly index: number;
  readonly comment: string;
  readonly isFullLine: boolean;
}

interface BlockCommentStart {
  readonly pair: BlockCommentPair;
  readonly index: number;
}

export interface DetectedTodo {
  readonly startLine: number;
  readonly endLine: number;
  readonly line: number;
  readonly tag: string;
  readonly comment: string;
}

export interface ParseTodoCommentsOptions {
  readonly text: string;
  readonly tags: readonly string[];
  readonly languageId?: string;
}

export function parseTodoComments(options: ParseTodoCommentsOptions): readonly DetectedTodo[] {
  const tags = normalizeTags(options.tags);

  if (tags.length === 0) {
    return [];
  }

  const lines = options.text.split(/\r?\n/);
  const syntax = getCommentSyntax(options.languageId);
  const blockLineIndexes = collectBlockLineIndexes(lines, syntax, tags);
  const lineItems = collectLineCommentTodos(lines, syntax.lineTokens, blockLineIndexes.indexes, tags);

  return [...blockLineIndexes.items, ...lineItems].sort(compareDetectedTodos);
}

function normalizeTags(tags: readonly string[]): readonly string[] {
  return Array.from(
    new Set(
      tags
        .map((tag) => tag.trim())
        .filter((tag) => tag.length >= MINIMUM_TAG_LENGTH)
    )
  );
}

function getCommentSyntax(languageId: string | undefined): CommentSyntax {
  if (languageId === undefined) {
    return { lineTokens: DEFAULT_LINE_COMMENT_TOKENS, blockPairs: DEFAULT_BLOCK_COMMENTS };
  }

  return LANGUAGE_COMMENT_SYNTAX.get(languageId) ?? {
    lineTokens: DEFAULT_LINE_COMMENT_TOKENS,
    blockPairs: DEFAULT_BLOCK_COMMENTS
  };
}

function collectBlockLineIndexes(
  lines: readonly string[],
  syntax: CommentSyntax,
  tags: readonly string[]
): { readonly indexes: ReadonlySet<number>; readonly items: readonly DetectedTodo[] } {
  const indexes = new Set<number>();
  const items: DetectedTodo[] = [];
  let lineIndex = FIRST_ITEM_INDEX;

  while (lineIndex < lines.length) {
    const start = findBlockCommentStart(lines[lineIndex], syntax);

    if (start === undefined) {
      lineIndex += LINE_NUMBER_OFFSET;
      continue;
    }

    const endLine = findBlockCommentEnd(lines, lineIndex, start);
    const comment = cleanBlockComment(lines, lineIndex, endLine, start);
    const tag = findMatchedTag(comment, tags);

    for (let index = lineIndex; index <= endLine; index += LINE_NUMBER_OFFSET) {
      indexes.add(index);
    }

    if (tag !== undefined) {
      items.push(createDetectedTodo(lineIndex, endLine, tag, comment));
    }

    lineIndex = endLine + LINE_NUMBER_OFFSET;
  }

  return { indexes, items };
}

function findBlockCommentStart(line: string, syntax: CommentSyntax): BlockCommentStart | undefined {
  const starts = syntax.blockPairs
    .map((pair) => ({ pair, index: line.indexOf(pair.start) }))
    .filter((start) => start.index !== NOT_FOUND_INDEX)
    .filter((start) => findEarlierLineCommentIndex(line, start.index, syntax.lineTokens) === undefined)
    .sort((first, second) => first.index - second.index);

  return starts[FIRST_ITEM_INDEX];
}

function findEarlierLineCommentIndex(
  line: string,
  blockStartIndex: number,
  lineTokens: readonly string[]
): number | undefined {
  return lineTokens
    .map((token) => line.indexOf(token))
    .filter((index) => index !== NOT_FOUND_INDEX && index < blockStartIndex)
    .sort((first, second) => first - second)[FIRST_ITEM_INDEX];
}

function findBlockCommentEnd(
  lines: readonly string[],
  startLine: number,
  start: BlockCommentStart
): number {
  for (let lineIndex = startLine; lineIndex < lines.length; lineIndex += LINE_NUMBER_OFFSET) {
    const searchStartIndex = lineIndex === startLine ? start.index + start.pair.start.length : FIRST_ITEM_INDEX;
    const endIndex = lines[lineIndex].indexOf(start.pair.end, searchStartIndex);

    if (endIndex !== NOT_FOUND_INDEX) {
      return lineIndex;
    }
  }

  return lines.length - LINE_NUMBER_OFFSET;
}

function cleanBlockComment(
  lines: readonly string[],
  startLine: number,
  endLine: number,
  start: BlockCommentStart
): string {
  const cleanedLines = lines.slice(startLine, endLine + LINE_NUMBER_OFFSET).map((line, offset) => {
    const isFirstLine = offset === FIRST_ITEM_INDEX;
    const isLastLine = startLine + offset === endLine;
    const afterStart = isFirstLine ? line.slice(start.index + start.pair.start.length) : line;
    const beforeEnd = isLastLine ? removeBlockEnd(afterStart, start.pair.end) : afterStart;

    return stripBlockDecoration(beforeEnd);
  });

  return trimEmptyEdgeLines(cleanedLines).join('\n');
}

function removeBlockEnd(line: string, endToken: string): string {
  const endIndex = line.indexOf(endToken);
  return endIndex === NOT_FOUND_INDEX ? line : line.slice(FIRST_ITEM_INDEX, endIndex);
}

function stripBlockDecoration(line: string): string {
  return removeSingleLeadingWhitespace(line.trimStart().replace(/^\*\s?/, '')).trimEnd();
}

function collectLineCommentTodos(
  lines: readonly string[],
  lineTokens: readonly string[],
  ignoredLineIndexes: ReadonlySet<number>,
  tags: readonly string[]
): readonly DetectedTodo[] {
  const items: DetectedTodo[] = [];
  let lineIndex = FIRST_ITEM_INDEX;

  while (lineIndex < lines.length) {
    if (ignoredLineIndexes.has(lineIndex)) {
      lineIndex += LINE_NUMBER_OFFSET;
      continue;
    }

    const parsed = parseLineComment(lines[lineIndex], lineTokens);
    const tag = parsed === undefined ? undefined : findMatchedTag(parsed.comment, tags);

    if (parsed === undefined || tag === undefined) {
      lineIndex += LINE_NUMBER_OFFSET;
      continue;
    }

    const startLine = parsed.isFullLine
      ? findAdjacentLineCommentStart(lines, lineIndex, parsed.token, ignoredLineIndexes)
      : lineIndex;
    const endLine = parsed.isFullLine
      ? findAdjacentLineCommentEnd(lines, lineIndex, parsed.token, ignoredLineIndexes)
      : lineIndex;
    const comment = cleanLineCommentRange(lines, startLine, endLine, parsed.token);

    items.push(createDetectedTodo(startLine, endLine, tag, comment));
    lineIndex = endLine + LINE_NUMBER_OFFSET;
  }

  return items;
}

function parseLineComment(line: string, lineTokens: readonly string[]): LineCommentParse | undefined {
  const matches = lineTokens
    .map((token) => ({ token, index: line.indexOf(token) }))
    .filter((match) => match.index !== NOT_FOUND_INDEX)
    .sort((first, second) => first.index - second.index);
  const match = matches[FIRST_ITEM_INDEX];

  if (match === undefined) {
    return undefined;
  }

  return {
    token: match.token,
    index: match.index,
    comment: removeSingleLeadingWhitespace(line.slice(match.index + match.token.length)).trimEnd(),
    isFullLine: line.slice(FIRST_ITEM_INDEX, match.index).trim().length === 0
  };
}

function findAdjacentLineCommentStart(
  lines: readonly string[],
  lineIndex: number,
  token: string,
  ignoredLineIndexes: ReadonlySet<number>
): number {
  let currentLine = lineIndex;

  while (currentLine > FIRST_ITEM_INDEX) {
    const previousLine = currentLine - LINE_NUMBER_OFFSET;
    const parsed = ignoredLineIndexes.has(previousLine) ? undefined : parseLineComment(lines[previousLine], [token]);

    if (parsed === undefined || !parsed.isFullLine) {
      return currentLine;
    }

    currentLine = previousLine;
  }

  return currentLine;
}

function findAdjacentLineCommentEnd(
  lines: readonly string[],
  lineIndex: number,
  token: string,
  ignoredLineIndexes: ReadonlySet<number>
): number {
  let currentLine = lineIndex;

  while (currentLine < lines.length - LINE_NUMBER_OFFSET) {
    const nextLine = currentLine + LINE_NUMBER_OFFSET;
    const parsed = ignoredLineIndexes.has(nextLine) ? undefined : parseLineComment(lines[nextLine], [token]);

    if (parsed === undefined || !parsed.isFullLine) {
      return currentLine;
    }

    currentLine = nextLine;
  }

  return currentLine;
}

function cleanLineCommentRange(lines: readonly string[], startLine: number, endLine: number, token: string): string {
  const cleanedLines = lines.slice(startLine, endLine + LINE_NUMBER_OFFSET).map((line) => {
    const index = line.indexOf(token);

    if (index === NOT_FOUND_INDEX) {
      return '';
    }

    return removeSingleLeadingWhitespace(line.slice(index + token.length)).trimEnd();
  });

  return trimEmptyEdgeLines(cleanedLines).join('\n');
}

function trimEmptyEdgeLines(lines: readonly string[]): readonly string[] {
  const firstContentIndex = lines.findIndex((line) => line.trim().length > 0);

  if (firstContentIndex === NOT_FOUND_INDEX) {
    return [];
  }

  const reversedLastContentIndex = [...lines].reverse().findIndex((line) => line.trim().length > 0);
  const lastContentIndex = lines.length - reversedLastContentIndex - LINE_NUMBER_OFFSET;

  return lines.slice(firstContentIndex, lastContentIndex + LINE_NUMBER_OFFSET);
}

function removeSingleLeadingWhitespace(value: string): string {
  return /^\s/.test(value) ? value.slice(FIRST_CHARACTER_OFFSET) : value;
}

function findMatchedTag(comment: string, tags: readonly string[]): string | undefined {
  return tags.find((tag) => createTagPattern(tag).test(comment));
}

function createTagPattern(tag: string): RegExp {
  const escapedTag = escapeRegExp(tag);
  return new RegExp(`(^|[^A-Za-z0-9_])${escapedTag}(?=$|[^A-Za-z0-9_])`, 'i');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function createDetectedTodo(startLine: number, endLine: number, tag: string, comment: string): DetectedTodo {
  return {
    startLine,
    endLine,
    line: startLine + LINE_NUMBER_OFFSET,
    tag,
    comment
  };
}

function compareDetectedTodos(first: DetectedTodo, second: DetectedTodo): number {
  return first.startLine - second.startLine;
}
