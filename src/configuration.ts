import * as vscode from 'vscode';
import {
  CONFIGURATION_KEYS,
  CONFIGURATION_SECTION,
  DEFAULT_ACTION_LABEL_PREFIX,
  DEFAULT_ENABLE_CODE_LENS,
  DEFAULT_PROMPT_PREFIX,
  DEFAULT_PROMPT_SUFFIX,
  DEFAULT_TAGS,
  DEFAULT_TODO_TEMPLATE
} from './constants';
import { PromptTemplateConfiguration } from './prompt-renderer';

const MINIMUM_TAG_LENGTH = 1;

export interface TodoAgentPromptConfiguration extends PromptTemplateConfiguration {
  readonly tags: readonly string[];
  readonly enableCodeLens: boolean;
  readonly actionLabelPrefix: string;
}

export function readTodoAgentPromptConfiguration(): TodoAgentPromptConfiguration {
  const configuration = vscode.workspace.getConfiguration(CONFIGURATION_SECTION);

  return {
    tags: readTags(configuration),
    enableCodeLens: readBoolean(configuration, CONFIGURATION_KEYS.enableCodeLens, DEFAULT_ENABLE_CODE_LENS),
    actionLabelPrefix: readString(
      configuration,
      CONFIGURATION_KEYS.actionLabelPrefix,
      DEFAULT_ACTION_LABEL_PREFIX
    ),
    promptPrefix: readString(configuration, CONFIGURATION_KEYS.promptPrefix, DEFAULT_PROMPT_PREFIX),
    todoTemplate: readString(configuration, CONFIGURATION_KEYS.todoTemplate, DEFAULT_TODO_TEMPLATE),
    promptSuffix: readString(configuration, CONFIGURATION_KEYS.promptSuffix, DEFAULT_PROMPT_SUFFIX)
  };
}

function readTags(configuration: vscode.WorkspaceConfiguration): readonly string[] {
  const configuredTags = configuration.get<unknown>(CONFIGURATION_KEYS.tags);

  if (!Array.isArray(configuredTags)) {
    return DEFAULT_TAGS;
  }

  const tags = configuredTags
    .filter((tag): tag is string => typeof tag === 'string')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length >= MINIMUM_TAG_LENGTH);

  return tags.length > 0 ? Array.from(new Set(tags)) : DEFAULT_TAGS;
}

function readString(configuration: vscode.WorkspaceConfiguration, key: string, defaultValue: string): string {
  const value = configuration.get<unknown>(key);
  return typeof value === 'string' ? value : defaultValue;
}

function readBoolean(configuration: vscode.WorkspaceConfiguration, key: string, defaultValue: boolean): boolean {
  const value = configuration.get<unknown>(key);
  return typeof value === 'boolean' ? value : defaultValue;
}
