import * as assert from 'assert';
import { renderTodoPrompt } from '../../prompt-renderer';

describe('renderTodoPrompt', () => {
  it('renders prefix, TODO item template, suffix, and placeholders', () => {
    const prompt = renderTodoPrompt(
      [
        {
          file: 'src/example.ts',
          line: 4,
          location: 'src/example.ts:4',
          comment: 'TODO: implement the fast path.',
          tag: 'TODO'
        }
      ],
      {
        promptPrefix: 'Please implement the code as described by the comment on:',
        todoTemplate: '{location}\n\n[{tag}] {comment}',
        promptSuffix: 'Replace the comment with your implementation.'
      }
    );

    assert.strictEqual(
      prompt,
      [
        'Please implement the code as described by the comment on:',
        'src/example.ts:4\n\n[TODO] TODO: implement the fast path.',
        'Replace the comment with your implementation.'
      ].join('\n\n')
    );
  });

  it('omits blank prefix and suffix sections', () => {
    const prompt = renderTodoPrompt(
      [
        {
          file: 'src/example.ts',
          line: 4,
          location: 'src/example.ts:4',
          comment: 'TODO: implement the fast path.',
          tag: 'TODO'
        }
      ],
      {
        promptPrefix: '',
        todoTemplate: '{file}:{line} {comment}',
        promptSuffix: ''
      }
    );

    assert.strictEqual(prompt, 'src/example.ts:4 TODO: implement the fast path.');
  });
});
