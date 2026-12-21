import {test} from 'supertape';
import {EditorView} from '@codemirror/view';
import {getView} from 'qword/client';
import {
    render,
    screen,
    cleanup,
    act,
    fireEvent,
} from '@testing-library/react';
import Editor from './Editor.tsx';

const stub = (name: string, value: unknown) => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
    
    Object.defineProperty(globalThis, name, {
        configurable: true,
        writable: true,
        value,
    });
    
    return () => {
        if (descriptor) {
            Object.defineProperty(globalThis, name, descriptor);
            return;
        }
        
        Reflect.deleteProperty(globalThis, name);
    };
};

type Options = {
    keyMap?: string;
    onKeyMapChange?: (keyMap: string) => void;
    readOnly?: boolean;
    touch?: boolean;
    value?: string;
};

const mount = (overrides: Options = {}) => {
    const {
        keyMap = 'vim',
        onKeyMapChange,
        readOnly = false,
        touch = true,
        value = 'abc\ndef',
    } = overrides;
    
    const {matchMedia} = globalThis;
    
    const coarse = {
        matches: touch,
    };
    
    // CodeMirror asks `matchMedia` too: fake only the pointer query
    const restore = stub('matchMedia', (query: string) => query === '(pointer: coarse)' ? coarse : matchMedia.call(globalThis, query));
    
    const {container} = render(
        <Editor keyMap={keyMap} readOnly={readOnly} value={value} onKeyMapChange={onKeyMapChange}/>,
    );
    
    const view = getView(container.querySelector<HTMLElement>('.editor')!)!;
    
    const unmount = () => {
        cleanup();
        restore();
    };
    
    return {
        view,
        unmount,
    };
};

type View = ReturnType<typeof mount>['view'];

const focus = (view: View) => act(() => {
    fireEvent.focusIn(view.contentDOM);
});

const press = (name: string) => act(() => {
    fireEvent.click(screen.getByRole('button', {
        name,
    }));
});

const type = (view: View, text: string) => act(() => {
    const {head} = view.state.selection.main;
    const insert = () => view.state.update({
        changes: {
            from: head,
            insert: text,
        },
    });
    
    for (const handler of view.state.facet(EditorView.inputHandler))
        if (handler(view, head, head, text, insert))
            return;
    
    view.dispatch(insert());
});

const keydown = (view: View, key: string) => act(() => {
    fireEvent.keyDown(view.contentDOM, {
        key,
    });
});

const hasBar = () => Boolean(screen.queryByRole('toolbar'));

const scenarios = [
    ['shown when a vim editor is focused on mobile', {}, true],
    ['hidden on desktop', {
        touch: false,
    }, false],
    ['shown without vim', {
        keyMap: 'default',
    }, true],
    ['hidden in a read only editor', {
        readOnly: true,
    }, false],
] as const;

for (const [name, options, expected] of scenarios) {
    test(`MobileKeyBar: ${name}`, async (t) => {
        const {view, unmount} = mount(options);
        await focus(view);
        const result = hasBar();
        
        unmount();
        
        t.equal(result, expected);
        t.end();
    });
}

test('MobileKeyBar: hidden before focus', (t) => {
    const {unmount} = mount();
    const result = hasBar();
    
    unmount();
    
    t.notOk(result);
    t.end();
});

test('MobileKeyBar: hidden after blur', async (t) => {
    const {view, unmount} = mount();
    await focus(view);
    await act(() => {
        fireEvent.focusOut(view.contentDOM);
    });
    const result = hasBar();
    
    unmount();
    
    t.notOk(result);
    t.end();
});

test('MobileKeyBar: pointerdown does not steal focus', async (t) => {
    const {view, unmount} = mount();
    await focus(view);
    const result = fireEvent.pointerDown(screen.getByRole('toolbar'));
    
    unmount();
    
    t.notOk(result, 'default prevented');
    t.end();
});

test('MobileKeyBar: esc: leaves insert mode', async (t) => {
    const {view, unmount} = mount();
    await focus(view);
    await keydown(view, 'i');
    await press('esc');
    await keydown(view, 'x');
    const result = view.state.doc.toString();
    
    unmount();
    
    t.equal(result, 'bc\ndef');
    t.end();
});

test('MobileKeyBar: esc: enables vim', async (t) => {
    const calls: string[] = [];
    const push = calls.push.bind(calls);
    
    const {view, unmount} = mount({
        keyMap: 'default',
        onKeyMapChange: push,
    });
    
    await focus(view);
    await press('esc');
    unmount();
    
    const expected = ['vim'];
    
    t.deepEqual(calls, expected);
    t.end();
});

