import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export const OfflineIndicator: React.FC = () => {
  const { lang } = useLanguage();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#92400E] px-3.5 py-2 text-xs font-semibold text-white shadow-lg border border-[#F59E0B]/40">
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>
        {lang === 'bn'
          ? 'অফলাইন মোড — ইন্টারনেট সংযোগ বিচ্ছিন্ন'
          : 'Offline Mode — No internet connection'}
      </span>
    </div>
  );
};
