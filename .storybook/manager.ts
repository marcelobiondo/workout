import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming';

addons.setConfig({
  theme: create({
    base: 'dark',
    brandTitle: 'Workout · Design System',
    brandUrl: '/',
    colorPrimary: '#78a9ff',
    colorSecondary: '#78a9ff',
  }),
});
