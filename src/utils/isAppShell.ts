/**
 * Detects when the app is running inside an installed app wrapper:
 * - Android APK (TWA via android-app:// referrer or WebView ; wv)
 * - Windows/Desktop EXE (Electron / Nativefier)
 * - Installed PWA (standalone / fullscreen / minimal-ui display-mode)
 * - Explicit launch query (?app=1 or ?source=pwa)
 */
export function isInstalledApp(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    if (window.matchMedia?.('(display-mode: standalone)').matches) return true;
    if (window.matchMedia?.('(display-mode: fullscreen)').matches) return true;
    if (window.matchMedia?.('(display-mode: minimal-ui)').matches) return true;
  } catch {
    // ignore
  }

  if ((window.navigator as unknown as { standalone?: boolean }).standalone === true) {
    return true;
  }

  if (typeof document !== 'undefined' && document.referrer.startsWith('android-app://')) {
    return true;
  }

  const ua = window.navigator.userAgent || '';
  if (/\bElectron\b/i.test(ua)) return true;
  if (/; wv\)/i.test(ua)) return true;

  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('app') === '1' || params.get('source') === 'pwa') return true;
  } catch {
    // ignore
  }

  return false;
}
