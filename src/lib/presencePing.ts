export interface DeviceSummary {
  device: 'Điện thoại' | 'Máy tính bảng' | 'Máy tính';
  os: string;
  browser: string;
}

const SESSION_KEY = 'french_study_sid';

export function detectDeviceSummary(userAgent: string): DeviceSummary {
  const ua = userAgent || '';

  const isTablet = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua));
  const isPhone = !isTablet && /Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua);
  const device: DeviceSummary['device'] = isTablet
    ? 'Máy tính bảng'
    : isPhone
      ? 'Điện thoại'
      : 'Máy tính';

  let os = 'Khác';
  if (/iPhone|iPad|iPod/i.test(ua)) {
    os = 'iOS';
  } else if (/Android/i.test(ua)) {
    os = 'Android';
  } else if (/Windows/i.test(ua)) {
    os = 'Windows';
  } else if (/Mac OS X|Macintosh/i.test(ua)) {
    os = 'macOS';
  } else if (/Linux/i.test(ua)) {
    os = 'Linux';
  }

  let browser = 'Khác';
  if (/Edg\//i.test(ua)) {
    browser = 'Edge';
  } else if (/OPR\/|Opera/i.test(ua)) {
    browser = 'Opera';
  } else if (/Firefox\/|FxiOS\//i.test(ua)) {
    browser = 'Firefox';
  } else if (/Chrome\/|CriOS\//i.test(ua)) {
    browser = 'Chrome';
  } else if (/Safari\//i.test(ua)) {
    browser = 'Safari';
  }

  return { device, os, browser };
}

function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sid-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateSessionId(storage?: Storage): string {
  const store = storage ?? (typeof window !== 'undefined' ? window.sessionStorage : undefined);
  if (!store) {
    return generateSessionId();
  }
  try {
    const existing = store.getItem(SESSION_KEY);
    if (existing && existing.trim()) {
      return existing;
    }
    const created = generateSessionId();
    store.setItem(SESSION_KEY, created);
    return created;
  } catch {
    return generateSessionId();
  }
}

export interface SendPresenceOptions {
  userAgent?: string;
  fetchImpl?: typeof fetch;
  sessionId?: string;
}

export async function sendPresencePing(
  endpoint: string,
  options: SendPresenceOptions = {}
): Promise<boolean> {
  const trimmed = endpoint.trim().replace(/\/+$/, '');
  if (!trimmed) {
    return false;
  }

  const fetchFn = options.fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined);
  if (!fetchFn) {
    return false;
  }

  const ua = options.userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const summary = detectDeviceSummary(ua);
  const sid = options.sessionId ?? getOrCreateSessionId();

  try {
    const response = await fetchFn(`${trimmed}/ping`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sid,
        device: summary.device,
        os: summary.os,
        browser: summary.browser,
      }),
      keepalive: true,
    });
    return response.ok;
  } catch {
    return false;
  }
}

export function startPresenceHeartbeat(
  endpoint: string | undefined,
  intervalMs = 90_000
): () => void {
  const trimmed = endpoint?.trim() ?? '';
  if (!trimmed || typeof document === 'undefined' || typeof window === 'undefined') {
    return () => {};
  }

  const pingIfVisible = () => {
    if (document.visibilityState === 'visible') {
      void sendPresencePing(trimmed);
    }
  };

  pingIfVisible();
  const timerId = window.setInterval(pingIfVisible, intervalMs);
  document.addEventListener('visibilitychange', pingIfVisible);

  return () => {
    window.clearInterval(timerId);
    document.removeEventListener('visibilitychange', pingIfVisible);
  };
}
