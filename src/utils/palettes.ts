import type { ColorPalettePreset, MonthTheme } from '../types/studio';

const repeatTheme = (theme: MonthTheme): MonthTheme[] =>
  Array.from({ length: 12 }, () => ({ ...theme }));

const cycleThemes = (themes: MonthTheme[]): MonthTheme[] =>
  Array.from({ length: 12 }, (_, i) => ({ ...themes[i % themes.length] }));

export const ORIGINAL_RETRO_MONTHS: MonthTheme[] = [
  { bg: '#f3e6d0', title: '#a82e33', ink: '#a82e33', accent: '#d98a2c' },
  { bg: '#dd9fbb', title: '#c23f2c', ink: '#c23f2c', accent: '#6a3f8f' },
  { bg: '#d9b02e', title: '#c4602a', ink: '#c4602a', accent: '#2f6b4c' },
  { bg: '#d98d94', title: '#3a4da0', ink: '#3a4da0', accent: '#1d3d86' },
  { bg: '#2f7a52', title: '#d98a2c', ink: '#d98a2c', accent: '#f3e6d0' },
  { bg: '#6a3f8f', title: '#e6b830', ink: '#e6b830', accent: '#dd9fbb' },
  { bg: '#d4d5b2', title: '#2f6b4c', ink: '#2f6b4c', accent: '#c4602a' },
  { bg: '#b02a2a', title: '#efdcc6', ink: '#efdcc6', accent: '#d9b02e' },
  { bg: '#9c3030', title: '#e8892a', ink: '#e8892a', accent: '#f3e6d0' },
  { bg: '#cbcabb', title: '#1f6a6a', ink: '#1f6a6a', accent: '#b02a2a' },
  { bg: '#76afb9', title: '#1d3d86', ink: '#1d3d86', accent: '#c23f2c' },
  { bg: '#c3c23a', title: '#d0432c', ink: '#d0432c', accent: '#1d3d86' },
];

