import {readFile} from 'node:fs/promises';
import {test} from 'supertape';

const readCss = (name: string) => readFile(new URL(name, import.meta.url), 'utf8');
const stripComments = (css: string) => css.replaceAll(/\/\*[\s\S]*?\*\//g, '');

/**
 * iOS Safari zooms the page when a text field with a font under 16px gets the
 * focus. The fix is a `font-size` of at least 16px on a coarse pointer: a
 * desktop keeps the denser size. Read the bodies of every
 * `@media (pointer: coarse)` block, with the braces matched.
 */
const coarseBlocks = (css: string): string[] => {
    const blocks: string[] = [];
    const start = /@media\s*\(pointer:\s*coarse\)\s*\{/g;
    
    for (const {index, 0: head} of css.matchAll(start)) {
        const from = index + head.length;
        let depth = 1;
        let at = from;
        
        while (depth && at < css.length) {
            const char = css[at++];
            
            if (char === '{')
                depth++;
            
            if (char === '}')
                depth--;
        }
        
        blocks.push(css.slice(from, at - 1));
    }
    
    return blocks;
};

const coarseFontSize = (css: string, selector: string): number => {
    const sizes: number[] = [];
    
    for (const block of coarseBlocks(stripComments(css))) {
        for (const rule of block.split('}')) {
            const [selectors, body] = rule.split('{');
            
            if (!body || !selectors.split(',').map((item) => item.trim()).includes(selector))
                continue;
            
            const [, size] = /(?:^|[;\s])font-size:\s*(\d+(?:\.\d+)?)px/.exec(body) || [];
            
            if (size)
                sizes.push(Number(size));
        }
    }
    
    return sizes.length ? Math.min(...sizes) : 0;
};

const SELECTORS: [
    string,
    string,
][] = [
    ['chat.css', '.input__box .cm-editor'],
    ['chat.css', '.input__box .cm-content'],
    ['chat.css', '.input__box--empty[data-placeholder]::before'],
    ['../components/AstTree.css', '.ast-search__input'],
];

for (const [file, selector] of SELECTORS) {
    test(`chat: css: ${selector}: font-size is 16px or more on a coarse pointer, so iOS does not zoom`, async (t) => {
        const css = await readCss(file);
        const size = coarseFontSize(css, selector);
        
        t.ok(size >= 16, `${selector} has ${size}px under (pointer: coarse)`);
        t.end();
    });
}
