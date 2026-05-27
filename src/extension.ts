import * as vscode from 'vscode';
import { COMMAND_IDS, CONFIGURATION_SECTION } from './constants';
import { readTodoAgentPromptConfiguration, TodoAgentPromptConfiguration } from './configuration';
import { PromptTodoItem, renderTodoPrompt } from './prompt-renderer';
import { DetectedTodo, parseTodoComments } from './todo-detector';
import { CopyTodoPromptCommandArgument, TodoPromptCodeLensProvider } from './todo-code-lens-provider';
import {
  collectUriTodoPromptItems,
  collectWorkspaceTodoPromptItems,
  createPromptTodoItem
} from './workspace-todos';

const TODO_AGENT_PROMPT_LOG_PREFIX = '[todoAgentPrompt]';
const STATUS_MESSAGE_TIMEOUT_MS = 3_000;

interface ActiveTodoTarget {
  readonly uri: vscode.Uri;
  readonly todo: DetectedTodo;
}

export function activate(context: vscode.ExtensionContext): void {
  const codeLensProvider = new TodoPromptCodeLensProvider();
  const documentSelector: vscode.DocumentSelector = [{ scheme: 'file' }, { scheme: 'untitled' }];

  context.subscriptions.push(
    codeLensProvider,
    vscode.languages.registerCodeLensProvider(documentSelector, codeLensProvider),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration(CONFIGURATION_SECTION)) {
        codeLensProvider.refresh();
      }
    }),
    vscode.commands.registerCommand(COMMAND_IDS.copyTodoPrompt, async (argument: unknown) =>
      runCommand('copyTodoPrompt', () => copyTodoPrompt(argument))
    ),
    vscode.commands.registerCommand(COMMAND_IDS.copyFilePrompts, async (argument: unknown) =>
      runCommand('copyFilePrompts', () => copyFilePrompts(argument))
    ),
    vscode.commands.registerCommand(COMMAND_IDS.copyWorkspacePrompts, async () =>
      runCommand('copyWorkspacePrompts', copyWorkspacePrompts)
    )
  );
}

export function deactivate(): void {
  return undefined;
}

async function copyTodoPrompt(argument: unknown): Promise<void> {
  const configuration = readTodoAgentPromptConfiguration();
  const target = parseCopyTodoPromptArgument(argument) ?? findActiveEditorTodo(configuration.tags);

  if (target === undefined) {
    await vscode.window.showInformationMessage('No TODO comment found at the active cursor.');
    return;
  }

  await copyItemsToClipboard([createPromptTodoItem(target.uri, target.todo)], configuration, 'Copied TODO agent prompt.');
}

async function copyFilePrompts(argument: unknown): Promise<void> {
  const configuration = readTodoAgentPromptConfiguration();
  const uri = parseUriArgument(argument) ?? vscode.window.activeTextEditor?.document.uri;

  if (uri === undefined) {
    await vscode.window.showInformationMessage('Open a file before copying TODO prompts for a file.');
    return;
  }

  const items = await collectUriTodoPromptItems(uri, configuration.tags);
  await copyItemsToClipboard(items, configuration, 'Copied TODO agent prompts for the file.');
}

async function copyWorkspacePrompts(): Promise<void> {
  const configuration = readTodoAgentPromptConfiguration();
  const items = await collectWorkspaceTodoPromptItems(configuration.tags);
  await copyItemsToClipboard(items, configuration, 'Copied TODO agent prompts for the workspace.');
}

async function copyItemsToClipboard(
  items: readonly PromptTodoItem[],
  configuration: TodoAgentPromptConfiguration,
  successMessage: string
): Promise<void> {
  if (items.length === 0) {
    await vscode.window.showInformationMessage('No TODO comments found.');
    return;
  }

  await vscode.env.clipboard.writeText(renderTodoPrompt(items, configuration));
  console.info(TODO_AGENT_PROMPT_LOG_PREFIX, {
    operation: 'copyItemsToClipboard',
    itemCount: items.length
  });
  vscode.window.setStatusBarMessage(successMessage, STATUS_MESSAGE_TIMEOUT_MS);
}

async function runCommand(operation: string, command: () => Promise<void>): Promise<void> {
  try {
    await command();
  } catch (error: unknown) {
    console.error(TODO_AGENT_PROMPT_LOG_PREFIX, {
      operation,
      error
    });
    await vscode.window.showErrorMessage('TODO Agent Prompt failed. See the extension host log for details.');
  }
}

function findActiveEditorTodo(tags: readonly string[]): ActiveTodoTarget | undefined {
  const editor = vscode.window.activeTextEditor;

  if (editor === undefined) {
    return undefined;
  }

  const cursorLine = editor.selection.active.line;
  const todo = parseTodoComments({
    text: editor.document.getText(),
    tags,
    languageId: editor.document.languageId
  }).find((item) => item.startLine <= cursorLine && cursorLine <= item.endLine);

  return todo === undefined ? undefined : { uri: editor.document.uri, todo };
}

function parseCopyTodoPromptArgument(argument: unknown): CopyTodoPromptCommandArgument | undefined {
  if (!isObject(argument)) {
    return undefined;
  }

  const uri = argument.uri;
  const todo = argument.todo;

  if (!(uri instanceof vscode.Uri) || !isDetectedTodo(todo)) {
    return undefined;
  }

  return { uri, todo };
}

function parseUriArgument(argument: unknown): vscode.Uri | undefined {
  return argument instanceof vscode.Uri ? argument : undefined;
}

function isDetectedTodo(value: unknown): value is DetectedTodo {
  if (!isObject(value)) {
    return false;
  }

  return (
    typeof value.startLine === 'number' &&
    typeof value.endLine === 'number' &&
    typeof value.line === 'number' &&
    typeof value.tag === 'string' &&
    typeof value.comment === 'string'
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
