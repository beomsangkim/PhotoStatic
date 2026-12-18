/** Palette D (spec §11). Keep in sync with @theme in index.css. */
export const C = {
  bg: '#0A0B0A',
  panel: '#141614',
  line: '#262926',
  ink: '#F2F5F2',
  ink2: '#A3A9A3',
  ink3: '#7F817F',
  bar: '#616361',
  accent: '#3DC963',
} as const

export const CARD_THEMES = {
  dark: { bg: '#0A0B0A', text: '#F2F5F2', t2: '#A3A9A3', t3: '#7F817F', line: '#262926', track: '#1E201E', accent: '#3DC963' },
  light: { bg: '#F3F5F3', text: '#0A0B0A', t2: '#6D6E6D', t3: '#6D6E6D', line: '#DDDFDD', track: '#DDDFDD', accent: '#166534' },
} as const

export const FONT_MONO = '"IBM Plex Mono", ui-monospace, monospace'
export const FONT_SANS = '"Pretendard Variable", Pretendard, system-ui, sans-serif'

export const WEEKDAYS_KO = ['월', '화', '수', '목', '금', '토', '일']
