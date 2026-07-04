import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Keyboard navigation hook.
 * j/k = navigate articles, Enter = open, Escape = close,
 * / = focus search, r = refresh, ? = toggle help
 */
export function useKeyboardNav({ articles, onOpen, onClose, onRefresh, isModalOpen }) {
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [showHelp, setShowHelp] = useState(false);
  const articlesRef = useRef(articles);
  articlesRef.current = articles;

  // Reset selection when articles change significantly
  useEffect(() => {
    if (selectedIndex >= articles.length) {
      setSelectedIndex(articles.length - 1);
    }
  }, [articles.length, selectedIndex]);

  const handleKeyDown = useCallback((e) => {
    // Don't intercept when typing in input/textarea
    const tag = e.target.tagName;
    const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable;

    // Escape always works
    if (e.key === 'Escape') {
      if (showHelp) { setShowHelp(false); return; }
      if (isModalOpen) { onClose(); return; }
      setSelectedIndex(-1);
      document.activeElement?.blur();
      return;
    }

    // ? always toggles help (Shift+/)
    if (e.key === '?' && !isInput) {
      e.preventDefault();
      setShowHelp(v => !v);
      return;
    }

    // Skip rest when typing or help is shown
    if (isInput || showHelp) return;

    switch (e.key) {
      case 'j':
      case 'ArrowDown': {
        e.preventDefault();
        setSelectedIndex(prev => {
          const next = prev < articlesRef.current.length - 1 ? prev + 1 : 0;
          // Scroll selected card into view
          requestAnimationFrame(() => {
            const el = document.querySelector(`[data-nav-index="${next}"]`);
            el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          });
          return next;
        });
        break;
      }
      case 'k':
      case 'ArrowUp': {
        e.preventDefault();
        setSelectedIndex(prev => {
          const next = prev > 0 ? prev - 1 : articlesRef.current.length - 1;
          requestAnimationFrame(() => {
            const el = document.querySelector(`[data-nav-index="${next}"]`);
            el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          });
          return next;
        });
        break;
      }
      case 'Enter': {
        if (selectedIndex >= 0 && selectedIndex < articlesRef.current.length) {
          e.preventDefault();
          onOpen(articlesRef.current[selectedIndex]);
        }
        break;
      }
      case '/': {
        e.preventDefault();
        const searchInput = document.querySelector('input[type="text"], input[type="search"], input[placeholder*="Search"]');
        searchInput?.focus();
        break;
      }
      case 'r': {
        e.preventDefault();
        onRefresh();
        break;
      }
      case 'g': {
        // Go to top
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setSelectedIndex(-1);
        break;
      }
      default:
        break;
    }
  }, [selectedIndex, onOpen, onClose, onRefresh, isModalOpen, showHelp]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return { selectedIndex, showHelp, setShowHelp };
}
