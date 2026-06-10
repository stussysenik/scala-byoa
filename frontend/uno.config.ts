import {
  defineConfig,
  presetAttributify,
  presetUno,
  presetWebFonts,
  transformerDirectives,
  transformerVariantGroup,
} from 'unocss'

/**
 * Atomic styles, cloned from the BYOA reference config: UnoCSS utilities with
 * a tachyons-flavored shortcut layer so markup reads like tachyons
 * (`pa3 br3 tc fw6`) while compiling to on-demand atoms.
 */
export default defineConfig({
  presets: [
    presetUno(),
    presetAttributify(),
    presetWebFonts({
      fonts: {
        sans: 'Inter:400,500,600,700',
        serif: 'Libre Baskerville:400,700',
        mono: 'JetBrains Mono',
      },
    }),
  ],
  transformers: [transformerDirectives(), transformerVariantGroup()],
  theme: {
    colors: {
      cream: '#F7F6F3',
      ink: '#1A1A1A',
      'ink-soft': '#6B6862',
      'orange-highlight': '#FF6B4A',
      'note-paper': '#FFF7E8',
    },
  },
  shortcuts: [
    // Tachyons-like spacing
    ['pa0', 'p-0'], ['pa1', 'p-1'], ['pa2', 'p-2'], ['pa3', 'p-3'], ['pa4', 'p-4'], ['pa5', 'p-5'],
    ['ma0', 'm-0'], ['ma1', 'm-1'], ['ma2', 'm-2'], ['ma3', 'm-3'], ['ma4', 'm-4'], ['ma5', 'm-5'],
    ['mt1', 'mt-1'], ['mt2', 'mt-2'], ['mt3', 'mt-3'], ['mb1', 'mb-1'], ['mb2', 'mb-2'], ['mb3', 'mb-3'],
    ['ph2', 'px-2'], ['ph3', 'px-3'], ['ph4', 'px-4'], ['pv1', 'py-1'], ['pv2', 'py-2'], ['pv3', 'py-3'],
    // Tachyons-like borders & radii
    ['ba', 'border-1 border-solid'], ['bn', 'border-none'],
    ['br1', 'rounded-sm'], ['br2', 'rounded'], ['br3', 'rounded-lg'], ['br4', 'rounded-xl'], ['br-100', 'rounded-full'],
    // Display & text
    ['db', 'block'], ['dib', 'inline-block'], ['di', 'inline'], ['dn', 'hidden'],
    ['flex-center', 'flex items-center justify-center'],
    ['tc', 'text-center'], ['tl', 'text-left'], ['tr', 'text-right'], ['ttu', 'uppercase tracking-wide'],
    ['f1', 'text-3xl'], ['f2', 'text-2xl'], ['f3', 'text-xl'], ['f4', 'text-lg'], ['f5', 'text-base'], ['f6', 'text-sm'], ['f7', 'text-xs'],
    ['fw1', 'font-100'], ['fw3', 'font-300'], ['fw4', 'font-400'], ['fw5', 'font-500'], ['fw6', 'font-600'], ['fw7', 'font-700'],
    ['measure', 'max-w-prose'],
    // App-level
    ['card-shadow', 'shadow-[0_1px_2px_rgba(26,26,26,0.06),0_8px_24px_-12px_rgba(26,26,26,0.18)]'],
  ],
})
