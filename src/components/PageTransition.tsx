'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';

interface PageTransitionProps {
  children: React.ReactNode;
}

export default function PageTransition({ children }: PageTransitionProps) {
  const [currentPath, setCurrentPath] = useState('');
  const pathname = usePathname();

  useEffect(() => {
    if (!currentPath) {
      setCurrentPath(pathname);
    } else if (currentPath !== pathname) {
      setCurrentPath(pathname);
    }
  }, [pathname, currentPath]);

  return (
    <div className="opacity-100">
      {children}
    </div>
  );
} 