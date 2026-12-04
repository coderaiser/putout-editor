import {test} from 'supertape';
import {
    handler,
    name,
    description,
    schema,
} from './formats.ts';

const isJavascript = ({id}: {id: string;}) => id === 'javascript';

const isAstString = ({ast}: {ast?: string;}) => Boolean(ast);

const isSourceBoolean = ({source}: {source?: string;}) => Boolean(source);

const isMarkdownMatching = ({id}: {id: string;}) => id === 'markdown';

const isIdMatchCss = ({id}: {id: string;}) => id === 'css';

const extractId = ({id}: {id: string;}) => id;

const isNotJavaScript = ({id}: {id: string;}) => id !== 'javascript';

const isWrapperStartsWithPutoutProcessor = ({wrapper}: {wrapper: string;}) => wrapper.startsWith('__putout_processor_');

const isOperatorBoolean = ({operator}: {operator: string;}) => Boolean(operator);

const isIdValid = ({id}: {id: string;}) => Boolean(id);

const parse = () => JSON.parse(handler().content[0].text);

test('local formats: name is \'formats\'', (t) => {
    t.equal(name, 'formats');
    t.end();
});

test('local formats: description points at the client templates', (t) => {
    t.match(description, 'packages/client/src/snippet/templates');
    t.end();
});

test('local formats: takes no arguments', (t) => {
    const result = Object.keys(schema.shape);
    const expected: string[] = [];
    
    t.deepEqual(result, expected);
    t.end();
});

test('local formats: every format has an id', (t) => {
    const result = parse().every(isIdValid);
    
    t.ok(result);
    t.end();
});

test('local formats: javascript needs no wrapper', (t) => {
    const [javascript] = parse().filter(isJavascript);
    const result = javascript.wrapper;
    
    t.notOk(result);
    t.end();
});

test('local formats: markdown is present with its operator', (t) => {
    const [markdown] = parse().filter(isMarkdownMatching);
    const result = markdown.operator;
    
    t.equal(result, '__markdown');
    t.end();
});

test('local formats: markdown fixture uses the processor wrapper', (t) => {
    const [markdown] = parse().filter(isMarkdownMatching);
    const result = markdown.fixture.startsWith('__putout_processor_markdown([');
    
    t.ok(result);
    t.end();
});

test('local formats: non-javascript formats all carry an operator', (t) => {
    const result = parse()
        .filter(isNotJavaScript)
        .every(isOperatorBoolean);
    
    t.ok(result);
    t.end();
});

test('local formats: every non-javascript wrapper names its processor', (t) => {
    const result = parse()
        .filter(isNotJavaScript)
        .every(isWrapperStartsWithPutoutProcessor);
    
    t.ok(result);
    t.end();
});

test('local formats: covers every processor the client templates use', (t) => {
    const result = parse()
        .map(extractId)
        .sort();
    
    const expected = [
        'css',
        'docker',
        'filesystem',
        'ignore',
        'javascript',
        'json',
        'markdown',
        'toml',
        'yaml',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

/**
 * css and markdown: `happy-style` and `happy-mark` convert a document to JS
 * call expressions. A rule matches the call and reads `arguments`. Each
 * `ast` names its source package.
 */
test('local formats: css says how to reach a declaration', (t) => {
    const [css] = parse().filter(isIdMatchCss);
    const result = css.ast;
    
    // No metacharacters here on purpose. `t.match` compiles a real RegExp, and a
    // pattern containing `__b` does not mean what it looks like: `__` is the
    // `u`-flag spelling of `_`, and without the flag it is a word boundary, which
    // is why the first version of this assertion failed on a string that plainly
    // contains the text.
    t.match(result, 'declarations are');
    t.end();
});

test('local formats: css names the rule pattern key a matcher uses', (t) => {
    const [css] = parse().filter(isIdMatchCss);
    const result = css.ast.includes('rule(');
    
    t.ok(result);
    t.end();
});

/**
 * The three added in `happy-style` 1.0.6, each of which used to be a bare opaque
 * string. This is the difference between a rule that can rewrite the inside of
 * `[full-start]` and one that cannot.
 */
test('local formats: css names the bracketed value nodes', (t) => {
    const [css] = parse().filter(isIdMatchCss);
    const result = css.ast.includes('brackets');
    
    t.ok(result);
    t.end();
});

test('local formats: css names declaration and how to read one', (t) => {
    const [css] = parse().filter(({id}: {id: string;}) => id === 'css');
    
    const result = css.ast.includes('arguments[0]');
    
    t.ok(result);
    t.end();
});

test('local formats: markdown says how to reach a heading', (t) => {
    const [markdown] = parse().filter(isMarkdownMatching);
    const result = markdown.ast;
    
    t.match(result, 'heading');
    t.end();
});

test('local formats: css names the npm parser it came from', (t) => {
    const [css] = parse().filter(isIdMatchCss);
    const result = css.source;
    
    t.match(result, 'happy-style');
    t.end();
});

test('local formats: markdown names the npm parser it came from', (t) => {
    const [markdown] = parse().filter(isMarkdownMatching);
    const result = markdown.source;
    
    t.match(result, 'happy-mark');
    t.end();
});

test('local formats: every ast names the package it came from', (t) => {
    const result = parse()
        .filter(isAstString)
        .every(isSourceBoolean);
    
    t.ok(result);
    t.end();
});

test('local formats: javascript needs no ast, it is the reference', (t) => {
    const [javascript] = parse().filter(isJavascript);
    const result = javascript.ast;
    
    t.notOk(result);
    t.end();
});
