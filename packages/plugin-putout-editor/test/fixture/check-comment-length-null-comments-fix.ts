import {test} from 'supertape';
import type {LearnNode} from './types.ts';

const not = (fn) => (...a) => !fn(...a);

const isLeaf = (node: LearnNode) => !node.children;
const all: LearnNode[] = [];
const containers = all.filter(not(isLeaf));

test('x', (t) => {
    t.ok(containers);
    t.end();
});
