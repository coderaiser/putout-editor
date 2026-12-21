import type {EditorView} from '@codemirror/view';
import {
    cursorCharLeft,
    cursorCharRight,
    cursorLineUp,
    cursorLineDown,
} from '@codemirror/commands';

export type Modifiers = {
    ctrlKey: boolean;
    altKey: boolean;
};

// the editor has no `defaultKeymap`: the browser moves the cursor on a real arrow, but not on a synthetic one
const FALLBACK: Record<string, (view: EditorView) => boolean> = {
    ArrowLeft: cursorCharLeft,
    ArrowRight: cursorCharRight,
    ArrowUp: cursorLineUp,
    ArrowDown: cursorLineDown,
};

export const sendKey = (view: EditorView, key: string, modifiers: Modifiers) => {
    const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
        ...modifiers,
    });
    
    const isFree = view.contentDOM.dispatchEvent(event);
    const command = FALLBACK[key];
    
    if (isFree && command)
        command(view);
};
