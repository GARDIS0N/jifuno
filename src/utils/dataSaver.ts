/**
 * Data Saver Utility for Low-Bandwidth Environments (e.g. 2G/3G in rural Kenya)
 *
 * Automatically detects client Save-Data header or in-app preference.
 * When active:
 * - Omits decorative background particle bursts
 * - Disables non-essential audio synthesis
 * - Prefers compact SVG icons over heavy illustrations
 */

import { useState, useEffect } from 'react';

const DATA_SAVER_KEY = 'jifuno_data_saver_mode';

export function isDataSaverEnabled(): boolean {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(DATA_SAVER_KEY);
      if (saved !== null) {
        return saved === 'true';
      }
    }

    if (typeof navigator !== 'undefined') {
      const connection = (navigator as any)?.connection;
      if (connection && typeof connection.saveData === 'boolean') {
        return connection.saveData;
      }
    }
  } catch (_) {}

  return false;
}

export function setDataSaverEnabled(enabled: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DATA_SAVER_KEY, String(enabled));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('jifuno_data_saver_changed'));
      }
    }
  } catch (_) {}
}

export function useDataSaver(): boolean {
  const [dataSaver, setDataSaver] = useState<boolean>(isDataSaverEnabled());

  useEffect(() => {
    const handleUpdate = () => {
      setDataSaver(isDataSaverEnabled());
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('jifuno_data_saver_changed', handleUpdate);
      window.addEventListener('storage', handleUpdate);

      return () => {
        window.removeEventListener('jifuno_data_saver_changed', handleUpdate);
        window.removeEventListener('storage', handleUpdate);
      };
    }
  }, []);

  return dataSaver;
}
