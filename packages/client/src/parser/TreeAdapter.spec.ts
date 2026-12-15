import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {
    ignoreKeysFilter,
    locationInformationFilter,
    functionFilter,
    emptyKeysFilter,
    typeKeysFilter,
    treeAdapterFromParseResult,
} from './TreeAdapter.ts';

const isKeyPresent = (f: {
    key?: string;
}) => Boolean(f.key);

const isUndefined = (a: unknown): a is undefined => typeof a === 'undefined';

const noop = () => {};

test('TreeAdapter: ignoreKeysFilter: filters key in set', (t) => {
    const filter = ignoreKeysFilter(new Set([
        'start',
        'end',
    ]));
    
    t.ok(filter.test && filter.test(null, 'start'));
    t.end();
});

test('TreeAdapter: ignoreKeysFilter: passes key not in set', (t) => {
    const filter = ignoreKeysFilter(new Set(['start']));
    
    t.notOk(filter.test && filter.test(null, 'type'));
    t.end();
});

test('TreeAdapter: ignoreKeysFilter: empty set passes everything', (t) => {
    const filter = ignoreKeysFilter();
    
    t.notOk(filter.test && filter.test(null, 'anything'));
    t.end();
});

test('TreeAdapter: functionFilter: filters function values', (t) => {
    const filter = functionFilter();
    
    t.ok(filter.test && filter.test(noop, 'fn'));
    t.end();
});

test('TreeAdapter: functionFilter: passes non-function values', (t) => {
    const filter = functionFilter();
    
    t.notOk(filter.test && filter.test('string', 'key'));
    t.end();
});

test('TreeAdapter: functionFilter: key is hideFunctions', (t) => {
    t.equal(functionFilter().key, 'hideFunctions');
    t.end();
});

test('TreeAdapter: emptyKeysFilter: filters null', (t) => {
    const {test: matches} = emptyKeysFilter();
    
    t.ok(matches && matches(null, 'k'));
    t.end();
});

test('TreeAdapter: emptyKeysFilter: filters undefined', (t) => {
    const {test: matches} = emptyKeysFilter();
    
    t.ok(matches && matches(undefined, 'k'));
    t.end();
});

test('TreeAdapter: emptyKeysFilter: passes non-empty value', (t) => {
    const {test: matches} = emptyKeysFilter();
    
    t.notOk(matches && matches(0, 'k'));
    t.end();
});

test('TreeAdapter: locationInformationFilter: key is hideLocationData', (t) => {
    t.equal(locationInformationFilter(new Set()).key, 'hideLocationData');
    t.end();
});

test('TreeAdapter: typeKeysFilter: key is hideTypeKeys', (t) => {
    t.equal(typeKeysFilter(new Set()).key, 'hideTypeKeys');
    t.end();
});

