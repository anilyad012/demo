import './globals.css';
import Link from 'next/link';

export const metadata = {
  title: 'Points Color Prediction Game',
  description: 'Predict colors for points only (no real money).'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <header className="border-b border-slate-800 bg-slate-900/80">
          <nav className="mx-auto flex max-w-4xl gap-6 p-4 text-sm font-medium">
            <Link href="/">Game</Link>
            <Link href="/leaderboard">Leaderboard</Link>
            <Link href="/admin">Admin</Link>
          </nav>
        </header>
        <main className="mx-auto max-w-4xl p-6">{children}</main>
      </body>
    </html>
  );
}
