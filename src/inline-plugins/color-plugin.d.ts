/** Create the immutable inline color-swatch widget definition.\n * @returns {InlinePluginDefinition<SwatchData>}\n */
export function createColorSwatchPlugin(): InlinePluginDefinition<SwatchData>;
export type SwatchData = {
    value: string;
};
import type { InlinePluginDefinition } from '@shelamkoff/rector-model/plugin-kit/types.js';
