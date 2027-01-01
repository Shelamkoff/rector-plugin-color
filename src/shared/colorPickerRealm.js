import { ColorPicker, hsvToHex, parseColorInput } from '@shelamkoff/color-picker'
import { createColorPickerAdapter, createColorNormalizer } from '@shelamkoff/rector-model/shared/colorPickerRealm.js'

export const createOwnedColorPicker = createColorPickerAdapter(
  options => new ColorPicker(options),
  createColorNormalizer(parseColorInput, hsvToHex),
)
