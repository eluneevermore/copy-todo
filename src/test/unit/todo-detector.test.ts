import * as assert from 'assert';
import { parseTodoComments } from '../../todo-detector';

describe('parseTodoComments', () => {
  it('detects a TODO with adjacent line comment context', () => {
    const source = [
      'const value = 1;',
      '// Context for the task.',
      '// TODO: implement the fast path.',
      '//   Preserve the fallback.',
      'const next = 2;'
    ].join('\n');

    const todos = parseTodoComments({ text: source, tags: ['TODO'], languageId: 'typescript' });

    assert.deepStrictEqual(todos, [
      {
        startLine: 1,
        endLine: 3,
        line: 2,
        tag: 'TODO',
        comment: 'Context for the task.\nTODO: implement the fast path.\n  Preserve the fallback.'
      }
    ]);
  });

  it('detects a FIXME inside a block comment', () => {
    const source = ['function run() {', '  /*', '   * FIXME: replace this placeholder.', '   * Keep the API stable.', '   */', '}'].join(
      '\n'
    );

    const todos = parseTodoComments({ text: source, tags: ['TODO', 'FIXME'], languageId: 'typescript' });

    assert.deepStrictEqual(todos, [
      {
        startLine: 1,
        endLine: 4,
        line: 2,
        tag: 'FIXME',
        comment: 'FIXME: replace this placeholder.\nKeep the API stable.'
      }
    ]);
  });

  it('uses configurable tags for hash comments', () => {
    const source = ['def run():', '    # BUG: handle empty input.', '    return None'].join('\n');

    const todos = parseTodoComments({ text: source, tags: ['BUG'], languageId: 'python' });

    assert.deepStrictEqual(todos, [
      {
        startLine: 1,
        endLine: 1,
        line: 2,
        tag: 'BUG',
        comment: 'BUG: handle empty input.'
      }
    ]);
  });

  it('does not match tags embedded inside other words', () => {
    const source = ['// METHODTODO should not match.', '// TODO: this should match.'].join('\n');

    const todos = parseTodoComments({ text: source, tags: ['TODO'], languageId: 'typescript' });

    assert.deepStrictEqual(todos, [
      {
        startLine: 0,
        endLine: 1,
        line: 1,
        tag: 'TODO',
        comment: 'METHODTODO should not match.\nTODO: this should match.'
      }
    ]);
  });
});
