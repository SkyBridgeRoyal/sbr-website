import type { Metadata } from "next";
import { Cinzel, Montserrat } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const cinzel = Cinzel({
  variable: "--font-heading",
  subsets: ["latin"],
});

const montserrat = Montserrat({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SkyBridge Royal Passage",
  description: "Connecting Africa. Connecting You.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cinzel.variable} ${montserrat.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header
          style={{
            backgroundColor: 'var(--color-navy)',
            padding: '1rem 2rem',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.75rem 1.5rem',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Link href="/" className="nav-brand">
            SkyBridge Royal Passage
          </Link>
          <nav>
            <Link href="/services" className="nav-link">
              Services
            </Link>
            <Link href="/track" className="nav-link">Track a Request</Link>
          </nav>
        </header>

        <div style={{ flex: 1 }}>{children}</div>

        <footer
          style={{
            backgroundColor: 'var(--color-navy)',
            color: 'var(--color-white)',
            padding: '2.5rem 2rem',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              fontFamily: 'var(--font-heading), serif',
              fontSize: '1.1rem',
              marginBottom: '0.25rem',
            }}
          >
            SkyBridge Royal Passage
          </p>
          <p style={{ color: 'var(--color-gold)', marginBottom: '1.5rem' }}>
            Connecting Africa. Connecting You.
          </p>
          <p style={{ marginBottom: '0.5rem' }}>Questions? Reach us the fastest way:</p>
          <p style={{ color: 'var(--color-gold)', fontWeight: 600, marginBottom: '1.5rem' }}>
            WhatsApp Business ·{' '}
            <a href="mailto:operations@skybridgeroyal.com" className="contact-link">
              operations@skybridgeroyal.com
            </a>
          </p>
          <p style={{ fontSize: '0.85rem', color: '#C7CCD6' }}>
            © {new Date().getFullYear()} SkyBridge Royal Passage LLC
          </p>
        </footer>
      </body>
    </html>
  );
}
