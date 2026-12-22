import type { Preview } from '@storybook/react-vite';
import { GlobalTheme } from '@carbon/react';
import { useLayoutEffect } from 'react';
import '../src/styles.scss';
import '../src/design-system/stories/storybook.scss';

function ThemePreview({theme,children}:{theme:'g10'|'g100';children:React.ReactNode}) {
  useLayoutEffect(() => {
    const previous = document.documentElement.getAttribute('data-theme');
    document.documentElement.setAttribute('data-theme', theme);
    return () => {
      if (previous === null) document.documentElement.removeAttribute('data-theme');
      else document.documentElement.setAttribute('data-theme', previous);
    };
  }, [theme]);
  return <GlobalTheme theme={theme}><div className="ds-preview">{children}</div></GlobalTheme>;
}

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Tema do Workout',
      toolbar: {
        title: 'Tema',
        icon: 'mirror',
        items: [
          { value: 'g100', title: 'Escuro · Gray 100' },
          { value: 'g10', title: 'Claro · Gray 10' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'g100' },
  parameters: {
    layout: 'padded',
    controls: { expanded: true },
    // The theme comes from Carbon rather than a separate canvas background.
    backgrounds: { disable: true },
    options: { storySort: { order: ['Foundations', 'Componentes', 'Patterns'] } },
  },
  decorators: [(Story, context) => (
    <ThemePreview theme={context.globals.theme === 'g10' ? 'g10' : 'g100'}><Story /></ThemePreview>
  )],
  tags: ['autodocs'],
};
export default preview;
