import {createTest} from '@putout/test';
import * as declare from '@putout/plugin-declare';
import * as esm from '@putout/plugin-esm';
import * as putoutEditor from '../lib/index.js';

const test = createTest(import.meta.url, {
    plugins: [
        ['putout-editor', putoutEditor],
        ['declare', declare],
        ['esm', esm],
    ],
});

test('putout: plugin: putout-editor: check-comment-length: does not crash on null comments after declare', (t) => {
    t.transform('check-comment-length-null-comments');
    t.end();
});
