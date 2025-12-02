/**
 * Custom App Component
 * Wraps all pages with ThemeProvider for dark mode management
 * Includes inline script to prevent theme flash on initial load
 * Fetches user session server-side for SSR
 */

import type { AppProps } from 'next/app';
import { ThemeProvider } from '../contexts/ThemeContext';
import { AuthProvider } from '../contexts/AuthContext';
import { Toaster } from 'react-hot-toast';
import '../styles/globals.css';

interface CustomPageProps {
  initialUser?: any;
}

export default function App({ Component, pageProps }: AppProps<CustomPageProps>) {
  return (
    <ThemeProvider>
      <AuthProvider initialUser={pageProps.initialUser || null}>
        <Component {...pageProps} />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: 'var(--color-bg-primary)',
              color: 'var(--color-text-primary)',
            },
          }}
        />
      </AuthProvider>
    </ThemeProvider>
  );
}

