import {
    type Page,
    type Locator,
    expect,
} from '@playwright/test';

export const EDITOR_SOURCE = 'editor-source';
export const EDITOR_TRANSFORM = 'editor-transform';
export const EDITOR_CODE = 'editor-code';

type EditorName = typeof EDITOR_SOURCE | typeof EDITOR_TRANSFORM | typeof EDITOR_CODE;

interface EditorHandle {
    write(text: string): Promise<void>;
    press(key: string): Promise<void>;
    read(): Promise<string>;
    locator: Locator;
}

export function createPutoutEditor(page: Page) {
    async function get(name: EditorName): Promise<EditorHandle> {
        const locator = page
            .getByTestId(name)
            .locator('.cm-content');
        
        return {
            locator,
            async write(text: string) {
                await locator.click();
                await locator.focus();
                
                // `selectText()`, not `ControlOrMeta+a`: vim binds `Ctrl-a` to `incrementNumber`.
                await locator.selectText();
                await page.keyboard.insertText(text);
            },
            async press(key: string) {
                await page.keyboard.press(key);
            },
            async read() {
                const text = await locator.innerText();
                
                // CodeMirror renders lines as separate block-level elements, and
                // under heavy load (CPU-throttled CI runners) its viewport can
                // transiently hold extra empty line elements that aren't part of
                // the actual document model. `innerText()` turns each one into a
                // trailing "\n" that `textContent` (and the app's own parser)
                // never sees. Trim only the trailing ones: real content never
                // depends on trailing blank lines, and nothing here strips
                // meaningful indentation or blank lines in the middle of a read.
                return text.replace(/\n+$/, '');
            },
        };
    }
    
    async function goto() {
        await page.goto('/');
        await expect(
            page
                .getByRole('textbox')
                .first(),
        ).toBeVisible();
    }
    
    return {
        get,
        goto,
    };
}
