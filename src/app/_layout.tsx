import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { OnboardingModal } from '@/components/onboarding-modal';
import { WardrobeProvider } from '@/context/wardrobe-context';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <WardrobeProvider>
        <AppTabs />
        <OnboardingModal />
      </WardrobeProvider>
    </ThemeProvider>
  );
}
