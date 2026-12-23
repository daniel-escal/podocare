import type { Stack } from 'expo-router';
import type { ComponentProps } from 'react';
import { color } from './theme';

type Options = Extract<NonNullable<ComponentProps<typeof Stack>['screenOptions']>, object>;

export const stackOptions = {
  headerStyle: { backgroundColor: color.background },
  headerShadowVisible: false,
  headerTintColor: color.primary,
  headerTitleStyle: { color: color.text, fontWeight: '600' },
  headerBackButtonDisplayMode: 'minimal',
  contentStyle: { backgroundColor: color.background },
} satisfies Options;
