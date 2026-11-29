import SettingsRenderer, {type SettingsConfig, type Settings} from './SettingsRenderer.tsx';
import type {AstNode} from '../../../../types.ts';

/**
 * The minimal interface that every parser must implement. This object provides
 * default values/implementations. Methods/properties that must be provided
 * by the parser are mentioned in comments.
 */
export default {
    /**
     * A parser provides `id` (stored in snippets: never change it),
     * `displayName`, `version`, `homepage`, `loadParser` and `parse`.
     * `showInMenu`: show this parser in the UI.
     */
    showInMenu: true,
    /**
     * Used by `forEachProperty` to skip properties.
     */
    _ignoredProperties: new Set(),
    /**
     * Those properties of an AST node (object) that provide location information
     * so that they can be hidden in the UI if the option is selected.
     */
    locationProps: new Set(),
    /**
     * Those properties of an AST node (object) that provide node name
     * so that they can be hidden in the UI if the option is selected.
     */
    typeProps: new Set(['type']),
    opensByDefault() {
        return false;
    },
    nodeToRange(node: AstNode) {
        return node.range;
    },
    getNodeName(node: AstNode) {
        return node.type;
    },
    *forEachProperty(node: AstNode) {
        for (const prop in node) {
            if (this._ignoredProperties.has(prop))
                continue;
            
            yield {
                value: node[prop],
                key: prop,
                computed: false,
            };
        }
    },
    _getSettingsConfiguration(defaultOptions: Record<string, unknown>): SettingsConfig | null {
        const keys = Object.keys(defaultOptions);
        
        return keys.length > 0 ? {
            fields: keys,
        } : null;
    },
    
    hasSettings() {
        return this._getSettingsConfiguration(this.getDefaultOptions()) != null;
    },
    getDefaultOptions() {
        return {};
    },
    _mergeDefaultOptions(currentOptions: Settings, defaultOptions: Record<string, unknown>) {
        return {
            ...defaultOptions,
            ...currentOptions,
        };
    },
    renderSettings(settings: Settings | null, onChange: (settings: Settings) => void) {
        const defaultOptions = this.getDefaultOptions();
        const settingsConfiguration = this._getSettingsConfiguration(defaultOptions);
        
        if (!settingsConfiguration)
            return null;
        
        settings = settings == null ? defaultOptions : this._mergeDefaultOptions(settings, defaultOptions);
        
        return (
            <SettingsRenderer
                settingsConfiguration={settingsConfiguration}
                parserSettings={settings}
                onChange={onChange}
            />
        );
    },
};
