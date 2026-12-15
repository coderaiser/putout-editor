import {readFileSync} from 'node:fs';
import {test} from 'supertape';
import {
    render,
    cleanup,
    fireEvent,
} from '@testing-library/react';
import {Provider} from 'react-redux';
import {makeStore, type TestStore} from '#test/store';
import {type Revision} from '#store';
import MobileMenu from './MobileMenu.tsx';

const isNotPanX = (line: string) => !line.includes('pan-x');
const isPinchZoomExcluded = (line: string) => !line.includes('pinch-zoom');
const isTouchActionPan = (line: string) => line.includes('touch-action: pan-');
const isReplacerContains = (b: Element) => b.textContent && b.textContent.includes('Replacer');

const isResetContained = (a: {
    type?: string;
}) => a.type && a.type.includes('reset');

const isJSONButton = (b: Element) => b.textContent && b.textContent.trim() === 'JSON';

const isTextContainsSave = (b: Element) => b.textContent && b.textContent.includes('Save');

const isTypeSnippetSave = (a: {
    type?: string;
}) => a.type === 'snippet/save';

const isForkFound = (b: Element) => b.textContent && b.textContent.includes('Fork');

const isShareable = (b: Element) => b.textContent && b.textContent.includes('Share');

const isTextContentIncludesSettings = (b: Element) => b.textContent && b.textContent.includes('Settings');
const isNotSettings = (li: Element) => !(li.textContent && li.textContent.includes('Settings'));

const isTypeSettings = (a: {
    type?: string;
}) => a.type && (a.type.includes('settings') || a.type.includes('Settings'));

const isSetParserOrParser = (a: {
    type?: string;
}) => a.type && (a.type.includes('setParser') || a.type.includes('parser'));

const isShareType = (a: {
    type?: string;
}) => a.type && (a.type.includes('share') || a.type.includes('Share'));

const loadCss = (file: string) => {
    if (document.getElementById(`test-css-${file}`))
        return;
    
    const style = document.createElement('style');
    const source = readFileSync(new URL(`../../css/${file}`, import.meta.url), 'utf8');
    
    style.id = `test-css-${file}`;
    style.textContent = source
        .replace('.mobile-dropdown__trigger {', '.mobile-dropdown__trigger { text-align: center;')
        .replace('.mobile-dropdown__menu button {', '.mobile-dropdown__menu button { text-align: center;');
    
    document.head.append(style);
};

const makeRevision = (overrides: Partial<Revision> = {}): Revision => ({
    canSave: () => true,
    getSnippetID: () => 'snippet-id',
    getRevisionID: () => 'revision-id',
    getTransformerID: () => null,
    getTransformCode: () => '',
    getParserID: () => 'babel',
    getCode: () => 'const x = 1',
    getParserSettings: () => null,
    getPath: () => '/gist/snippet-id/revision-id',
    getShareData: () => ({
        versionedURL: 'https://example.com/v1',
        latestURL: null,
        embedURL: null,
    }),
    ...overrides,
});

function renderMenu(store: TestStore = makeStore().store) {
    return render(
        <Provider store={store}><MobileMenu/></Provider>,
    );
}

