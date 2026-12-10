import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'light-primary': '#6E091C',
        'light-on-primary': '#FFFFFF',
        'light-primary-container': '#8E2430',
        'light-on-primary-container': '#FFA4A6',
        'light-secondary': '#456274',
        'light-on-secondary': '#FFFFFF',
        'light-secondary-container': '#C5E4F9',
        'light-on-secondary-container': '#496679',
        'light-tertiary': '#003E32',
        'light-on-tertiary': '#FFFFFF',
        'light-tertiary-container': '#005747',
        'light-on-tertiary-container': '#85CBB6',
        'light-error': '#BA1A1A',
        'light-on-error': '#FFFFFF',
        'light-error-container': '#FFDAD6',
        'light-on-error-container': '#93000A',
        'light-background': '#FCF8F7',
        'light-on-background': '#1C1B1B',
        'light-surface': '#FCF8F7',
        'light-surface-dim': '#DDD9D8',
        'light-surface-bright': '#FCF8F7',
        'light-surface-container-lowest': '#FFFFFF',
        'light-surface-container-low': '#F7F3F2',
        'light-surface-container': '#F1EDEC',
        'light-surface-container-high': '#EBE7E6',
        'light-surface-container-highest': '#E5E2E1',
        'light-on-surface': '#1C1B1B',
        'light-surface-variant': '#FBDBDB',
        'light-on-surface-variant': '#574142',
        'light-outline': '#8A7171',
        'light-outline-variant': '#DEBFBF',
        'light-inverse-surface': '#313030',
        'light-inverse-on-surface': '#F4F0EF',
        'light-inverse-primary': '#FFB3B4'
      },
      borderRadius: {
        sm: '4px',
        DEFAULT: '8px',
        md: '12px',
        lg: '16px',
        xl: '24px',
        full: '9999px'
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '16px',
        'gutter-lg': '24px',
        'gutter-xl': '32px',
        section: '48px',
        'page-margin': '32px'
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        headline: ['"Space Grotesk"', 'sans-serif'],
        title: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Instrument Sans"', 'sans-serif'],
        label: ['"Instrument Sans"', 'sans-serif'],
        mono: ['"Space Mono"', 'monospace']
      },
      fontSize: {
        'display-lg': ['52px', { lineHeight: '58px', letterSpacing: '-1.2px', fontWeight: '600' }],
        'display-lg-mobile': ['32px', { lineHeight: '38px', letterSpacing: '-0.6px', fontWeight: '600' }],
        'headline-lg': ['36px', { lineHeight: '42px', letterSpacing: '-0.5px', fontWeight: '600' }],
        'headline-lg-mobile': ['28px', { lineHeight: '34px', letterSpacing: '-0.3px', fontWeight: '600' }],
        'headline-md': ['24px', { lineHeight: '30px', letterSpacing: '-0.2px', fontWeight: '600' }],
        'title-lg': ['20px', { lineHeight: '28px', letterSpacing: '0px', fontWeight: '500' }],
        'body-lg': ['17px', { lineHeight: '26px', letterSpacing: '0px', fontWeight: '400' }],
        'body-md': ['15px', { lineHeight: '22px', letterSpacing: '0px', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '600' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.3px', fontWeight: '500' }],
        'mono-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.2px', fontWeight: '400' }]
      },
      transitionDuration: {
        'state-change': '150ms',
        'card-lift': '220ms',
        'surface-enter': '280ms'
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'card-lift': 'cubic-bezier(0.2, 0, 0, 1)',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)'
      }
    }
  },
  plugins: [forms]
};
