import * as vscode from 'vscode';
import { CODE_LENS_LABELS, COMMAND_IDS } from './constants';
import { readTodoAgentPromptConfiguration } from './configuration';
import { DetectedTodo, parseTodoComments } from './todo-detector';

const CODE_LENS_COLUMN = 0;

export interface CopyTodoPromptCommandArgument {
  readonly uri: vscode.Uri;
  readonly todo: DetectedTodo;
}

export class TodoPromptCodeLensProvider implements vscode.CodeLensProvider {
  private readonly onDidChangeCodeLensesEmitter = new vscode.EventEmitter<void>();

  public readonly onDidChangeCodeLenses = this.onDidChangeCodeLensesEmitter.event;

  public provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
    const configuration = readTodoAgentPromptConfiguration();

    if (!configuration.enableCodeLens) {
      return [];
    }

    const labelPrefix = configuration.actionLabelPrefix.trim();
    const todos = parseTodoComments({
      text: document.getText(),
      tags: configuration.tags,
      languageId: document.languageId
    });

    return todos.flatMap((todo) => this.createTodoCodeLenses(document.uri, todo, labelPrefix));
  }

  public refresh(): void {
    this.onDidChangeCodeLensesEmitter.fire();
  }

  public dispose(): void {
    this.onDidChangeCodeLensesEmitter.dispose();
  }

  private createTodoCodeLenses(uri: vscode.Uri, todo: DetectedTodo, labelPrefix: string): vscode.CodeLens[] {
    const range = new vscode.Range(todo.startLine, CODE_LENS_COLUMN, todo.startLine, CODE_LENS_COLUMN);

    return [
      new vscode.CodeLens(range, {
        command: COMMAND_IDS.copyTodoPrompt,
        title: formatCodeLensLabel(labelPrefix, CODE_LENS_LABELS.copyTodoPrompt),
        arguments: [{ uri, todo }]
      }),
      new vscode.CodeLens(range, {
        command: COMMAND_IDS.copyFilePrompts,
        title: formatCodeLensLabel(labelPrefix, CODE_LENS_LABELS.copyFilePrompts),
        arguments: [uri]
      }),
      new vscode.CodeLens(range, {
        command: COMMAND_IDS.copyWorkspacePrompts,
        title: formatCodeLensLabel(labelPrefix, CODE_LENS_LABELS.copyWorkspacePrompts)
      })
    ];
  }
}

function formatCodeLensLabel(labelPrefix: string, label: string): string {
  return labelPrefix.length > 0 ? `${labelPrefix} ${label}` : label;
}
