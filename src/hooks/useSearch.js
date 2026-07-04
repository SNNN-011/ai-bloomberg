import { useState, useCallback } from 'react';
import { sanitizeQuery } from '../utils/sanitize';

export function useSearch(fetchNews) {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = useCallback(() => {
    fetchNews(sanitizeQuery(searchQuery));
  }, [fetchNews, searchQuery]);

  return { searchQuery, setSearchQuery, handleSearch };
}
