import {montag} from 'montag';
import {
    createPutoutEditor,
    EDITOR_SOURCE,
    EDITOR_TRANSFORM,
} from '#e2e/desktop';
import {
    test,
    expect,
    type BrowserContext,
    type Page,
} from './test.ts';

const isGreaterThanFourMatchesClosingBrace = (line: string, idx: number) => idx > 4 && line.trim() === '}';
const isNotEmpty = (line: string) => line.trim().length > 0;

test('renders the editor application', async ({page}) => {
    await expect(page.getByTestId('toolbar')).toBeVisible();
});

test('renders Putout Editor title', async ({page}) => {
    await expect(page.getByRole('heading', {
        name: '🐊Putout Editor',
    })).toBeVisible();
});

test('mobile menu is hidden on desktop', async ({page}) => {
    await expect(page.locator('#MobileMenu')).toBeHidden();
});

test('source editor renders', async ({page}) => {
    await expect(
        page
            .getByTestId('editor-source')
            .getByRole('textbox'),
    ).toBeVisible();
});

test('AST output renders', async ({page}) => {
    await expect(page.getByTestId('ast-output')).toBeVisible();
});

test('AST view controls render', async ({page}) => {
    await expect(page.getByRole('button', {
        name: /tree/i,
    })).toBeVisible();
    await expect(page.getByRole('button', {
        name: /json/i,
    })).toBeVisible();
});

test('desktop parser menu opens and changes parser', async ({page}) => {
    await expect(
        page
            .getByTestId('toolbar')
            .getByText('acorn', {
                exact: true,
            }),
    ).toBeHidden();
    await page
        .getByTestId('toolbar')
        .getByText('babel', {
            exact: true,
        })
        .first()
        .click();
    await expect(page.getByRole('button', {
        name: /acorn/i,
    })).toBeVisible();
    await page
        .getByRole('button', {
            name: /acorn/i,
        })
        .click();
    await expect(
        page
            .getByTestId('toolbar')
            .getByText('acorn', {
                exact: true,
            })
            .first(),
    ).toBeVisible();
});

test('vim mode works after switching keymap away and back', async ({page}) => {
    const editor = createPutoutEditor(page);
    
    // switch keymap by opening the dropdown and selecting an option
    const keymap = page.getByTestId('keymap');
    
    await keymap
        .getByRole('button')
        .first()
        .click();
    await page
        .getByTestId('default')
        .click();
    
    await keymap
        .getByRole('button')
        .first()
        .click();
    await page
        .getByTestId('vim')
        .click();
    
    await page
        .getByTestId('editor-source')
        .locator('.cm-content')
        .click();
    
    const {
        write,
        press,
        read,
    } = await editor.get('editor-source');
    
    // replace the whole buffer with known content
    await press('i');
    await write('hello');
    await press('Escape');
    
    // let the 200ms `onContentChange` debounce (see Editor.tsx) settle before
    
    // issuing more edits, otherwise the delayed sync of `value` back into the
    
    // editor can race with the 'x' below and leave stray blank lines.
    await page.waitForTimeout(200);
    
    // vim-only check: 'x' deletes the char under the cursor in
    
    // normal mode ('o'), while a non-vim keymap would insert 'x'
    await press('x');
    
    const result = await read();
    
    expect(result).toBe('hell');
});

test('vim mode preserves indent after consecutive Enter presses', async ({page}) => {
    const editor = createPutoutEditor(page);
    
    await page
        .getByTestId('editor-source')
        .locator('.cm-content')
        .click();
    const {
        write,
        press,
        read,
    } = await editor.get('editor-source');
    
    await write('    hello');
    
    // `write()` re-clicks the editor, which puts vim back in normal mode
    await press('i');
    await press('Enter');
    await press('Enter');
    await page.keyboard.insertText('X');
    await press('Escape');
    
    const result = await read();
    expect(result).toContain('  X');
});

test('vim paste preserves yanked line indentation', async ({page}) => {
    const editor = createPutoutEditor(page);
    
    await page
        .getByTestId('editor-source')
        .locator('.cm-content')
        .click();
    const {
        write,
        press,
        read,
    } = await editor.get('editor-source');
    
    await write('for (const [index, element] of elements.entries()) {\n    if (compare(element, "heading(2, \\"Rules\\")")) {\n        rules.push(element);\n    }\n}');
    await press('Escape');
    
    await press('4');
    await press('g');
    await press('g');
    await press('0');
    await press('v');
    await press('k');
    await press('k');
    await press('y');
    await press('p');
    
    const lines = (await read()).split('\n');
    const closingBraceLine = lines.find(isGreaterThanFourMatchesClosingBrace);
    
    expect(closingBraceLine).toBe('    }');
});
const CONTENT = montag`
    export const report = () => \`Use 'if condition' instead of 'ternary expression'\`;
    export const replace = () => ({
        '__a ? __b : __c': 'if (__a) __b; else __c;',
    });
`;