test('MobileKeyBar: esc: keeps vim', async (t) => {
    const calls: string[] = [];
    const push = calls.push.bind(calls);
    
    const {view, unmount} = mount({
        onKeyMapChange: push,
    });
    
    await focus(view);
    await press('esc');
    unmount();
    
    const expected: string[] = [];
    
    t.deepEqual(calls, expected);
    t.end();
});

test('MobileKeyBar: tab: indents', async (t) => {
    const {view, unmount} = mount();
    await focus(view);
    await press('tab');
    const result = view.state.doc.toString();
    
    unmount();
    
    t.equal(result, '    abc\ndef');
    t.end();
});

const arrows = [
    [
        ['right'],
        1,
    ],
    [
        ['right', 'left'],
        0,
    ],
    [
        ['down'],
        2,
    ],
    [
        ['down', 'up'],
        1,
    ],
] as const;

for (const [keys, expected] of arrows) {
    for (const mode of ['normal', 'insert']) {
        test(`MobileKeyBar: ${mode}: ${keys.join(' ')}: moves cursor`, async (t) => {
            const {view, unmount} = mount();
            await focus(view);
            
            if (mode === 'insert')
                await keydown(view, 'i');
            
            for (const key of keys)
                await press(key);
            
            const {doc, selection} = view.state;
            const {head} = selection.main;
            const {number, from} = doc.lineAt(head);
            const vertical = keys[0] === 'down';
            const result = vertical ? number : head - from;
            
            unmount();
            
            t.equal(result, expected);
            t.end();
        });
    }
}

for (const modifier of ['ctrl', 'alt']) {
    test(`MobileKeyBar: ${modifier}: toggles`, async (t) => {
        const {view, unmount} = mount();
        await focus(view);
        await press(modifier);
        await press(modifier);
        const result = screen
            .getByRole('button', {
                name: modifier,
            })
            .getAttribute('aria-pressed');
        
        unmount();
        
        t.equal(result, 'false');
        t.end();
    });
}

const inputs = [
    ['hardware keydown', keydown],
    ['soft keyboard text', type],
] as const;

for (const [name, send] of inputs) {
    test(`MobileKeyBar: ctrl: ${name}: is combined with ctrl`, async (t) => {
        const {view, unmount} = mount({
            value: '5',
        });
        
        await focus(view);
        await press('ctrl');
        await send(view, 'a');
        const result = view.state.doc.toString();
        
        unmount();
        
        t.equal(result, '6');
        t.end();
    });
}

test('MobileKeyBar: ctrl: released after one key', async (t) => {
    const {view, unmount} = mount();
    await focus(view);
    await press('ctrl');
    await press('right');
    const result = screen
        .getByRole('button', {
            name: 'ctrl',
        })
        .getAttribute('aria-pressed');
    
    unmount();
    
    t.equal(result, 'false');
    t.end();
});

test('MobileKeyBar: without modifier text is typed as is', async (t) => {
    const {view, unmount} = mount();
    await focus(view);
    await keydown(view, 'i');
    await type(view, 'z');
    const result = view.state.doc.toString();
    
    unmount();
    
    t.equal(result, 'zabc\ndef');
    t.end();
});

test('MobileKeyBar: stays above the iOS keyboard', async (t) => {
    const viewport = Object.assign(new EventTarget(), {
        height: 500,
        offsetTop: 0,
    });
    
    const restoreViewport = stub('visualViewport', viewport);
    const restoreHeight = stub('innerHeight', 800);
    const {view, unmount} = mount();
    
    await focus(view);
    await act(() => {
        viewport.offsetTop = 20;
        viewport.dispatchEvent(new Event('scroll'));
    });
    const result = screen.getByRole('toolbar').style.bottom;
    
    unmount();
    restoreViewport();
    restoreHeight();
    
    t.equal(result, '280px');
    t.end();
});

test('MobileKeyBar: works without visualViewport', async (t) => {
    const restore = stub('visualViewport', null);
    const {view, unmount} = mount();
    
    await focus(view);
    const result = screen.getByRole('toolbar').style.bottom;
    
    unmount();
    restore();
    
    t.equal(result, '0px');
    t.end();
});

for (const [name, arrow] of [
    ['left', '◀'],
    ['up', '▲'],
    ['down', '▼'],
    ['right', '▶'],
]) {
    test(`MobileKeyBar: ${name}: is drawn as text, not as emoji`, async (t) => {
        const {view, unmount} = mount();
        await focus(view);
        const result = screen.getByRole('button', {
            name,
        }).textContent;
        
        const expected = `${arrow}\uFE0E`;
        
        unmount();
        
        t.equal(result, expected);
        t.end();
    });
}
