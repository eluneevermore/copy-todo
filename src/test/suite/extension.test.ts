import * as assert from 'assert';
import * as vscode from 'vscode';
import { CODE_LENS_LABELS, COMMAND_IDS, EXTENSION_ID } from '../../constants';

const SETTINGS_SECTION = 'todoAgentPrompt';
const ACTION_LABEL_PREFIX_SETTING = 'actionLabelPrefix';
const ENABLE_CODE_LENS_SETTING = 'enableCodeLens';
const TEST_ACTION_LABEL_PREFIX = '[Agent]';
const TODO_LOCATION = 'src/example.ts:2';
const FIXME_LOCATION = 'src/example.ts:6';
const GENERATED_LOCATION = 'dist/generated.ts:1';

describe('TODO Agent Prompt extension', () => {
  before(async () => {
    const extension = vscode.extensions.getExtension(EXTENSION_ID);

    assert.ok(extension, 'The extension should be available in the test host.');
    await extension.activate();
  });

  it('provides branded CodeLens actions for TODO comments', async () => {
    const uri = getWorkspaceUri('src/example.ts');
    const document = await vscode.workspace.openTextDocument(uri);
    await vscode.window.showTextDocument(document);

    const codeLenses = await vscode.commands.executeCommand<vscode.CodeLens[]>('vscode.executeCodeLensProvider', uri);
    const titles = codeLenses.flatMap((codeLens) => (codeLens.command === undefined ? [] : [codeLens.command.title]));

    assert.deepStrictEqual(titles.slice(0, 3), [
      CODE_LENS_LABELS.copyTodoPrompt,
      CODE_LENS_LABELS.copyFilePrompts,
      CODE_LENS_LABELS.copyWorkspacePrompts
    ]);
  });

  it('copies one TODO prompt from CodeLens command arguments', async () => {
    const uri = getWorkspaceUri('src/example.ts');
    const codeLenses = await vscode.commands.executeCommand<vscode.CodeLens[]>('vscode.executeCodeLensProvider', uri);
    const copyLens = codeLenses.find((codeLens) => codeLens.command?.command === COMMAND_IDS.copyTodoPrompt);

    assert.ok(copyLens?.command, 'The copy CodeLens command should exist.');
    await vscode.commands.executeCommand(copyLens.command.command, ...(copyLens.command.arguments ?? []));

    const clipboard = await vscode.env.clipboard.readText();

    assert.ok(clipboard.includes(TODO_LOCATION));
    assert.ok(clipboard.includes('TODO: return the optimized value.'));
    assert.ok(!clipboard.includes(FIXME_LOCATION));
  });

  it('copies all TODO prompts in the active file', async () => {
    const uri = getWorkspaceUri('src/example.ts');
    const document = await vscode.workspace.openTextDocument(uri);
    await vscode.window.showTextDocument(document);

    await vscode.commands.executeCommand(COMMAND_IDS.copyFilePrompts, uri);
    const clipboard = await vscode.env.clipboard.readText();

    assert.ok(clipboard.includes(TODO_LOCATION));
    assert.ok(clipboard.includes(FIXME_LOCATION));
  });

  it('copies workspace TODO prompts while ignoring generated folders', async () => {
    await vscode.commands.executeCommand(COMMAND_IDS.copyWorkspacePrompts);
    const clipboard = await vscode.env.clipboard.readText();

    assert.ok(clipboard.includes(TODO_LOCATION));
    assert.ok(clipboard.includes(FIXME_LOCATION));
    assert.ok(!clipboard.includes(GENERATED_LOCATION));
  });

  it('uses the configured CodeLens action label prefix', async () => {
    const configuration = vscode.workspace.getConfiguration(SETTINGS_SECTION);
    const previousPrefix = configuration.get<string>(ACTION_LABEL_PREFIX_SETTING);

    try {
      await configuration.update(
        ACTION_LABEL_PREFIX_SETTING,
        TEST_ACTION_LABEL_PREFIX,
        vscode.ConfigurationTarget.Global
      );

      const codeLenses = await vscode.commands.executeCommand<vscode.CodeLens[]>(
        'vscode.executeCodeLensProvider',
        getWorkspaceUri('src/example.ts')
      );
      const titles = codeLenses.flatMap((codeLens) => (codeLens.command === undefined ? [] : [codeLens.command.title]));

      assert.ok(titles.includes(`${TEST_ACTION_LABEL_PREFIX} ${CODE_LENS_LABELS.copyTodoPrompt}`));
    } finally {
      await configuration.update(ACTION_LABEL_PREFIX_SETTING, previousPrefix, vscode.ConfigurationTarget.Global);
    }
  });

  it('keeps commands available when CodeLens is disabled', async () => {
    const configuration = vscode.workspace.getConfiguration(SETTINGS_SECTION);
    const previousEnableCodeLens = configuration.get<boolean>(ENABLE_CODE_LENS_SETTING);
    const uri = getWorkspaceUri('src/example.ts');

    try {
      await configuration.update(ENABLE_CODE_LENS_SETTING, false, vscode.ConfigurationTarget.Global);

      const codeLenses = await vscode.commands.executeCommand<vscode.CodeLens[]>('vscode.executeCodeLensProvider', uri);
      await vscode.commands.executeCommand(COMMAND_IDS.copyFilePrompts, uri);
      const clipboard = await vscode.env.clipboard.readText();

      assert.strictEqual(codeLenses.length, 0);
      assert.ok(clipboard.includes(TODO_LOCATION));
      assert.ok(clipboard.includes(FIXME_LOCATION));
    } finally {
      await configuration.update(ENABLE_CODE_LENS_SETTING, previousEnableCodeLens, vscode.ConfigurationTarget.Global);
    }
  });
});

function getWorkspaceUri(relativePath: string): vscode.Uri {
  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];

  assert.ok(workspaceFolder, 'A workspace folder should be open in the test host.');
  return vscode.Uri.joinPath(workspaceFolder.uri, relativePath);
}