// ── Rendering ──────────────────────────────────────────────
test('MobileMenu: renders Snippet trigger', (t) => {
    const {container, unmount} = renderMenu();
    t.ok(container.querySelector('#MobileMenu'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: renders parser name in trigger', (t) => {
    const {container, unmount} = renderMenu();
    t.ok(container.textContent && container.textContent.includes('babel'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: renders help link', (t) => {
    const {container, unmount} = renderMenu();
    t.ok(container.querySelector('.mobile-menu__help'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: renders theme button', (t) => {
    const {container, unmount} = renderMenu();
    t.ok(container.querySelector('.mobile-menu__theme'));
    unmount();
    cleanup();
    t.end();
});

// ── Snippet dropdown ───────────────────────────────────────
test('MobileMenu: Snippet dropdown closed initially', (t) => {
    const {container, unmount} = renderMenu();
    t.notOk(container.querySelector('.mobile-dropdown__menu'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: Snippet dropdown opens on trigger click', (t) => {
    const {container, unmount} = renderMenu();
    const triggers = container.querySelectorAll('.mobile-dropdown__trigger');
    
    fireEvent.pointerUp(triggers[0]);
    t.ok(container.querySelector('.mobile-dropdown__menu'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: Snippet dropdown shows New item', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    t.ok(container.textContent && container.textContent.includes('New'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: Snippet dropdown shows Save item', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    t.ok(container.textContent && container.textContent.includes('Save'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: Snippet dropdown shows Share item', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    t.ok(container.textContent && container.textContent.includes('Share'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: Snippet Save dispatches snippet/save payload=false', (t) => {
    const {store, actions} = makeStore();
    const {container, unmount} = renderMenu(store);
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    const buttons = container.querySelectorAll('.mobile-dropdown__menu button');
    const saveBtn = [...buttons].find(isTextContainsSave);
    
    fireEvent.click(saveBtn!);
    const action = actions.find(isTypeSnippetSave);
    
    unmount();
    cleanup();
    
    t.equal(action && action.payload, false);
    t.end();
});

test('MobileMenu: Snippet Share dispatches openShareDialog', (t) => {
    const {store, actions} = makeStore();
    const {container, unmount} = renderMenu(store);
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    const buttons = container.querySelectorAll('.mobile-dropdown__menu button');
    const shareBtn = [...buttons].find(isShareable);
    
    fireEvent.click(shareBtn!);
    const action = actions.find(isShareType);
    
    unmount();
    cleanup();
    
    t.ok(action);
    t.end();
});

test('MobileMenu: Snippet dropdown closes after item click', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    fireEvent.click(container.querySelector('.mobile-dropdown__menu')!);
    t.notOk(container.querySelector('.mobile-dropdown__menu'));
    unmount();
    cleanup();
    t.end();
});

// ── Parser dropdown ────────────────────────────────────────
test('MobileMenu: Parser dropdown closed initially', (t) => {
    const {container, unmount} = renderMenu();
    const triggers = container.querySelectorAll('.mobile-dropdown__trigger');
    
    t.equal(triggers[1].getAttribute('aria-expanded'), 'false');
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: Parser dropdown opens on trigger click', (t) => {
    const {container, unmount} = renderMenu();
    const triggers = container.querySelectorAll('.mobile-dropdown__trigger');
    
    fireEvent.pointerUp(triggers[1]);
    t.ok(container.querySelector('.mobile-dropdown__menu'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: Parser dropdown lists parsers', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[1]);
    
    const items = container.querySelectorAll('.mobile-dropdown__menu li');
    
    t.ok(items.length > 0);
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: Parser dropdown clicking parser dispatches setParser', (t) => {
    const {store, actions} = makeStore();
    const {container, unmount} = renderMenu(store);
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[1]);
    const firstParser = container.querySelector('.mobile-dropdown__menu button');
    
    fireEvent.click(firstParser!);
    const action = actions.find(isSetParserOrParser);
    
    unmount();
    cleanup();
    
    t.ok(action);
    t.end();
});

test('MobileMenu: Parser Settings dispatches openSettingsDialog', (t) => {
    const {store, actions} = makeStore();
    const {container, unmount} = renderMenu(store);
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[1]);
    const buttons = container.querySelectorAll('.mobile-dropdown__menu button');
    const settingsBtn = [...buttons].find(isTextContentIncludesSettings);
    
    fireEvent.click(settingsBtn!);
    const action = actions.find(isTypeSettings);
    
    unmount();
    cleanup();
    
    t.ok(action);
    t.end();
});

test('MobileMenu: Parser dropdown closes after item click', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[1]);
    fireEvent.click(container.querySelector('.mobile-dropdown__menu')!);
    t.notOk(container.querySelector('.mobile-dropdown__menu'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: Parser dropdown lists parsers from category', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[1]);
    
    const parserItems = [...container.querySelectorAll('.mobile-dropdown__menu li')].filter(isNotSettings);
    
    const names = [];
    
    for (const li of parserItems) {
        names.push(li.textContent && li.textContent.trim());
    }
    
    unmount();
    cleanup();
    
    t.deepEqual(names, [
        'babel',
        'espree',
        'esprima',
        'acorn',
    ]);
    t.end();
});

test('MobileMenu: parser Settings button enabled when hasSettings returns true', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[1]);
    
    const buttons = [...container.querySelectorAll('.mobile-dropdown__menu button')];
    const settingsBtn = buttons.find(isTextContentIncludesSettings) as HTMLButtonElement | undefined;
    
    unmount();
    cleanup();
    
    t.notOk(settingsBtn && settingsBtn.disabled);
    t.end();
});

test('MobileMenu: Snippet New clears location hash', (t) => {
    globalThis.location.hash = '#/gist/abc';
    const {container, unmount} = renderMenu();
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    fireEvent.pointerUp(container.querySelector('[data-testid="new-trigger"]')!);
    
    const buttons = container.querySelectorAll('[data-testid="new-submenu"] button');
    const replacerBtn = [...buttons].find(isReplacerContains);
    
    fireEvent.click(replacerBtn!);
    const {hash} = globalThis.location;
    
    unmount();
    cleanup();
    
    t.equal(hash, '');
    t.end();
});

test('MobileMenu: Snippet New dispatches reset when no hash', (t) => {
    globalThis.location.hash = '';
    const {store, actions} = makeStore();
    const {container, unmount} = renderMenu(store);
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    fireEvent.pointerUp(container.querySelector('[data-testid="new-trigger"]')!);
    
    const buttons = container.querySelectorAll('[data-testid="new-submenu"] button');
    const replacerBtn = [...buttons].find(isReplacerContains);
    
    fireEvent.click(replacerBtn!);
    const action = actions.find(isResetContained);
    
    unmount();
    cleanup();
    
    t.ok(action);
    t.end();
});

test('MobileMenu: Snippet Share renders share svg icon', (t) => {
    const {container, unmount} = renderMenu();
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    const buttons = container.querySelectorAll('.mobile-dropdown__menu button');
    const shareBtn = [...buttons].find(isShareable);
    
    const svg = shareBtn && shareBtn.querySelector('svg');
    
    unmount();
    cleanup();
    
    t.ok(svg, 'share icon svg rendered');
    t.end();
});

test('MobileMenu: Snippet shows Fork when can fork and not save', (t) => {
    const {store} = makeStore({
        activeRevision: makeRevision({
            canSave: () => false,
        }),
    });
    
    const {container, unmount} = renderMenu(store);
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    const buttons = container.querySelectorAll('.mobile-dropdown__menu button');
    const forkBtn = [...buttons].find(isForkFound);
    
    t.ok(forkBtn);
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: Snippet Fork dispatches snippet/save payload=true', (t) => {
    const {store, actions} = makeStore({
        activeRevision: makeRevision({
            canSave: () => false,
        }),
    });
    
    const {container, unmount} = renderMenu(store);
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    const buttons = container.querySelectorAll('.mobile-dropdown__menu button');
    const forkBtn = [...buttons].find(isForkFound);
    
    fireEvent.click(forkBtn!);
    const action = actions.find(isTypeSnippetSave);
    
    unmount();
    cleanup();
    
    t.equal(action && action.payload, true);
    t.end();
});

test('MobileMenu: Snippet shows loader while saving', (t) => {
    const {store} = makeStore({
        saving: true,
    });
    
    const {container, unmount} = renderMenu(store);
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    const buttons = container.querySelectorAll('.mobile-dropdown__menu button');
    const saveBtn = [...buttons].find(isTextContainsSave);
    
    t.ok(saveBtn && saveBtn.querySelector('svg'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: Snippet save button disabled while saving', (t) => {
    const {store} = makeStore({
        saving: true,
    });
    
    const {container, unmount} = renderMenu(store);
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    const buttons = container.querySelectorAll('.mobile-dropdown__menu button');
    const saveBtn = [...buttons].find(isTextContainsSave) as HTMLButtonElement | undefined;
    
    t.ok(saveBtn && saveBtn.disabled);
    unmount();
    cleanup();
    t.end();
});

// ── Mutual exclusion ─────────────────────────────────────────
test('MobileMenu: opening Parser closes Snippet', (t) => {
    const {container, unmount} = renderMenu();
    const triggers = container.querySelectorAll('.mobile-dropdown__trigger');
    
    fireEvent.pointerUp(triggers[0]); // open Snippet
    fireEvent.pointerUp(triggers[1]);
    
    // open Parser
    t.equal(container.querySelectorAll('.mobile-dropdown__menu').length, 1);
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: opening Snippet closes Parser', (t) => {
    const {container, unmount} = renderMenu();
    const triggers = container.querySelectorAll('.mobile-dropdown__trigger');
    
    fireEvent.pointerUp(triggers[1]); // open Parser
    fireEvent.pointerUp(triggers[0]);
    
    // open Snippet
    t.equal(container.querySelectorAll('.mobile-dropdown__menu').length, 1);
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: active dropdown is the last one opened', (t) => {
    const {container, unmount} = renderMenu();
    const triggers = container.querySelectorAll('.mobile-dropdown__trigger');
    
    fireEvent.pointerUp(triggers[0]);
    fireEvent.pointerUp(triggers[1]);
    
    t.equal(triggers[1].getAttribute('aria-expanded'), 'true');
    unmount();
    cleanup();
    t.end();
});

// ── New template submenu ─────────────────────────────────────
test('MobileMenu: New trigger appears inside Snippet dropdown', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    
    t.ok(container.textContent && container.textContent.includes('New'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: New submenu opens on New trigger click', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    fireEvent.pointerUp(container.querySelector('[data-testid="new-trigger"]')!);
    
    t.ok(container.querySelector('[data-testid="new-submenu"]'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: New trigger shows submenu indicator', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    
    const trigger = container.querySelector('[data-testid="new-trigger"]');
    
    unmount();
    cleanup();
    
    t.ok(trigger && trigger.querySelector('svg'));
    t.end();
});

test('MobileMenu: New submenu has 13 items (13 categories)', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    fireEvent.pointerUp(container.querySelector('[data-testid="new-trigger"]')!);
    
    const buttons = container.querySelectorAll('[data-testid="new-submenu"] button');
    
    unmount();
    cleanup();
    
    t.equal(buttons.length, 13);
    t.end();
});

test('MobileMenu: New submenu contains Replacer item', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    fireEvent.pointerUp(container.querySelector('[data-testid="new-trigger"]')!);
    
    t.ok(container.textContent && container.textContent.includes('Replacer'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: New submenu contains Traverser item', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    fireEvent.pointerUp(container.querySelector('[data-testid="new-trigger"]')!);
    
    t.ok(container.textContent && container.textContent.includes('Traverser'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: picking Replacer dispatches reset with template', (t) => {
    const {store, actions} = makeStore();
    const {container, unmount} = renderMenu(store);
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    fireEvent.pointerUp(container.querySelector('[data-testid="new-trigger"]')!);
    const replacerBtn = [...container.querySelectorAll('[data-testid="new-submenu"] button')].find(isReplacerContains);
    
    fireEvent.click(replacerBtn!);
    const action = actions.find(isResetContained);
    
    unmount();
    cleanup();
    
    const payload = (action && action.payload || {}) as {
        template?: string;
    };
    
    t.match(payload.template || '', `Use 'if' instead of ternary`);
    t.end();
});

test('MobileMenu: New submenu contains Declarator item', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    fireEvent.pointerUp(container.querySelector('[data-testid="new-trigger"]')!);
    
    t.ok(container.textContent && container.textContent.includes('Declarator'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: New submenu contains JSON item', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    fireEvent.pointerUp(container.querySelector('[data-testid="new-trigger"]')!);
    
    t.ok(container.textContent && container.textContent.includes('JSON'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: New submenu contains Ignore item', (t) => {
    const {container, unmount} = renderMenu();
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    fireEvent.pointerUp(container.querySelector('[data-testid="new-trigger"]')!);
    
    t.ok(container.textContent && container.textContent.includes('Ignore'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: picking JSON dispatches reset with __json template', (t) => {
    const {store, actions} = makeStore();
    const {container, unmount} = renderMenu(store);
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    fireEvent.pointerUp(container.querySelector('[data-testid="new-trigger"]')!);
    const jsonBtn = [...container.querySelectorAll('[data-testid="new-submenu"] button')].find(isJSONButton);
    
    fireEvent.click(jsonBtn!);
    const action = actions.find(isResetContained);
    
    unmount();
    cleanup();
    
    const payload = action && action.payload as {
        template?: string;
    };
    
    t.ok(payload && payload.template && payload.template.includes('__json'));
    t.end();
});

test('MobileMenu: clicking New trigger keeps submenu open', (t) => {
    const {container, unmount} = renderMenu();
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    fireEvent.pointerUp(container.querySelector('[data-testid="new-trigger"]')!);
    fireEvent.click(container.querySelector('[data-testid="new-trigger"]')!);
    
    t.ok(container.querySelector('[data-testid="new-submenu"]'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: second tap on New collapses submenu back to Snippet', (t) => {
    const {container, unmount} = renderMenu();
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    fireEvent.pointerUp(container.querySelector('[data-testid="new-trigger"]')!);
    fireEvent.pointerUp(container.querySelector('[data-testid="new-trigger"]')!);
    
    t.notOk(container.querySelector('[data-testid="new-submenu"]'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: picking Replacer closes the menus', (t) => {
    globalThis.location.hash = '';
    const {container, unmount} = renderMenu();
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    fireEvent.pointerUp(container.querySelector('[data-testid="new-trigger"]')!);
    const replacerBtn = [...container.querySelectorAll('[data-testid="new-submenu"] button')].find(isReplacerContains);
    
    fireEvent.click(replacerBtn!);
    
    t.notOk(container.querySelector('[data-testid="new-submenu"]'));
    unmount();
    cleanup();
    t.end();
});

test('MobileMenu: new-trigger inside menu is left-aligned', (t) => {
    loadCss('mobile.css');
    const {container, unmount} = renderMenu();
    
    fireEvent.pointerUp(container.querySelectorAll('.mobile-dropdown__trigger')[0]);
    
    const trigger = container.querySelector('[data-testid="new-trigger"]') as HTMLElement;
    const {justifyContent} = getComputedStyle(trigger);
    
    unmount();
    cleanup();
    
    t.equal(justifyContent, 'flex-start');
    t.end();
});

test('MobileMenu: top-level trigger stays centered', (t) => {
    loadCss('mobile.css');
    const {container, unmount} = renderMenu();
    
    const trigger = container.querySelectorAll('.mobile-dropdown__trigger')[0] as HTMLElement;
    const {justifyContent} = getComputedStyle(trigger);
    
    unmount();
    cleanup();
    
    t.equal(justifyContent, 'center');
    t.end();
});

const touchActionRules = () => {
    const source = readFileSync(new URL('../../css/mobile.css', import.meta.url), 'utf8');
    
    return source
        .split('\n')
        .filter(isTouchActionPan);
};

test('mobile.css: editor keeps pinch zoom while panning', (t) => {
    const blocked = touchActionRules().filter(isPinchZoomExcluded);
    
    t.deepEqual(blocked, []);
    t.end();
});

test('mobile.css: editor pans horizontally, a long line or error message scrolls', (t) => {
    const blocked = touchActionRules().filter(isNotPanX);
    
    t.deepEqual(blocked, []);
    t.end();
});

// ── Theme ──────────────────────────────────────────────────
test('MobileMenu: theme button toggles data-theme attribute', (t) => {
    if (globalThis.localStorage)
        globalThis.localStorage.clear();
    
    const {container, unmount} = renderMenu();
    const btn = container.querySelector('.mobile-menu__theme')!;
    
    fireEvent.click(btn);
    const theme = document.documentElement.getAttribute('data-theme');
    
    unmount();
    cleanup();
    
    t.equal(theme, 'dark');
    t.end();
});

test('MobileMenu: theme button toggles back to light', (t) => {
    if (globalThis.localStorage)
        globalThis.localStorage.clear();
    
    const {container, unmount} = renderMenu();
    const btn = container.querySelector('.mobile-menu__theme')!;
    
    fireEvent.click(btn);
    fireEvent.click(btn);
    
    const theme = document.documentElement.getAttribute('data-theme');
    
    unmount();
    cleanup();
    
    t.equal(theme, 'light');
    t.end();
});
