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
import {makeStore, type TestStore} from '#test/store';
import {setFormatError} from '../store/reducers.ts';
import EditorPlugin from './index.tsx';

const isPutoutEditorTransformBlur = ({type}: {type: string;}) => type === 'putoutEditor/transformBlur';

const renderWithStore = (overrides: Parameters<typeof makeStore>[0] = {}) => makeStore(overrides);

function renderTransformer(store: TestStore) {
    const {container} = render(
        <Provider store={store}>
            <EditorPlugin/>
        </Provider>,
    );
    
    return container;
}

test('EditorPlugin: renders transform code from store', (t) => {
    const {store} = renderWithStore({
        workbench: {
            transform: {
                code: 'const a = 1;',
            },
        },
    });
    
    const container = renderTransformer(store);
    const view = getView(container)!;
    const result = view.state.doc.toString();
    
    cleanup();
    
    t.equal(result, 'const a = 1;');
    t.end();
});

test('EditorPlugin: dispatches setTransformState when editor content changes', async (t) => {
    const {store} = renderWithStore();
    const container = renderTransformer(store);
    
    await act(async () => {
        const view = getView(container)!;
        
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
    
    const result = store.getState().workbench.transform.code;
    
    t.equal(result, 'hello');
    t.end();
});

test('EditorPlugin: dispatches transformBlur when editor blurs', (t) => {
    const {actions, store} = renderWithStore();
    const container = renderTransformer(store);
    const view = getView(container)!;
    
    view.contentDOM.dispatchEvent(new FocusEvent('blur'));
    
    cleanup();
    
    const result = actions.some(isPutoutEditorTransformBlur);
    
    t.ok(result);
    t.end();
});

test('EditorPlugin: renders plugin editor without SplitPane', (t) => {
    const {store} = renderWithStore();
    const container = renderTransformer(store);
    
    const editor = container.querySelector('.editor');
    
    cleanup();
    
    t.ok(editor);
    t.end();
});

test('EditorPlugin: renders format error from store', (t) => {
    const {store} = renderWithStore();
    
    store.dispatch(setFormatError('Node type is not supported yet'));
    
    const container = renderTransformer(store);
    const {textContent} = container.querySelector('[data-testid="format-error"]')!;
    
    cleanup();
    
    t.equal(textContent, 'Node type is not supported yet');
    t.end();
});

test('EditorPlugin: does not render format error when there is none', (t) => {
    const {store} = renderWithStore();
    const container = renderTransformer(store);
    const error = container.querySelector('[data-testid="format-error"]');
    
    cleanup();
    
    t.notOk(error);
    t.end();
});

test('EditorPlugin: esc on the mobile key bar enables vim', async (t) => {
    const {matchMedia} = globalThis;
    
    globalThis.matchMedia = (query: string) => query === '(pointer: coarse)'
        ? ({
            matches: true,
        } as MediaQueryList)
        : matchMedia.call(globalThis, query);
    
    const {store} = renderWithStore({
        workbench: {
            keyMap: 'default',
        },
    });
    
    const view = getView(renderTransformer(store))!;
    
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
