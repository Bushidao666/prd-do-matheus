/**
 * Theme Configuration - Fidelidade Sustentável
 * Configurações globais do tema verde sustentável
 */

export const themeConfig = {
  name: 'Eco-Fidelidade',
  version: '1.0.0',
  description: 'Design system verde sustentável para Fidelidade Sustentável',

  branding: {
    name: 'Fidelidade Sustentável',
    shortName: 'Fidelidade',
    tagline: 'Crescimento sustentável com pontos verdes',
    logo: {
      letter: 'F',
      gradient: 'from-primary-600 to-primary-500', // Verde gradiente
    },
  },

  theme: {
    defaultMode: 'light',
    storageKey: 'fidelidade-theme',
    enableSystem: true,
  },

  colors: {
    primary: {
      name: 'Verde Folha',
      hex: '#16a34a',
      hsl: '142 76% 45%',
      usage: 'Ações primárias, navegação ativa, CTAs',
    },
    secondary: {
      name: 'Terra/Stone',
      hex: '#78716c',
      hsl: '24 6% 45%',
      usage: 'Elementos secundários, texto muted',
    },
    background: {
      name: 'Branco Sólido',
      hex: '#ffffff',
      hsl: '0 0% 100%',
      usage: 'Fundo principal da aplicação',
    },
  },

  accessibility: {
    wcag: 'AA',
    minimumContrast: 4.5,
    focusRingColor: 'primary',
    focusRingWidth: '2px',
  },

  components: {
    button: {
      defaultVariant: 'default',
      defaultSize: 'default',
    },
    card: {
      defaultShadow: 'md',
      defaultRadius: 'lg',
    },
  },
} as const

export type ThemeConfig = typeof themeConfig
