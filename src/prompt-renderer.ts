const PROMPT_SECTION_SEPARATOR = '\n\n';
const PLACEHOLDER_NAMES = ['location', 'file', 'line', 'comment', 'tag'] as const;

export interface PromptTemplateConfiguration {
  readonly promptPrefix: string;
  readonly todoTemplate: string;
  readonly promptSuffix: string;
}

export interface PromptTodoItem {
  readonly file: string;
  readonly line: number;
  readonly location: string;
  readonly comment: string;
  readonly tag: string;
}

type PlaceholderName = (typeof PLACEHOLDER_NAMES)[number];
type PlaceholderValues = Record<PlaceholderName, string>;

export function renderTodoPrompt(
  items: readonly PromptTodoItem[],
  configuration: PromptTemplateConfiguration
): string {
  const renderedItems = items.map((item) => renderTemplate(configuration.todoTemplate, createPlaceholderValues(item)));
  const sections = [configuration.promptPrefix, renderedItems.join(PROMPT_SECTION_SEPARATOR), configuration.promptSuffix]
    .map((section) => section.trim())
    .filter((section) => section.length > 0);

  return sections.join(PROMPT_SECTION_SEPARATOR);
}

function createPlaceholderValues(item: PromptTodoItem): PlaceholderValues {
  return {
    location: item.location,
    file: item.file,
    line: String(item.line),
    comment: item.comment,
    tag: item.tag
  };
}

function renderTemplate(template: string, placeholders: PlaceholderValues): string {
  return PLACEHOLDER_NAMES.reduce(
    (renderedTemplate, placeholderName) =>
      renderedTemplate.split(`{${placeholderName}}`).join(placeholders[placeholderName]),
    template
  );
}
