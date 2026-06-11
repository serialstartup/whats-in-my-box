export const colors = {
  // Backgrounds
  bg:        '#0D0F1E',
  surface:   '#161827',

  // Accents
  coral:     '#FF6B35',
  teal:      '#00E5CC',
  bluff:     '#FF4D6D',
  gold:      '#FFB800',

  // Text
  textPrimary: '#FFFFFF',
  textMuted:   '#A0A8C0',

  // Legacy aliases (backward compat for other files that still use these)
  mint:      '#00E5CC',
  beige:     '#0D0F1E',
  beigeCard: '#161827',
} as const;

export const overlay = {
  dark:       'rgba(0,0,0,0.40)',
  darkStrong: 'rgba(0,0,0,0.65)',
  surface:    'rgba(22,24,39,0.95)',
  frosted:    'rgba(22,24,39,0.95)',
} as const;
