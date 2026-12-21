import './MobileKeyBar.css';
import {
    useState,
    useEffect,
    useRef,
} from 'react';
import {createPortal} from 'react-dom';
import {
    Compartment,
    Prec,
    StateEffect,
} from '@codemirror/state';
import {EditorView} from '@codemirror/view';
import {sendKey, type Modifiers} from './send-key.ts';
import {useKeyboardOffset} from './useKeyboardOffset.ts';

const KEYS = [
    ['esc', 'Escape', 'esc'],
    ['tab', 'Tab', 'tab'],
    ['ctrl', 'ctrlKey', 'ctrl'],
    ['alt', 'altKey', 'alt'],
    ['left', 'ArrowLeft', '◀\uFE0E'],
    ['up', 'ArrowUp', '▲\uFE0E'],
    ['down', 'ArrowDown', '▼\uFE0E'],
    ['right', 'ArrowRight', '▶\uFE0E'],
] as const;

const NONE: Modifiers = {
    ctrlKey: false,
    altKey: false,
};

const isModifier = (key: string): key is keyof Modifiers => key in NONE;

const keepFocus = (event: {
    preventDefault: () => void;
}) => event.preventDefault();

function Bar({view}: {view: EditorView;}) {
    const [focused, setFocused] = useState(false);
    const [armed, setArmed] = useState(NONE);
    const armedRef = useRef(NONE);
    const bottom = useKeyboardOffset();
    
    const arm = (modifiers: Modifiers) => {
        armedRef.current = modifiers;
        setArmed(modifiers);
    };
    
    const send = (key: string) => {
        const modifiers = armedRef.current;
        
        arm(NONE);
        sendKey(view, key, modifiers);
    };
    
    useEffect(() => {
        const {dom} = view;
        const compartment = new Compartment();
        const isArmed = () => armedRef.current.ctrlKey || armedRef.current.altKey;
        
        const onFocusIn = () => setFocused(true);
        const onFocusOut = () => setFocused(false);
        
        const onKeyDown = (event: KeyboardEvent) => {
            if (!isArmed() || event.key.length !== 1)
                return;
            
            event.preventDefault();
            event.stopPropagation();
            send(event.key);
        };
        
        // a soft keyboard on Android sends no usable `keydown`, only text
        const onText = (_view: EditorView, _from: number, _to: number, text: string) => {
            if (!isArmed() || text.length !== 1)
                return false;
            
            send(text);
            
            return true;
        };
        
        view.dispatch({
            effects: StateEffect.appendConfig.of(compartment.of(Prec.highest(EditorView.inputHandler.of(onText)))),
        });
        
        dom.addEventListener('focusin', onFocusIn);
        dom.addEventListener('focusout', onFocusOut);
        dom.addEventListener('keydown', onKeyDown, true);
        
        return () => {
            dom.removeEventListener('focusin', onFocusIn);
            dom.removeEventListener('focusout', onFocusOut);
            dom.removeEventListener('keydown', onKeyDown, true);
            view.dispatch({
                effects: compartment.reconfigure([]),
            });
        };
    }, [view]);
    
    if (!focused)
        return null;
    
    const toButton = ([name, key, label]: typeof KEYS[number]) => {
        const modifier = isModifier(key);
        const onClick = () => modifier
            ? arm({
                ...armedRef.current,
                [key]: !armedRef.current[key],
            })
            : send(key);
        
        return (
            <button key={name} type="button" tabIndex={-1} aria-label={name} aria-pressed={modifier ? armed[key] : undefined} onClick={onClick}>
                {label}
            </button>
        );
    };
    
    return createPortal(<div
        className="mobile-key-bar"
        role="toolbar"
        aria-label="Editor keys"
        style={{
            bottom,
        }}
        onPointerDown={keepFocus}
        onMouseDown={keepFocus}
    >
        {KEYS.map(toButton)}
    </div>, document.body);
}

// only a touch device has an on-screen keyboard. `ui/useMobile` is out of reach: `ui` depends on `editor`
export default function MobileKeyBar({view}: {view: EditorView;}) {
    const [isTouch] = useState(() => globalThis.matchMedia('(pointer: coarse)').matches);
    
    if (!isTouch)
        return null;
    
    return (
        <Bar view={view}/>
    );
}
