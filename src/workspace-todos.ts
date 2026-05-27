import * as path from 'path';
import * as vscode from 'vscode';
import { PromptTodoItem } from './prompt-renderer';
import { DetectedTodo, parseTodoComments } from './todo-detector';

const SOURCE_FILE_GLOB =
  '**/*.{bash,c,cc,clj,cljs,cpp,cs,css,cxx,dart,erl,ex,exs,fish,fs,fsx,go,gql,graphql,h,hpp,html,java,js,jsx,jsonc,kt,kts,less,lua,md,mdx,mjs,cjs,php,py,r,rb,rs,scala,scss,sh,sql,svelte,swift,ts,tsx,vue,xml,yaml,yml,zsh}';
const EXCLUDED_FILE_GLOB = '**/{.git,node_modules,dist,out,build,coverage}/**';
const IGNORED_FILE_BASENAMES = new Set(['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock']);
const IGNORED_FILE_SUFFIXES = ['.d.ts', '.min.css', '.min.js'] as const;
const LINE_NUMBER_SEPARATOR = ':';

export function collectDocumentTodoPromptItems(
  document: vscode.TextDocument,
  tags: readonly string[]
): readonly PromptTodoItem[] {
  return parseTodoComments({
    text: document.getText(),
    tags,
    languageId: document.languageId
  }).map((todo) => createPromptTodoItem(document.uri, todo));
}

export async function collectWorkspaceTodoPromptItems(tags: readonly string[]): Promise<readonly PromptTodoItem[]> {
  const uris = await vscode.workspace.findFiles(SOURCE_FILE_GLOB, EXCLUDED_FILE_GLOB);
  const itemsByFile = await Promise.all(
    uris.filter(shouldIncludeUri).map(async (uri) => {
      const document = await vscode.workspace.openTextDocument(uri);
      return collectDocumentTodoPromptItems(document, tags);
    })
  );

  return itemsByFile.flat().sort(comparePromptTodoItems);
}

export function createPromptTodoItem(uri: vscode.Uri, todo: DetectedTodo): PromptTodoItem {
  const file = vscode.workspace.asRelativePath(uri, false);

  return {
    file,
    line: todo.line,
    location: `${file}${LINE_NUMBER_SEPARATOR}${todo.line}`,
    comment: todo.comment,
    tag: todo.tag
  };
}

async function getOpenOrWorkspaceDocument(uri: vscode.Uri): Promise<vscode.TextDocument> {
  const openDocument = vscode.workspace.textDocuments.find((document) => document.uri.toString() === uri.toString());
  return openDocument ?? vscode.workspace.openTextDocument(uri);
}

export async function collectUriTodoPromptItems(
  uri: vscode.Uri,
  tags: readonly string[]
): Promise<readonly PromptTodoItem[]> {
  const document = await getOpenOrWorkspaceDocument(uri);
  return collectDocumentTodoPromptItems(document, tags);
}

function shouldIncludeUri(uri: vscode.Uri): boolean {
  const basename = path.basename(uri.fsPath);

  if (IGNORED_FILE_BASENAMES.has(basename)) {
    return false;
  }

  return IGNORED_FILE_SUFFIXES.every((suffix) => !basename.endsWith(suffix));
}

function comparePromptTodoItems(first: PromptTodoItem, second: PromptTodoItem): number {
  const fileComparison = first.file.localeCompare(second.file);
  return fileComparison === 0 ? first.line - second.line : fileComparison;
}
