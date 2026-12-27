import type { Stack } from 'expo-router';
import type { ComponentProps } from 'react';
import { color, font } from './theme';

type Options = Extract<NonNullable<ComponentProps<typeof Stack>['screenOptions']>, object>;

export const stackOptions = {
  headerStyle: { backgroundColor: color.background },
  headerShadowVisible: false,
  headerTintColor: color.primary,
  headerTitleStyle: { color: color.text, fontFamily: font.semibold },
  headerBackButtonDisplayMode: 'minimal',
  contentStyle: { backgroundColor: color.background },
} satisfies Options;
