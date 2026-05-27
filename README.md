# TODO Agent Prompt

Copy TODO comments as ready-to-send prompts for coding agents.

## Use

Open a file with `TODO` or `FIXME` comments. The extension adds inline CodeLens actions above detected comment blocks:

- `Copy Agent Prompt`: copy one TODO prompt.
- `Copy File Prompts`: copy all TODO prompts in the current file.
- `Copy Workspace Prompts`: copy all TODO prompts in the workspace.

The copied prompt includes a workspace-relative `path:line` location and the comment text. Workspace copy ignores common generated and dependency folders such as `node_modules`, `dist`, `out`, `build`, `coverage`, and `.git`.

## Configure

VS Code settings:

- `todoAgentPrompt.tags`: tags to detect. Default: `["TODO", "FIXME"]`.
- `todoAgentPrompt.enableCodeLens`: show or hide inline actions.
- `todoAgentPrompt.actionLabelPrefix`: optional label prefix to avoid conflicts with other TODO extensions.
- `todoAgentPrompt.promptPrefix`: text before copied TODO items.
- `todoAgentPrompt.todoTemplate`: template for each TODO item.
- `todoAgentPrompt.promptSuffix`: text after copied TODO items.

Template placeholders: `{location}`, `{file}`, `{line}`, `{comment}`, `{tag}`.

## Build And Install

```sh
pnpm install
pnpm run build:plugin
pnpm run install:vscode
```

`pnpm run build:plugin` creates `todo-agent-prompt.vsix`. `pnpm run install:vscode` installs it into VS Code with the `code` CLI.
