// Utilitar pentru cache local (localStorage)
// Salvează datele pentru a permite funcționarea fără backend

const CACHE_PREFIX = 'event_photo_app_';
const CACHE_KEYS = {
  EVENTS: 'events',
  EVENT_STATS: 'event_stats_',
  UPLOADS: 'uploads_',
  LAST_UPDATE: 'last_update',
  BACKEND_STATUS: 'backend_status'
};

// Timpul de expirare pentru cache (24 ore)
const CACHE_EXPIRY = 24 * 60 * 60 * 1000;

/**
 * Salvează date în cache cu timestamp
 */
export const saveToCache = (key, data) => {
  try {
    const cacheData = {
      data,
      timestamp: Date.now()
    };
    localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(cacheData));
    return true;
  } catch (error) {
    console.error('Eroare la salvarea în cache:', error);
    return false;
  }
};

/**
 * Obține date din cache dacă nu au expirat
 */
export const getFromCache = (key, maxAge = CACHE_EXPIRY) => {
  try {
    const cached = localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!cached) return null;

    const cacheData = JSON.parse(cached);
    const age = Date.now() - cacheData.timestamp;

    if (age > maxAge) {
      // Cache expirat - șterge
      localStorage.removeItem(`${CACHE_PREFIX}${key}`);
      return null;
    }

    return cacheData.data;
  } catch (error) {
    console.error('Eroare la citirea din cache:', error);
    return null;
  }
};

/**
 * Verifică dacă există date în cache (fără a le citi)
 */
export const hasCache = (key) => {
  try {
    return localStorage.getItem(`${CACHE_PREFIX}${key}`) !== null;
  } catch {
    return false;
  }
};

/**
 * Șterge un item din cache
 */
export const removeFromCache = (key) => {
  try {
    localStorage.removeItem(`${CACHE_PREFIX}${key}`);
    return true;
  } catch (error) {
    console.error('Eroare la ștergerea din cache:', error);
    return false;
  }
};

/**
 * Șterge tot cache-ul
 */
export const clearCache = () => {
  try {
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith(CACHE_PREFIX)) {
        localStorage.removeItem(key);
      }
    });
    return true;
  } catch (error) {
    console.error('Eroare la ștergerea cache-ului:', error);
    return false;
  }
};

/**
 * Salvează evenimente în cache
 */
export const cacheEvents = (events) => {
  saveToCache(CACHE_KEYS.EVENTS, events);
  updateLastUpdate();
};

/**
 * Obține evenimente din cache
 */
export const getCachedEvents = () => {
  return getFromCache(CACHE_KEYS.EVENTS) || [];
};

/**
 * Salvează statistici pentru un eveniment
 */
export const cacheEventStats = (eventId, stats) => {
  saveToCache(`${CACHE_KEYS.EVENT_STATS}${eventId}`, stats);
};

/**
 * Obține statistici pentru un eveniment din cache
 */
export const getCachedEventStats = (eventId) => {
  return getFromCache(`${CACHE_KEYS.EVENT_STATS}${eventId}`);
};

/**
 * Salvează upload-uri pentru un eveniment
 */
export const cacheUploads = (eventId, uploads) => {
  saveToCache(`${CACHE_KEYS.UPLOADS}${eventId}`, uploads);
};

/**
 * Obține upload-uri pentru un eveniment din cache
 */
export const getCachedUploads = (eventId) => {
  return getFromCache(`${CACHE_KEYS.UPLOADS}${eventId}`) || [];
};

/**
 * Actualizează timestamp-ul ultimei actualizări
 */
export const updateLastUpdate = () => {
  saveToCache(CACHE_KEYS.LAST_UPDATE, Date.now());
};

/**
 * Obține timestamp-ul ultimei actualizări
 */
export const getLastUpdate = () => {
  return getFromCache(CACHE_KEYS.LAST_UPDATE);
};

/**
 * Formatează timestamp-ul pentru afișare
 */
export const formatLastUpdate = (timestamp) => {
  if (!timestamp) return 'Niciodată';
  
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now - date;
  
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return 'Acum';
  if (minutes < 60) return `Acum ${minutes} ${minutes === 1 ? 'minut' : 'minute'}`;
  if (hours < 24) return `Acum ${hours} ${hours === 1 ? 'oră' : 'ore'}`;
  return `Acum ${days} ${days === 1 ? 'zi' : 'zile'}`;
};

/**
 * Salvează statusul backend-ului
 */
export const setBackendStatus = (isOnline) => {
  saveToCache(CACHE_KEYS.BACKEND_STATUS, {
    isOnline,
    lastCheck: Date.now()
  });
};

/**
 * Obține statusul backend-ului
 */
export const getBackendStatus = () => {
  const status = getFromCache(CACHE_KEYS.BACKEND_STATUS, 60000); // 1 minut
  return status ? status.isOnline : null;
};

export { CACHE_KEYS };
