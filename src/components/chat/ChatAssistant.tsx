'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { PageContext } from '@/lib/assistant';
import ChatButton from './ChatButton';
import ChatPanel from './ChatPanel';

function getPageContext(pathname: string): PageContext {
  if (pathname === '/') return 'home';
  if (pathname === '/search') return 'search';
  if (pathname.startsWith('/search') && pathname.includes('?')) return 'results';
  if (pathname.startsWith('/stay/')) return 'details';
  return 'unknown';
}

export default function ChatAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const pageContext = getPageContext(pathname);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close chat on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen]);

  // Prevent body scroll when chat is open on mobile
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!mounted) return null;

  return (
    <>
      <ChatButton onClick={() => setIsOpen(true)} isOpen={isOpen} />
      <ChatPanel
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        pageContext={pageContext}
      />
    </>
  );
}
