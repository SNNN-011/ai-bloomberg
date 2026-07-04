import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'ai-bloomberg-alerts';

function readAlerts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function writeAlerts(items) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch {}
}

export function useAlerts(newsItems) {
  const [alerts, setAlerts] = useState(() => readAlerts());
  const [triggered, setTriggered] = useState([]);

  useEffect(() => { writeAlerts(alerts); }, [alerts]);

  // Check news against active alerts
  const checkAlerts = useCallback((items) => {
    if (!items.length || !alerts.length) return;
    const newTriggered = [];

    for (const alert of alerts) {
      if (!alert.active) continue;
      const lowerKeyword = alert.keyword.toLowerCase();
      for (const item of items) {
        const text = `${item.title || ''} ${item.summary || ''}`.toLowerCase();
        if (text.includes(lowerKeyword)) {
          // Avoid duplicate triggers within same session
          const key = `${alert.id}-${item.id}`;
          newTriggered.push({ ...item, alertId: alert.id, alertKeyword: alert.keyword, triggerKey: key });
        }
      }
    }

    if (newTriggered.length > 0) {
      setTriggered(prev => {
        const existingKeys = new Set(prev.map(t => t.triggerKey));
        const fresh = newTriggered.filter(t => !existingKeys.has(t.triggerKey));
        return [...fresh, ...prev].slice(0, 50);
      });
    }
  }, [alerts]);

  useEffect(() => {
    if (newsItems.length > 0) checkAlerts(newsItems);
  }, [newsItems, checkAlerts]);

  const addAlert = useCallback((keyword, label) => {
    setAlerts(prev => [...prev, {
      id: `alert_${Date.now()}`,
      keyword,
      label: label || keyword,
      active: true,
      createdAt: new Date().toISOString(),
    }]);
  }, []);

  const removeAlert = useCallback((id) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
  }, []);

  const toggleAlert = useCallback((id) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, active: !a.active } : a));
  }, []);

  const clearTriggered = useCallback(() => setTriggered([]), []);

  return { alerts, triggered, addAlert, removeAlert, toggleAlert, clearTriggered };
}
