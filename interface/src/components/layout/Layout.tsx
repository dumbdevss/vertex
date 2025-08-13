
import { ReactNode } from 'react';
import { AppSidebar } from './AppSidebar';
import { TopBar } from './TopBar';

interface LayoutProps {
  children: ReactNode;
  title?: string;
  isEditor?: boolean;
}

export function Layout({ children, title, isEditor = false }: LayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <AppSidebar />
      <TopBar title={title} isEditor={isEditor} />
      
      <main 
        className={`
          ml-16 pt-16 min-h-screen
          ${isEditor ? '' : 'p-6'}
        `}
      >
        {children}
      </main>
    </div>
  );
}
