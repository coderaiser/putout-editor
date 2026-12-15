import './css/tree.css';
import {useDispatch} from 'react-redux';
import React from 'react';
import {clearHighlight} from '#store';
import Element from './tree/Element.tsx';
import {logEvent} from '../snippet/logger.ts';
import {
    treeAdapterFromParseResult,
    type TreeAdapterFilter,
} from '../parser/TreeAdapter.ts';
import type {
    ElementSettings,
    TreeAdapter,
} from './tree/types.ts';

const filterToSpan = (settings: ElementSettings, updateSettings: (element: {
    name: string;
    checked: boolean;
}) => void) => (filter: TreeAdapterFilter) => (
    <span key={filter.key}>
        <label>
            {makeCheckbox(filter.key || '', settings, updateSettings)}
            {filter.label}
        </label>
        ​
    </span>
);

const {useReducer, useMemo} = React;

const STORAGE_KEY = 'tree_settings';

function initSettings(): ElementSettings {
    const storedSettings = globalThis.localStorage.getItem(STORAGE_KEY);
    
    return storedSettings ? JSON.parse(storedSettings) : {
        autofocus: true,
        hideFunctions: true,
        hideEmptyKeys: false,
        hideLocationData: false,
        hideTypeKeys: false,
    };
}

function reducer(state: ElementSettings, element: {
    name: string;
    checked: boolean;
}) {
    const newState = {
        ...state,
        [element.name]: element.checked,
    };
    
    globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
    logEvent('tree_view_settings', element.checked ? 'enabled' : 'disabled', element.name);
    
    return newState;
}

function makeCheckbox(name: string, settings: ElementSettings, updateSettings: (element: {
    name: string;
    checked: boolean;
}) => void) {
    return (
        <input
            type="checkbox"
            name={name}
            checked={settings[name]}
            onChange={(event) => updateSettings(event.target)}
        />
    );
}

type TreeProps = {
    focusPath: unknown[];
    parseResult: {
        ast: unknown;
        treeAdapter?: {
            type: string;
            options: Record<string, unknown>;
        } | null;
    };
};

export default function Tree({focusPath, parseResult}: TreeProps) {
    const [settings, updateSettings] = useReducer(reducer, null, initSettings);
    const treeAdapter = useMemo(() => treeAdapterFromParseResult(parseResult, settings as Record<string, boolean>), [parseResult.treeAdapter, settings]);
    
    const elementAdapter = useMemo<TreeAdapter>(() => ({
        getRange(value) {
            const range = treeAdapter.getRange(value);
            return range ? [range[0], range[1]] : null;
        },
        getNodeName: (value) => treeAdapter.getNodeName(value) || null,
        *walkNode(value) {
            for (const child of treeAdapter.walkNode(value)) {
                yield {
                    ...child,
                    computed: child.computed || false,
                };
            }
        },
        opensByDefault: (value, name) => Boolean(treeAdapter.opensByDefault(value, name)),
    }), [treeAdapter]);
    
    const dispatch = useDispatch();
    
    return (
        <div className="tree-visualization container">
            <div className="toolbar">
                <label title="Auto open the node at the cursor in the source code">
                    {makeCheckbox('autofocus', settings, updateSettings)}
                    Autofocus
                </label>
                ​
                {treeAdapter
                    .getConfigurableFilters()
                    .map(filterToSpan(
                        settings,
                        updateSettings,
                    ))}
            </div>
            <ul
                onMouseLeave={() => {
                    dispatch(clearHighlight());
                }}
            >
                <Element
                    focusPath={focusPath}
                    value={parseResult.ast}
                    level={0}
                    treeAdapter={elementAdapter}
                    settings={settings}
                />
            </ul>
        </div>
    );
}
