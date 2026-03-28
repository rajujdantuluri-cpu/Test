import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppProvider } from '../src/context/AppContext';

export default function RootLayout() {
  return (
    <AppProvider>
      <ThemeProvider value={DarkTheme}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="product/[barcode]" options={{ presentation: 'card', headerShown: true, headerTitle: 'Product Details', headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#f1f5f9' }} />
          <Stack.Screen name="recipe/[id]" options={{ presentation: 'card', headerShown: true, headerTitle: 'Recipe', headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#f1f5f9' }} />
          <Stack.Screen name="goals" options={{ presentation: 'modal', headerShown: true, headerTitle: 'Fitness Goals', headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#f1f5f9' }} />
        </Stack>
        <StatusBar style="light" />
      </ThemeProvider>
    </AppProvider>
  );
}