export const COLOR_PALETTES: ColorPalettePreset[] = [
  {
    id: 'original-retro-12',
    name: 'Original Retro 12 Months',
    category: 'Original 12 Months',
    description: 'Distinct classic retro print color combinations for each month.',
    months: ORIGINAL_RETRO_MONTHS,
  },
  // Retro Vintage
  {
    id: 'retro-bauhaus-1974',
    name: '1974 Bauhaus Cream',
    category: 'Retro Vintage',
    description: 'Warm parchment paper with crimson title and mustard ink.',
    months: repeatTheme({
      bg: '#F2E8D5',
      title: '#B93429',
      ink: '#2B2623',
      accent: '#D99B26',
    }),
  },
  {
    id: 'retro-kodak-ochre',
    name: '70s Kodak & Mustard',
    category: 'Retro Vintage',
    description: 'Analog film ochre, burnt orange, and deep espresso.',
    months: repeatTheme({
      bg: '#E8B948',
      title: '#9C2D19',
      ink: '#261C15',
      accent: '#C45724',
    }),
  },
  {
    id: 'retro-midcentury-cycle',
    name: 'Mid-Century Poster Series',
    category: 'Retro Vintage',
    description: 'Four mid-century print tones cycling across all 12 months.',
    months: cycleThemes([
      { bg: '#EFE3CE', title: '#C2462D', ink: '#263849', accent: '#E09F3E' },
      { bg: '#E3B23C', title: '#1E3A5F', ink: '#1E3A5F', accent: '#C2462D' },
      { bg: '#4E7A66', title: '#F4DFB6', ink: '#F4DFB6', accent: '#E09F3E' },
      { bg: '#C96444', title: '#F5EAD8', ink: '#231F20', accent: '#1E3A5F' },
    ]),
  },
  {
    id: 'retro-risograph-pop',
    name: 'Risograph Coral & Cobalt',
    category: 'Retro Vintage',
    description: 'Warm cream stock with bright coral and cobalt blue ink.',
    months: repeatTheme({
      bg: '#FAF3E6',
      title: '#E84A3C',
      ink: '#1A3C8B',
      accent: '#E84A3C',
    }),
  },

  // Dark Modern
  {
    id: 'dark-obsidian-chalk',
    name: 'Obsidian & Chalk',
    category: 'Dark Modern',
    description: 'Deep matte charcoal canvas, warm chalk white, and amber.',
    months: repeatTheme({
      bg: '#121316',
      title: '#F4F1EA',
      ink: '#D4D6DC',
      accent: '#E09F3E',
    }),
  },
  {
    id: 'dark-midnight-cobalt',
    name: 'Midnight & Silver',
    category: 'Dark Modern',
    description: 'Deep navy surface with crisp ice slate and copper details.',
    months: repeatTheme({
      bg: '#0E172A',
      title: '#F8FAFC',
      ink: '#CBD5E1',
      accent: '#F59E0B',
    }),
  },
  {
    id: 'dark-charcoal-brass',
    name: 'Charcoal & Brass',
    category: 'Dark Modern',
    description: 'Dark graphite surface paired with brushed gold typography.',
    months: repeatTheme({
      bg: '#1D1D1B',
      title: '#DFB668',
      ink: '#E7E4DC',
      accent: '#C98A3E',
    }),
  },
  {
    id: 'dark-nocturne-crimson',
    name: 'Nocturne Crimson',
    category: 'Dark Modern',
    description: 'Deep wine-black canvas with bold vermilion and ivory ink.',
    months: repeatTheme({
      bg: '#191114',
      title: '#E24A4A',
      ink: '#F2E9E4',
      accent: '#E24A4A',
    }),
  },

  // Botanical
  {
    id: 'botanical-sage-eucalyptus',
    name: 'Sage & Eucalyptus',
    category: 'Botanical',
    description: 'Soft sage leaf paper, deep pine green, and terracotta.',
    months: repeatTheme({
      bg: '#DCE3D5',
      title: '#244A39',
      ink: '#274034',
      accent: '#B56345',
    }),
  },
  {
    id: 'botanical-herbarium',
    name: 'Pressed Herbarium',
    category: 'Botanical',
    description: 'Botanical atlas paper, moss green, and autumn rust.',
    months: repeatTheme({
      bg: '#EDE8DC',
      title: '#3B5238',
      ink: '#2C3328',
      accent: '#A95232',
    }),
  },
  {
    id: 'botanical-forest-pine',
    name: 'Northern Pine & Sand',
    category: 'Botanical',
    description: 'Deep forest green background with warm sandstone ink.',
    months: repeatTheme({
      bg: '#213B32',
      title: '#E9DFC8',
      ink: '#D8CEB6',
      accent: '#D49A52',
    }),
  },
  {
    id: 'botanical-lavender-clay',
    name: 'Lavender & Limestone',
    category: 'Botanical',
    description: 'Mineral grey-lilac, plum, and dried olive foliage.',
    months: cycleThemes([
      { bg: '#E4E0EC', title: '#4A3A5C', ink: '#3B3447', accent: '#6B7D5C' },
      { bg: '#E7E4D8', title: '#4F6344', ink: '#343D2E', accent: '#8E596E' },
    ]),
  },

  // Editorial & Minimal
  {
    id: 'editorial-swiss-red',
    name: 'Swiss Typography',
    category: 'Editorial & Minimal',
    description: 'Pure gallery white, crisp black ink, and signal red.',
    months: repeatTheme({
      bg: '#F8F8F6',
      title: '#D92B2B',
      ink: '#111111',
      accent: '#D92B2B',
    }),
  },
  {
    id: 'editorial-gallery-slate',
    name: 'Gallery Stone & Ink',
    category: 'Editorial & Minimal',
    description: 'Matte stone neutral paired with deep graphite minimal grid.',
    months: repeatTheme({
      bg: '#E5E5E0',
      title: '#1A1A1A',
      ink: '#2E2E2E',
      accent: '#3B5998',
    }),
  },
  {
    id: 'editorial-warm-espresso',
    name: 'Warm Espresso & Milk',
    category: 'Editorial & Minimal',
    description: 'Off-white milk stock with rich roasted espresso typography.',
    months: repeatTheme({
      bg: '#F6F1EA',
      title: '#3E2723',
      ink: '#4E342E',
      accent: '#A15E3B',
    }),
  },
];
