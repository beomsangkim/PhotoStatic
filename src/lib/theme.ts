export type ScreenTheme = 'light' | 'dark'

/** Screen palettes (spec §12). Keep in sync with the CSS variables in index.css. */
export const SCREEN = {
  light: {
    bg: '#EEF0F2', panel: '#FFFFFF', line: '#D6DADF', control: '#8A919C',
    ink: '#16181B', ink2: '#4A515C', ink3: '#5E6570', bar: '#848B95', accent: '#18803F',
    heatEmpty: '#F3F4F6', heat: ['#D3ECDB', '#9FD5B0', '#5FB57E', '#2C8F51', '#146B34'],
  },
  dark: {
    bg: '#1B1C1E', panel: '#242629', line: '#3A3D42', control: '#6E747D',
    ink: '#E6E8EB', ink2: '#B2B8C0', ink3: '#9AA0A8', bar: '#7C838C', accent: '#3DB866',
    heatEmpty: '#1F2123', heat: ['#2C3A31', '#2F5A3C', '#317C48', '#35A055', '#3DB866'],
  },
} as const

export type ScreenPalette = (typeof SCREEN)[ScreenTheme]

export const CARD_THEMES = {
  dark: {
    bg: '#0A0B0A', text: '#F2F5F2', t2: '#A3A9A3', t3: '#7F817F', line: '#262926', track: '#1E201E', accent: '#3DC963',
    /** Camera segments, most used first; the last is OTHER. */
    seg: ['#5BE07F', '#2E9E4E', '#1A5C2E', '#4A4D4A'],
    /** Daily cells for levels 1–4. */
    heat: ['#1D4A2A', '#24733A', '#2FA04D', '#3DC963'],
  },
  light: {
    bg: '#F3F5F3', text: '#0A0B0A', t2: '#6D6E6D', t3: '#6D6E6D', line: '#DDDFDD', track: '#DDDFDD', accent: '#166534',
    seg: ['#0F4A25', '#2E8A4C', '#7CC594', '#B9BCB9'],
    heat: ['#B5D9C0', '#7DB892', '#3C8F57', '#166534'],
  },
} as const

export const FONT_MONO = '"IBM Plex Mono", ui-monospace, monospace'
export const FONT_SANS = '"Pretendard Variable", Pretendard, system-ui, sans-serif'

export const WEEKDAYS_KO = ['월', '화', '수', '목', '금', '토', '일']
