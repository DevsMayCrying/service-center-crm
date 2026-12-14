import { definePreset } from '@primevue/themes'
import Aura from '@primevue/themes/aura'

export const servicePhonePreset = definePreset(Aura, {
  semantic: {
    primary: {
      colorScheme: {
        dark: {
          color: '{red.500}',
          inverseColor: '#FFFFFF',
          hoverColor: '{red.400}',
          activeColor: '{red.600}',
        },
      },
    },
    colorScheme: {
      dark: {
        surface: {
          0: '#F3F5F8', 50: '#DDE1E7', 100: '#B8BEC9', 200: '#8A91A0',
          300: '#626978', 400: '#4A505C', 500: '#353A45', 600: '#2B2F38',
          700: '#23262E', 800: '#1C1F25', 900: '#16181D', 950: '#0E0F12',
        },
        content: {
          background: '{surface.950}', hoverBackground: '{surface.900}',
          borderColor: '{surface.600}', color: '{surface.0}', hoverColor: '{surface.0}',
        },
        text: { color: '{surface.0}', mutedColor: '{surface.100}' },
        formField: {
          background: '{surface.700}', borderColor: '{surface.600}', color: '{surface.0}',
          placeholderColor: '{surface.100}', hoverBorderColor: '{surface.300}',
          focusBorderColor: '{primary.color}', invalidBorderColor: '{red.500}',
          invalidPlaceholderColor: '{red.300}',
        },
        overlay: {
          modal: { background: '{surface.800}', borderColor: '{surface.600}', color: '{surface.0}' },
          popover: { background: '{surface.800}', borderColor: '{surface.600}', color: '{surface.0}' },
        },
        list: {
          option: {
            focusBackground: '{surface.700}', selectedBackground: '{red.500}',
            selectedColor: '#FFFFFF', focusColor: '{surface.0}', color: '{surface.0}',
          },
        },
      },
    },
  },
  components: {
    button: {
      border: { radius: '6px' },
      padding: { x: '1rem', y: '0.5rem' },
      primary: {
        background: '{red.500}', border: { color: '{red.600}' }, color: '#FFFFFF',
        hover: { background: '{red.600}', border: { color: '{red.700}' } },
      },
      outlined: { border: { color: '{surface.600}' }, color: '{surface.0}' },
      text: { primary: { color: '{red.400}', hoverBackground: 'rgba(224,36,36,.10)', activeBackground: 'rgba(224,36,36,.16)' } },
    },
    datatable: {
      header: { cell: { background: '{surface.900}', border: { color: '{surface.600}' } } },
      body: { cell: { border: { color: '{surface.700}' } } },
      row: { background: '{surface.900}', hoverBackground: '{surface.800}' },
    },
    dialog: { background: '{surface.800}', border: { color: '{surface.600}' } },
    tag: { border: { radius: '6px' } },
  },
})

export default servicePhonePreset
