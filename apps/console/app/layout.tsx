import './globals.css';
import Link from 'next/link';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Reliable Webhook Console',
  description: 'Local development console for webhook inspection and replay.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main className="shell">
          <nav className="nav">
            <Link className="brand" href="/">
              <span className="mark" />
              <span>Reliable Webhook Processor</span>
            </Link>
            <div className="navlinks">
              <Link href="/events">Events</Link>
              <Link href="/metrics">Metrics</Link>
            </div>
          </nav>
          {children}
        </main>
      </body>
    </html>
  );
}