test('TreeAdapter: ignoreKeysFilter: label is passed through', (t) => {
    const filter = ignoreKeysFilter(new Set(), 'hideSomething', 'Hide something');
    
    t.equal(filter.label, 'Hide something');
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: creates default adapter', (t) => {
    const result = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    t.ok(result);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: getRange returns null for non-object', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    const result = adapter.getRange(null);
    
    t.notOk(result);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: getRange node.range', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    const result = adapter.getRange({
        range: [0, 10],
    });
    
    const expected = [0, 10];
    
    t.deepEqual(result, expected);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: getRange start/end', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    const result = adapter.getRange({
        start: 1,
        end: 5,
    });
    
    const expected = [1, 5];
    
    t.deepEqual(result, expected);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: getRange from node.start/node.end', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    const node = {
        type: 'ArrayExpression',
        start: 0,
        end: 5,
    };
    
    const result = adapter.getRange(node);
    const expected = [0, 5];
    
    t.deepEqual(result, expected);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: isInRange outside returns false', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    t.notOk(adapter.isInRange({range: [5, 10]}, 3));
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: isInRange inside returns true', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    t.ok(adapter.isInRange({range: [0, 10]}, 5));
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: isInRange no range returns false', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    t.notOk(adapter.isInRange(null, 5));
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: opensByDefault Program', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    t.ok(adapter.opensByDefault({type: 'Program'}, 'body'));
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: opensByDefault body key', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    t.ok(adapter.opensByDefault({}, 'body'));
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: opensByDefault false', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    t.notOk(adapter.opensByDefault({type: 'Literal'}, 'value'));
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: isArray true', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    const result = adapter.isArray([]);
    
    t.ok(result);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: isObject false for null', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    const result = adapter.isObject(null);
    
    t.notOk(result);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: walkNode yields properties', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    const results = [...adapter.walkNode({
        type: 'Literal',
        value: 1,
    })];
    
    t.equal(results.length, 2);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: walkNode filters functions', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {
        hideFunctions: true,
    });
    
    const results = [...adapter.walkNode({
        type: 'Literal',
        fn: noop,
        value: 1,
    })];
    
    t.equal(results.length, 2);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: walkNode filters empty', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {
        hideEmptyKeys: true,
    });
    
    const results = [...adapter.walkNode({
        type: 'Literal',
        value: null,
        extra: 1,
    })];
    
    t.equal(results.length, 2);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: walkNode filters location', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {
        hideLocationData: true,
    });
    
    const results = [...adapter.walkNode({
        type: 'Literal',
        range: [0, 5],
        value: 1,
    })];
    
    t.equal(results.length, 2);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: getRange null no range', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    const result = adapter.getRange({
        type: 'Literal',
        value: 1,
    });
    
    t.notOk(result);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: getRange caches result', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    const node = {
        range: [0, 10],
    };
    
    const result = adapter.getRange(node);
    const expected = adapter.getRange(node);
    
    t.deepEqual(result, expected);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: getConfigurableFilters', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    t.ok(adapter.getConfigurableFilters().length > 0);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: getNodeName returns node type for estree', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    const result = adapter.getNodeName({
        type: 'Literal',
    });
    
    t.equal(result, 'Literal');
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: isObject returns true for plain object', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    const result = adapter.isObject({});
    
    t.ok(result);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: getRange derives range from children', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'default',
            options: {
                nodeToRange(node) {
                    const n = node as Record<string, unknown>;
                    
                    if (n.range)
                        return n.range as [
                            number,
                            number,
                        ];
                    
                    return null;
                },
                *walkNode(node) {
                    const n = node as Record<string, unknown>;
                    
                    if (n.children)
                        for (const child of n.children as unknown[]) {
                            yield ({
                                value: child,
                                key: 'child',
                                computed: false,
                            } as const);
                        }
                },
                nodeToName(node) {
                    const n = node as Record<string, unknown>;
                    return (n.type as string) || 'Node';
                },
            },
        },
    }, {});
    
    const node = {
        children: [{
            range: [0, 5],
        }, {
            range: [8, 10],
        }],
    } as const;
    
    const result = adapter.getRange(node);
    const expected = [0, 10];
    
    t.deepEqual(result, expected);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: isInRange returns true when position inside range', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    t.ok(adapter.isInRange({range: [0, 10]}, 5));
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: isInRange with null range returns false', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    t.notOk(adapter.isInRange({type: 'Literal'}, 5));
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: getConfigurableFilters filters out filters without key', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    const filters = adapter.getConfigurableFilters();
    const result = filters.every(isKeyPresent);
    
    t.ok(result);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: createTreeAdapter with unknown type throws', async (t) => {
    const [error] = await tryToCatch(treeAdapterFromParseResult, {
        treeAdapter: {
            type: 'unknown',
            options: {},
        },
    }, {});
    
    t.ok(error, 'Unknown tree adapter type');
    t.end();
});

test('TreeAdapter: getRange returns cached result on second call without recompute', (t) => {
    let calls = 0;
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'default',
            options: {
                nodeToRange(node: unknown) {
                    calls++;
                    const target = node as {
                        range?: [
                            number,
                            number,
                        ];
                    };
                    
                    if (target.range)
                        return target.range;
                    
                    return null;
                },
                *walkNode() {},
                nodeToName: () => 'Node',
            },
        },
    }, {});
    
    const node = {
        range: [0, 5],
    };
    
    const first = adapter.getRange(node);
    const second = adapter.getRange(node);
    const result = [first, second, calls];
    const expected = [[0, 5], [0, 5], 1];
    
    t.deepEqual(result, expected);
    t.end();
});

test('TreeAdapter: walkNode returns empty when adapter has no filters', async (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'default',
            options: {
                nodeToName: () => 'Node',
                nodeToRange: () => null,
                walkNode: function*() {
                    yield {
                        value: 1,
                        key: 'child',
                        computed: false,
                    };
                },
            },
        },
    }, {});
    
    const [error, results] = await tryToCatch(() => [
        ...adapter.walkNode({
            type: 'Program',
        }),
    ]);
    
    const result = [error, results];
    
    const expected = [
        null,
        [{
            value: 1,
            key: 'child',
            computed: false,
        }],
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('TreeAdapter: getRange with cached range returns cached', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'estree',
            options: {},
        },
    }, {});
    
    const node = {
        range: [1, 5],
    };
    
    const first = adapter.getRange(node);
    const second = adapter.getRange(node);
    
    t.deepEqual(first, second);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: opensByDefault with default type returns false', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'default',
            options: {},
        },
    }, {});
    
    t.notOk(adapter.opensByDefault({}, 'any'));
    t.end();
});

