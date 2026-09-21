import React from 'react';

export const metadata = {
  title: 'Watchware - Interactive Software Compiler',
  description: 'Asynchronous software-to-understanding compiler & visual player runtime'
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#0a0a0c', color: '#f0f0f5' }}>
        {children}
      </body>
    </html>
  );
}
