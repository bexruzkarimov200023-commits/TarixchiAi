import '@fontsource-variable/el-messiri';
import '@fontsource-variable/onest';
import './globals.css';

export const metadata = {
  title: 'TarixAI — ovozli tarix ustozi',
  description: 'O‘zbekiston va jahon tarixini ovozli darslar, tarixiy shaxslar bilan suhbat va DTM testlari orqali o‘rganing.',
};

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0B192C' };

export default function RootLayout({ children }) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