test('TreeAdapter: getConfigurableFilters with default adapter returns empty array', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'default',
            options: {
                nodeToName: () => 'Node',
                walkNode: function*() {},
            },
        },
    }, {});
    
    const result: unknown[] = adapter.getConfigurableFilters();
    const expected: unknown[] = [];
    
    t.deepEqual(result, expected);
    t.end();
});

test('TreeAdapter: getRange with default adapter returns null', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'default',
            options: {
                nodeToName: () => 'Node',
                walkNode: function*() {},
            },
        },
    }, {});
    
    const result = adapter.getRange({
        type: 'Literal',
        value: 1,
    });
    
    t.notOk(result);
    t.end();
});

test('TreeAdapter: default adapter throws on nodeToName', async (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'default',
            options: {},
        },
    }, {});
    
    const [error] = await tryToCatch(() => adapter.getNodeName({}));
    
    t.match(error!.message, 'nodeToName must be passed');
    t.end();
});

test('TreeAdapter: default adapter throws on walkNode', async (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'default',
            options: {},
        },
    }, {});
    
    const [error] = await tryToCatch(() => [
        ...adapter.walkNode({}),
    ]);
    
    t.match(error!.message, 'walkNode must be passed');
    t.end();
});

test('TreeAdapter: getRange handles null nodeToRange and no children', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'default',
            options: {
                nodeToRange: () => null,
                nodeToName: () => 'Node',
                walkNode: function*() {},
            },
        },
    }, {});
    
    const result = adapter.getRange({
        some: 'node',
    });
    
    t.notOk(result);
    t.end();
});

test('TreeAdapter: getRange from children fails when first child has no range', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'default',
            options: {
                nodeToRange(node) {
                    const n = node as Record<string, unknown>;
                    
                    if (n.range)
                        return n.range as [
                            number,
                            number,
                        ];
                    
                    return null;
                },
                *walkNode(node) {
                    const n = node as Record<string, unknown>;
                    
                    if (n.children)
                        for (const child of n.children as unknown[]) {
                            yield ({
                                value: child,
                                key: 'child',
                                computed: false,
                            } as const);
                        }
                },
                nodeToName(node) {
                    const n = node as Record<string, unknown>;
                    return (n.type as string) || 'Node';
                },
            },
        },
    }, {});
    
    const node = {
        children: [{
            noRange: true,
        }, {
            range: [8, 10],
        }],
    } as const;
    
    const result = adapter.getRange(node);
    
    // rangeFirst is falsy since first child has no range
    t.notOk(result);
    t.end();
});

test('TreeAdapter: getRange from children fails when last child has no range', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: {
            type: 'default',
            options: {
                nodeToRange(node) {
                    const n = node as Record<string, unknown>;
                    
                    if (n.range)
                        return n.range as [
                            number,
                            number,
                        ];
                    
                    return null;
                },
                *walkNode(node) {
                    const n = node as Record<string, unknown>;
                    
                    if (n.children)
                        for (const child of n.children as unknown[]) {
                            yield ({
                                value: child,
                                key: 'child',
                                computed: false,
                            } as const);
                        }
                },
                nodeToName(node) {
                    const n = node as Record<string, unknown>;
                    return (n.type as string) || 'Node';
                },
            },
        },
    }, {});
    
    const node = {
        children: [{
            range: [0, 5],
        }, {
            noRange: true,
        }],
    } as const;
    
    const result = adapter.getRange(node);
    
    // rangeLast is falsy since last child has no range
    t.notOk(result);
    t.end();
});

test('TreeAdapter: typeKeysFilter with keys set returns key is hideTypeKeys', (t) => {
    const filter = typeKeysFilter(new Set([
        'type',
        'kind',
    ]));
    
    t.equal(filter.key, 'hideTypeKeys');
    t.end();
});

test('TreeAdapter: typeKeysFilter with keys set filters matching keys', (t) => {
    const filter = typeKeysFilter(new Set([
        'type',
        'kind',
    ]));
    
    t.ok(filter.test && filter.test(null, 'type'));
    t.end();
});

