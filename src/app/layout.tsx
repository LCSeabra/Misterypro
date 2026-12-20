import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Agência de Investigação Criminal — Terminal Seguro',
  description: 'Terminal interativo de investigação criminal e dossiês arquivados.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="dark">
      <body className="antialiased selection:bg-amber-500/30 selection:text-amber-100">
        {children}
      </body>
    </html>
  );
}