test('vim paste below preserves pasted block indentation', async ({page}) => {
    const editor = createPutoutEditor(page);
    
    await page
        .getByTestId('editor-source')
        .locator('.cm-content')
        .click();
    const {
        write,
        press,
        read,
    } = await editor.get('editor-source');
    
    await press('Escape');
    await press('i');
    await write(CONTENT);
    await press('Escape');
    
    // 2 V jj y jj p - yank replace block (lines 2-4), paste below its closing line
    await press('2');
    await press('g');
    await press('g');
    await press('V');
    await press('j');
    await press('j');
    await press('y');
    await press('j');
    await press('j');
    await press('p');
    
    const result = await read();
    const lines = result
        .split('\n')
        .filter(isNotEmpty);
    
    // CONTENT has 4 lines. We yank lines 2-4 (the replace block) and paste below.
    // Result: line 1 + lines 2-4 (original) + lines 2-4 (pasted) = 7 lines
    const expected = [
        lines[0],
        // export const report...
        lines[1],
        // export const replace = () => ({
        lines[2],
        // '__a ? __b : __c':...
        lines[3],
        // }); (original)
        lines[4],
        // export const replace = () => ({ (pasted)
        lines[5],
        // '__a ? __b : __c':... (pasted)
        lines[6], // }); (pasted)
    ].join('\n');
    
    expect(result).toBe(expected);
});

test('Tab key indents in editor-source', async ({page}) => {
    const editor = createPutoutEditor(page);
    await editor.goto();
    const {
        write,
        press,
        read,
    } = await editor.get(EDITOR_SOURCE);
    
    await write('const x = 1;');
    
    // `write()` re-clicks the editor, which puts vim back in normal mode
    await press('i');
    await press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.insertText('const y = 2;');
    await press('Escape');
    
    expect(await read()).toContain('    const y = 2;');
});

test('Tab key indents in editor-transform', async ({page}) => {
    const editor = createPutoutEditor(page);
    await editor.goto();
    const {
        write,
        press,
        read,
    } = await editor.get(EDITOR_TRANSFORM);
    
    await write('export const replace = () => ({');
    
    // `write()` re-clicks the editor, which puts vim back in normal mode
    await press('i');
    await press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.insertText(`'__a': '__b',`);
    await press('Escape');
    
    expect(await read()).toContain(`    '__a': '__b',`);
});

const PASTED_CODE = 'const PASTED_CODE = 2;';
const SOURCE_CODE = 'const SOURCE_MUST_SURVIVE = 1;';

const fillClipboard = async (page: Page, context: BrowserContext) => {
    await context.grantPermissions([
        'clipboard-read',
        'clipboard-write',
    ]);
    await page.evaluate((text) => navigator.clipboard.writeText(text), PASTED_CODE);
};

test('paste in editor-transform leaves editor-source untouched', async ({page, context}) => {
    await fillClipboard(page, context);
    
    const editor = createPutoutEditor(page);
    const {read} = await editor.get(EDITOR_SOURCE);
    
    await (await editor.get(EDITOR_SOURCE)).write(SOURCE_CODE);
    await (await editor.get(EDITOR_TRANSFORM)).write('export const replace = () => ({});');
    
    // Focus the transform editor and paste there
    await (await editor.get(EDITOR_TRANSFORM)).press('i');
    await page.keyboard.press('ControlOrMeta+v');
    await page.waitForTimeout(200);
    
    const result = await read();
    
    expect(result).toContain(SOURCE_CODE);
});

test('paste in editor-transform inserts the clipboard text there', async ({page, context}) => {
    await fillClipboard(page, context);
    
    const {
        write,
        press,
        read,
    } = await createPutoutEditor(page).get(EDITOR_TRANSFORM);
    
    await write('export const replace = () => ({});');
    await press('i');
    await page.keyboard.press('ControlOrMeta+v');
    await page.waitForTimeout(200);
    
    const result = await read();
    
    expect(result).toContain(PASTED_CODE);
});

test('paste in editor-source inserts at the cursor instead of replacing', async ({page, context}) => {
    await fillClipboard(page, context);
    
    const {
        write,
        press,
        read,
    } = await createPutoutEditor(page).get(EDITOR_SOURCE);
    
    await write(SOURCE_CODE);
    await press('i');
    await page.keyboard.press('ControlOrMeta+v');
    await page.waitForTimeout(200);
    
    const result = await read();
    
    expect(result).toContain(SOURCE_CODE);
});

test('paste outside an editor still loads the clipboard as source', async ({page, context}) => {
    await fillClipboard(page, context);
    
    const editor = createPutoutEditor(page);
    const {write, read} = await editor.get(EDITOR_SOURCE);
    
    await write(SOURCE_CODE);
    
    // Focus the app chrome, not a text field
    await page
        .getByRole('heading', {
            name: '🐊Putout Editor',
        })
        .click();
    await page.keyboard.press('ControlOrMeta+v');
    await page.waitForTimeout(200);
    
    const result = await read();
    
    expect(result).toContain(PASTED_CODE);
});

test('vim visual block: Ctrl+V jj x removes first char of each selected line', async ({page}) => {
    const editor = createPutoutEditor(page);
    
    await page
        .getByTestId('editor-source')
        .locator('.cm-content')
        .click();
    
    const {
        write,
        press,
        read,
    } = await editor.get(EDITOR_SOURCE);
    
    // write() clicks the editor, dropping vim to normal mode
    await write('abc\ndef\nghi');
    await press('Escape');
    
    // go to first line, first column
    await press('g');
    await press('g');
    await press('0');
    
    // Visual block mode. `Control+v`, not `Control+V`: vim maps `<C-v>`, and `'V'` matches nothing.
    await page.keyboard.press('Control+v');
    await page.waitForTimeout(100);
    
    // extend selection down 2 lines
    await press('j');
    await press('j');
    
    // delete the selected column (first char of each line)
    await press('x');
    
    const result = await read();
    const expected = 'bc\nef\nhi';
    
    expect(result).toBe(expected);
});
