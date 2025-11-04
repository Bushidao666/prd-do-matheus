/**
 * Design Tokens - Fidelidade Sustentável
 * Tema: Eco-Fidelidade (Verde Sustentável)
 *
 * Este arquivo exporta todos os tokens de design para uso programático
 * nos componentes React/TypeScript.
 */

export const colors = {
  primary: {
    50: '#f0fdf4',
    100: '#dcfce7',
    200: '#bbf7d0',
    300: '#86efac',
    400: '#4ade80',
    500: '#22c55e',  // VERDE FOLHA PRINCIPAL
    600: '#16a34a',  // VERDE VIBRANTE
    700: '#15803d',
    800: '#166534',
    900: '#14532d',
  },
  secondary: {
    500: '#78716c',  // Stone 500
    600: '#57534e',  // Stone 600
  },
  neutral: {
    white: '#ffffff',
    black: '#0f172a',
    50: '#f8fafc',
    100: '#f1f5f9',
    200: '#e2e8f0',
    300: '#cbd5e1',
    400: '#94a3b8',
    500: '#64748b',
    600: '#475569',
    700: '#334155',
    800: '#1e293b',
    900: '#0f172a',
  },
  stone: {
    50: '#fafaf9',
    100: '#f5f5f4',
    200: '#e7e5e4',
    300: '#d6d3d1',
    400: '#a8a29e',
    500: '#78716c',
    600: '#57534e',
    700: '#44403c',
    800: '#292524',
    900: '#1c1917',
  },
  state: {
    success: '#22c55e',
    warning: '#f59e0b',
    danger: '#dc2626',
    info: '#3b82f6',
  },
} as const

export const typography = {
  fontFamily: {
    sans: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    display: "'Poppins', 'Inter', sans-serif",
  },
  fontSize: {
    xs: '0.75rem',    // 12px
    sm: '0.875rem',   // 14px
    base: '1rem',     // 16px
    lg: '1.125rem',   // 18px
    xl: '1.25rem',    // 20px
    '2xl': '1.5rem',  // 24px
    '3xl': '1.875rem',// 30px
    '4xl': '2.25rem', // 36px
  },
  fontWeight: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
  lineHeight: {
    tight: 1.25,
    normal: 1.5,
    relaxed: 1.75,
  },
} as const

export const spacing = {
  radius: {
    sm: '0.375rem',   // 6px
    md: '0.5rem',     // 8px
    DEFAULT: '0.75rem', // 12px
    lg: '1rem',       // 16px
    full: '9999px',
  },
} as const

export const shadows = {
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
  green: '0 4px 14px 0 rgba(34, 197, 94, 0.20)',
  greenLg: '0 10px 25px -5px rgba(34, 197, 94, 0.25)',
} as const

export const transitions = {
  fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
  base: '200ms cubic-bezier(0.4, 0, 0.2, 1)',
  slow: '300ms cubic-bezier(0.4, 0, 0.2, 1)',
} as const

// Utilitário para acessar cores HSL (para Tailwind)
export const hslColors = {
  primary: '142 76% 45%',        // #16a34a
  primaryForeground: '0 0% 100%', // #ffffff
  background: '0 0% 100%',        // #ffffff
  foreground: '222.2 84% 4.9%',   // #0f172a
  success: '142 71% 45%',         // #22c55e
  warning: '38 92% 50%',          // #f59e0b
  danger: '0 72% 51%',            // #dc2626
  info: '217 91% 60%',            // #3b82f6
} as const

// Type-safe exports
export type ColorToken = keyof typeof colors
export type TypographyToken = keyof typeof typography
export type SpacingToken = keyof typeof spacing
export type ShadowToken = keyof typeof shadows
export type TransitionToken = keyof typeof transitions
