import Script from 'next/script';
import './globals.css';

export const metadata = {
  title: 'Notas & Vestibulares | Comparativo 2025–2027',
  description:
    'Painel local para calcular e comparar notas do PISM, PASES, Seriado UFMG e ENEM.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0b0e15',
};

const themeScript = `
(function () {
  try {
    var key = 'vestibulares:theme';
    var saved = localStorage.getItem(key);
    var theme = saved === 'light' || saved === 'dark'
      ? saved
      : (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    document.documentElement.dataset.theme = theme;
  } catch (error) {
    document.documentElement.dataset.theme = 'dark';
  }
})();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>
        <Script id="theme-init" strategy="beforeInteractive">
          {themeScript}
        </Script>
        {children}
      </body>
    </html>
  );
}
