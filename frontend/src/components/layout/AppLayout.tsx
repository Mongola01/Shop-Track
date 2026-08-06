import { type ReactNode } from 'react';
import Navigation from './Navigation';

interface AppLayoutProps { children: ReactNode; }

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="flex min-h-screen w-full app-bg">
      <Navigation />
      <main className="flex-1 overflow-y-auto pb-24 md:pb-8 max-w-full">
        {children}
      </main>
    </div>
  );
}
