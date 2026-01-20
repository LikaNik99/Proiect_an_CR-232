// Utilitar pentru detecție automată a URL-ului API-ului
export const getApiUrl = () => {
  // Dacă window nu este disponibil (ex: during SSR), folosește localhost
  if (typeof window === 'undefined') {
    return 'http://localhost:5000/api';
  }

  // Dacă este specificat explicit în .env, folosește acel URL
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL;
  }

  const { protocol, hostname } = window.location;
  const apiPort = process.env.REACT_APP_API_PORT || '5000';

  // Dacă aplicația este accesată printr-un IP din rețea (ex: 192.168.x.x)
  // PRIORITATE: Verifică mai întâi IP-ul, apoi localhost
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(hostname)) {
    const apiUrl = `${protocol}//${hostname}:${apiPort}/api`;
    if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
      console.log('[event-photo-app] API URL (IP detectat):', apiUrl);
      console.log('[event-photo-app] Current location:', window.location.href);
    }
    return apiUrl;
  }

  // Dacă aplicația rulează local
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    const apiUrl = `${protocol}//${hostname}:${apiPort}/api`;
    if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
      console.log('[event-photo-app] API URL (localhost):', apiUrl);
    }
    return apiUrl;
  }

  // Dacă aplicația este accesată printr-un domeniu
  // Dacă este HTTPS, presupunem că există un reverse proxy care redirecționează către backend
  if (protocol === 'https:') {
    return `${protocol}//${hostname}/api`;
  }

  // Fallback pentru alte cazuri
  return `${protocol}//${hostname}:${apiPort}/api`;
};

// NU folosi această variabilă statică - folosește getApiUrl() în loc!
// Această variabilă este calculată o singură dată la import, nu dinamic
let _cachedApiUrl = null;
export const API_URL = (() => {
  // Calculează la prima accesare, nu la import
  if (!_cachedApiUrl) {
    _cachedApiUrl = getApiUrl();
  }
  return _cachedApiUrl;
})();

// Log doar în development
if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  // Log la fiecare apel pentru debugging
  const currentApiUrl = getApiUrl();
  console.log('[event-photo-app] API URL (dinamic):', currentApiUrl);
  console.log('[event-photo-app] Current location:', window.location.href);
  console.log('[event-photo-app] Hostname:', window.location.hostname);
}

