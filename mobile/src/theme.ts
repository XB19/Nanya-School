/** Mêmes couleurs, rayons et polices que le site (frontend/src/styles/global.css). */
export const C = {
  primary: '#1d4e89', primary700: '#153a66', primary600: '#1a4579', primary100: '#dce8f7', primary50: '#eef4fc',
  sky: '#5b8fe0', cyan: '#19aeea', cyan50: '#e6f6fd', cyanText: '#0b84b5',
  green: '#2e9e6a', green600: '#23845a', green50: '#e4f6ec',
  warning: '#d98a0b', warning50: '#fdf3e1', warningText: '#8f5a05',
  danger: '#d14343', danger50: '#fdecec',
  text: '#18202c', text2: '#3b4555', muted: '#6b7584', muted2: '#98a1ae',
  border: '#e5e9ee', border2: '#eef1f4', panel: '#ffffff', shell: '#f4f6f8', soft: '#f3f6f9',
};

export const F = {
  regular: 'PlusJakartaSans_400Regular', medium: 'PlusJakartaSans_500Medium', semi: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold', extra: 'PlusJakartaSans_800ExtraBold', italic: 'PlusJakartaSans_400Regular_Italic',
};

export type Tone = 'success' | 'info' | 'warning' | 'danger' | 'cyan' | 'neutral';
export const TONES: Record<Tone, { bg: string; fg: string }> = {
  success: { bg: C.green50, fg: C.green600 }, info: { bg: C.primary50, fg: C.primary },
  warning: { bg: C.warning50, fg: C.warningText }, danger: { bg: C.danger50, fg: C.danger },
  cyan: { bg: C.cyan50, fg: C.cyanText }, neutral: { bg: C.border2, fg: C.text2 },
};

const SLOTS = ['#1d4e89', '#19aeea', '#2e9e6a', '#5b8fe0', '#d98a0b', '#8a5cd1', '#d14343', '#0f8b8d'];
export const subjectColor = (id: number) => SLOTS[id % SLOTS.length];
