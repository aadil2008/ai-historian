import type {Metadata} from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Historian — Evidence before answers',
  description: 'Research historical PDFs with cited passages, source comparison, timelines, and Groq-assisted evidence checks. A project by Mohammad Aadil.',
  icons: {icon: '/favicon.svg'},
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
