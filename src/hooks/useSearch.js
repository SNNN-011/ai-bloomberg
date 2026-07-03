import { useState, useCallback } from 'react';

export function useSearch(fetchNews) {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = useCallback(() => {
    fetchNews(searchQuery);
  }, [fetchNews, searchQuery]);

  return { searchQuery, setSearchQuery, handleSearch };
}
