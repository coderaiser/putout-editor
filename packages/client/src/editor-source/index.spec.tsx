import {test} from 'supertape';
import {Provider} from 'react-redux';
import {
    render,
    screen,
    cleanup,
    act,
    fireEvent,
} from '@testing-library/react';
import {getView} from '#editor';
import {makeStore, type StoreOverrides} from '#test/store';
import EditorSource from './index.tsx';

function renderWithStore(overrides: StoreOverrides = {}) {
    const {store} = makeStore(overrides);
    
    render(
        <Provider store={store}>
            <EditorSource/>
        </Provider>,
    );
    
    return store;
}

test('EditorSource: renders editor container', (t) => {
    renderWithStore();
    
    const result = document.querySelector('.editor');
    
    cleanup();
    
    t.ok(result);
    t.end();
});

test('EditorSource: renders value from store', (t) => {
    renderWithStore({
        workbench: {
            code: 'const a = 1;',
        },
    });
    
    const view = getView(document.body)!;
    const result = view.state.doc.toString();
    
    cleanup();
    
    t.equal(result, 'const a = 1;');
    t.end();
});

test('EditorSource: dispatches setCode when editor content changes', async (t) => {
    const store = renderWithStore();
    
    await act(async () => {
        const view = getView(document.body)!;
        
        view.dispatch({
            changes: {
                from: 0,
                to: view.state.doc.length,
                insert: 'hello',
            },
        });
        
        await new Promise((resolve) => setTimeout(resolve, 250));
    });
    
    cleanup();
    
    const result = store.getState().workbench.code;
    
    t.equal(result, 'hello');
    t.end();
});

test('EditorSource: dispatches setCursor when cursor moves', async (t) => {
    const store = renderWithStore();
    
    await act(async () => {
        const view = getView(document.body)!;
        
        view.dispatch({
            selection: {
                anchor: 3,
            },
        });
        
        await new Promise((resolve) => setTimeout(resolve, 150));
    });
    
    cleanup();
    
    const {cursor} = store.getState();
    
    t.equal(cursor, 3);
    t.end();
});

test('EditorSource: dispatches editorBlur when editor blurs', (t) => {
    const store = renderWithStore();
    const view = getView(document.body)!;
    
    view.contentDOM.dispatchEvent(new FocusEvent('blur'));
    
    cleanup();
    
    const result = store.getState().cursor;
    
    t.notOk(result);
    t.end();
});

test('EditorSource: esc on the mobile key bar enables vim', async (t) => {
    const {matchMedia} = globalThis;
    
    globalThis.matchMedia = (query: string) => query === '(pointer: coarse)'
        ? ({
            matches: true,
        } as MediaQueryList)
        : matchMedia.call(globalThis, query);
    
    const store = renderWithStore({
        workbench: {
            keyMap: 'default',
        },
    });
    
    const view = getView(document.body)!;
    
    await act(() => {
        fireEvent.focusIn(view.contentDOM);
    });
    await act(() => {
        fireEvent.click(screen.getByRole('button', {
            name: 'esc',
        }));
    });
    
    cleanup();
    globalThis.matchMedia = matchMedia;
    
    const result = store.getState().workbench.keyMap;
    
    t.equal(result, 'vim');
    t.end();
});
