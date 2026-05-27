export const EXTENSION_ID = 'per.todo-agent-prompt';
export const CONFIGURATION_SECTION = 'todoAgentPrompt';

export const COMMAND_IDS = {
  copyTodoPrompt: 'todoAgentPrompt.copyTodoPrompt',
  copyFilePrompts: 'todoAgentPrompt.copyFilePrompts',
  copyWorkspacePrompts: 'todoAgentPrompt.copyWorkspacePrompts'
} as const;

export const CONFIGURATION_KEYS = {
  tags: 'tags',
  enableCodeLens: 'enableCodeLens',
  actionLabelPrefix: 'actionLabelPrefix',
  promptPrefix: 'promptPrefix',
  todoTemplate: 'todoTemplate',
  promptSuffix: 'promptSuffix'
} as const;

export const DEFAULT_TAGS = ['TODO', 'FIXME'] as const;
export const DEFAULT_ENABLE_CODE_LENS = true;
export const DEFAULT_ACTION_LABEL_PREFIX = '';
export const DEFAULT_PROMPT_PREFIX = 'Please implement the code as described by the comment on:';
export const DEFAULT_TODO_TEMPLATE = '{location}\n\n{comment}';
export const DEFAULT_PROMPT_SUFFIX =
  "Replace the comment with your implementation. Optimize for speed. Don't over-explore or over-check your work other than what is absolutely necessary to implement the comment. Once you are done, remove the comment.";

export const CODE_LENS_LABELS = {
  copyTodoPrompt: 'Copy Agent Prompt',
  copyFilePrompts: 'Copy File Prompts',
  copyWorkspacePrompts: 'Copy Workspace Prompts'
} as const;
