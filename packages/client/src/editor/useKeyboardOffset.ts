import {useState, useEffect} from 'react';

/**
 * Android resizes the page for the keyboard (`interactive-widget=resizes-content`),
 * so the offset stays 0. iOS Safari covers the page: only `visualViewport` knows.
 */
export function useKeyboardOffset() {
    const [offset, setOffset] = useState(0);
    
    useEffect(() => {
        const {visualViewport} = globalThis;
        
        if (!visualViewport)
            return;
        
        const update = () => {
            const {height, offsetTop} = visualViewport;
            
            setOffset(Math.max(0, globalThis.innerHeight - height - offsetTop));
        };
        
        update();
        visualViewport.addEventListener('resize', update);
        visualViewport.addEventListener('scroll', update);
        
        return () => {
            visualViewport.removeEventListener('resize', update);
            visualViewport.removeEventListener('scroll', update);
        };
    }, []);
    
    return offset;
}