test('TreeAdapter: typeKeysFilter does not filter non-matching keys', (t) => {
    const filter = typeKeysFilter(new Set([
        'type',
        'kind',
    ]));
    
    t.notOk(filter.test && filter.test(null, 'value'));
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: handles null treeAdapter', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: null,
    }, {});
    
    t.ok(adapter);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: walkNode does not throw for null treeAdapter', async (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: null,
    }, {});
    
    const [error] = await tryToCatch(() => {
        const results = [...adapter.walkNode({
            type: 'Program',
            body: [],
        })];
        
        return results;
    });
    
    t.notOk(error);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: walkNode returns empty for null treeAdapter', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: null,
    }, {});
    
    const results = [...adapter.walkNode({
        type: 'Program',
        body: [],
    })];
    
    t.equal(results.length, 0);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: getRange returns null for null treeAdapter', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: null,
    }, {});
    
    const result = adapter.getRange({
        type: 'Program',
    });
    
    t.notOk(result);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: opensByDefault returns false for null treeAdapter', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: null,
    }, {});
    
    const result = adapter.opensByDefault({
        type: 'Program',
    }, 'key');
    
    t.notOk(result);
    t.end();
});

test('TreeAdapter: treeAdapterFromParseResult: getNodeName returns null for null treeAdapter', (t) => {
    const adapter = treeAdapterFromParseResult({
        treeAdapter: null,
    }, {});
    
    const result = adapter.getNodeName({
        type: 'Program',
    });
    
    t.notOk(result);
    t.end();
});

const makeBabelLikeAdapter = () => treeAdapterFromParseResult({
    treeAdapter: {
        type: 'default',
        options: {
            openByDefault: () => false,
            nodeToRange(node) {
                const n = node as Record<string, unknown>;
                
                if (!isUndefined(n.start))
                    return [n.start as number, n.end as number];
            },
            nodeToName: (node) => ((node as Record<string, unknown>).type as string),
            walkNode: function*(node) {
                for (const prop in node as object)
                    yield {
                        value: (node as Record<string, unknown>)[prop],
                        key: prop,
                    };
            },
        },
    },
}, {});

test('TreeAdapter: getRange returns null when nodeToRange returns object positions', (t) => {
    const adapter = makeBabelLikeAdapter();
    
    const loc = {
        start: {
            line: 1,
            column: 0,
            index: 0,
        },
        end: {
            line: 1,
            column: 12,
            index: 12,
        },
    };
    
    const result = adapter.getRange(loc);
    
    t.notOk(result);
    t.end();
});

test('TreeAdapter: getRange returns null when children-derived range has non-number entries', (t) => {
    const adapter = makeBabelLikeAdapter();
    
    const parent = {
        a: {
            start: {
                line: 1,
            },
            end: {
                line: 2,
            },
        },
        b: {
            start: {
                line: 3,
            },
            end: {
                line: 4,
            },
        },
    };
    
    const result = adapter.getRange(parent);
    
    t.notOk(result);
    t.end();
});

test('TreeAdapter: getRange returns null when range has NaN offset', (t) => {
    const adapter = makeBabelLikeAdapter();
    
    const result = adapter.getRange({
        start: NaN,
        end: 5,
    });
    
    t.notOk(result);
    t.end();
});

test('TreeAdapter: getRange returns null when range has Infinity offset', (t) => {
    const adapter = makeBabelLikeAdapter();
    
    const result = adapter.getRange({
        start: 0,
        end: Infinity,
    });
    
    t.notOk(result);
    t.end();
});

test('TreeAdapter: getRange returns null when range has negative offset', (t) => {
    const adapter = makeBabelLikeAdapter();
    
    const result = adapter.getRange({
        start: -1,
        end: 5,
    });
    
    t.notOk(result);
    t.end();
});

test('TreeAdapter: getRange returns null when range has string offsets', (t) => {
    const adapter = makeBabelLikeAdapter();
    
    const result = adapter.getRange({
        start: '0',
        end: '5',
    });
    
    t.notOk(result);
    t.end();
});

test('TreeAdapter: getRange returns null when children-derived range has NaN offset', (t) => {
    const adapter = makeBabelLikeAdapter();
    
    const parent = {
        a: {
            start: NaN,
            end: 2,
        },
        b: {
            start: 3,
            end: 4,
        },
    };
    
    const result = adapter.getRange(parent);
    
    t.notOk(result);
    t.end();
});

test('TreeAdapter: getRange returns numeric range when positions are numbers', (t) => {
    const adapter = makeBabelLikeAdapter();
    
    const result = adapter.getRange({
        type: 'Identifier',
        start: 6,
        end: 7,
    });
    
    const expected = [6, 7];
    
    t.deepEqual(result, expected);
    t.end();
});
