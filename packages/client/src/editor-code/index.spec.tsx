import {setImmediate} from 'node:timers/promises';
import {test, stub} from 'supertape';
import {
    render,
    cleanup,
    act,
} from '@testing-library/react';
import {getView} from '#editor';
import EditorResult, {
    type EditorTransformer,
} from '#editor-code';

const makeTransformer = (result = 'const x = 1;', shouldFail = false): EditorTransformer => ({
    _promise: null,
    loadTransformer: (resolve: (value: unknown) => void) => resolve({}),
    transform: () => {
        if (shouldFail)
            throw Error('transform failed');
        
        return result;
    },
});

test('EditorResult: renders output container', async (t) => {
    const {container} = render(
        <EditorResult
            transformer={makeTransformer()}
            transformCode=""
            code="const x = 1"
            mode="javascript"
            parser="babel"
            isLoading={false}
        />,
    );
    
    await setImmediate();
    const output = container.querySelector('.output');
    
    cleanup();
    
    t.ok(output);
    t.end();
});

test('EditorResult: does not call transform when isLoading is true', async (t) => {
    const transform = stub().returns('');
    const transformer: EditorTransformer = {
        _promise: null,
        loadTransformer: (resolve: (value: unknown) => void) => resolve({}),
        transform,
    };
    
    render(
        <EditorResult
            transformer={transformer}
            transformCode=""
            code="const x = 1"
            mode="javascript"
            parser="babel"
            isLoading={true}
        />,
    );
    
    await setImmediate();
    cleanup();
    
    t.notOk(transform.called);
    t.end();
});

test('EditorResult: renders editor when transform throws', async (t) => {
    let container: HTMLElement | undefined;
    
    await act(async () => {
        ({container} = render(
            <EditorResult
                transformer={makeTransformer('', true)}
                transformCode=""
                code="const x = 1"
                mode="javascript"
                parser="babel"
                isLoading={false}
            />,
        ));
        await new Promise((resolve: (value: undefined) => void) => setTimeout(resolve, 50));
    });
    
    const editor = container && container.querySelector('.output .editor');
    
    cleanup();
    
    t.ok(editor);
    t.end();
});

test('EditorResult: renders string result in editor', async (t) => {
    const {container} = render(
        <EditorResult
            transformer={makeTransformer('const x = 1;')}
            transformCode=""
            code="const x = 1"
            mode="javascript"
            parser="babel"
            isLoading={false}
        />,
    );
    
    await setImmediate();
    const editor = container.querySelector('.output .editor');
    
    cleanup();
    
    t.ok(editor);
    t.end();
});

test('EditorResult: reuses cached transformer promise', async (t) => {
    const loadTransformer = stub((callback: (value: unknown) => void) => callback({}));
    const transformer: EditorTransformer = {
        _promise: new Promise((resolve: (value: unknown) => void) => resolve({})),
        loadTransformer,
        transform: () => 'const x = 1;',
    };
    
    render(
        <EditorResult
            transformer={transformer}
            transformCode=""
            code="const x = 1"
            mode="javascript"
            parser="babel"
            isLoading={false}
        />,
    );
    
    await setImmediate();
    cleanup();
    
    t.notOk(loadTransformer.called);
    t.end();
});

test('EditorResult: renders codeframe when transform throws SyntaxError with loc', async (t) => {
    const syntaxError = Object.assign(new SyntaxError('Unexpected token'), {
        loc: {
            line: 1,
            column: 0,
        },
    });
    
    const transformer: EditorTransformer = {
        _promise: null,
        loadTransformer: (resolve: (value: unknown) => void) => resolve({}),
        transform: () => {
            throw syntaxError;
        },
    };
    
    let container: HTMLElement | undefined;
    
    await act(async () => {
        ({container} = render(
            <EditorResult
                transformer={transformer}
                transformCode="const x ="
                code="const x = 1"
                mode="javascript"
                parser="babel"
                isLoading={false}
            />,
        ));
        await new Promise((resolve: (value: undefined) => void) => setTimeout(resolve, 50));
    });
    
    const editor = container && container.querySelector('.output .editor');
    
    cleanup();
    
    t.ok(editor);
    t.end();
});

test('EditorResult: result has no trailing empty line', async (t) => {
    const transformer: EditorTransformer = {
        _promise: null,
        loadTransformer: (resolve: (value: unknown) => void) => resolve({}),
        transform: () => 'const x = 1;\n',
    };
    
    let container: HTMLElement | undefined;
    
    await act(async () => {
        ({container} = render(
            <EditorResult
                transformer={transformer}
                transformCode=""
                code="const x = 1"
                mode="javascript"
                parser="babel"
                isLoading={false}
            />,
        ));
        await new Promise((resolve: (value: undefined) => void) => setTimeout(resolve, 50));
    });
    
    const view = getView(container!)!;
    const result = view.state.doc.toString();
    
    cleanup();
    
    t.equal(result, 'const x = 1;');
    t.end();
});

test('EditorResult: codeframe shows source code when source fails to parse', async (t) => {
    const syntaxError = Object.assign(new SyntaxError('Unexpected token'), {
        loc: {
            line: 1,
            column: 0,
        },
        sourceCode: 'f(a b);',
    });
    
    const transformer: EditorTransformer = {
        _promise: null,
        loadTransformer: (resolve: (value: unknown) => void) => resolve({}),
        transform: () => {
            throw syntaxError;
        },
    };
    
    let container: HTMLElement | undefined;
    
    await act(async () => {
        ({container} = render(
            <EditorResult
                transformer={transformer}
                transformCode="const report = 1;"
                code="f(a b);"
                mode="javascript"
                parser="babel"
                isLoading={false}
            />,
        ));
        await new Promise((resolve: (value: undefined) => void) => setTimeout(resolve, 50));
    });
    
    const view = getView(container!)!;
    const result = view.state.doc.toString();
    
    cleanup();
    
    t.match(result, 'f(a b);');
    t.end();
});
