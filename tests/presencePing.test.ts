import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  detectDeviceSummary,
  getOrCreateSessionId,
  sendPresencePing,
  startPresenceHeartbeat,
} from '../src/lib/presencePing';

describe('presencePing', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('classifies mobile, tablet, and desktop user agents cleanly', () => {
    expect(
      detectDeviceSummary(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
      )
    ).toEqual({ device: 'Điện thoại', os: 'iOS', browser: 'Safari' });

    expect(
      detectDeviceSummary(
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
      )
    ).toEqual({ device: 'Điện thoại', os: 'Android', browser: 'Chrome' });

    expect(
      detectDeviceSummary(
        'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/126.0 Mobile/15E148 Safari/605.1.15'
      )
    ).toEqual({ device: 'Máy tính bảng', os: 'iOS', browser: 'Firefox' });

    expect(
      detectDeviceSummary(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'
      )
    ).toEqual({ device: 'Máy tính', os: 'Windows', browser: 'Edge' });

    expect(
      detectDeviceSummary('Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0')
    ).toEqual({ device: 'Máy tính', os: 'Linux', browser: 'Firefox' });
  });

  it('reuses session ID in Storage and falls back safely when Storage throws', () => {
    const store = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => store.clear(),
      key: () => null,
      length: 0,
    } as Storage;

    const first = getOrCreateSessionId(fakeStorage);
    const second = getOrCreateSessionId(fakeStorage);
    expect(first).toBe(second);
    expect(first.length).toBeGreaterThan(5);

    const brokenStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceeded');
      },
    } as unknown as Storage;
    expect(getOrCreateSessionId(brokenStorage).length).toBeGreaterThan(5);
  });

  it('returns false immediately when endpoint is empty and catches network errors without throwing', async () => {
    const fetchMock = vi.fn<typeof fetch>();
    expect(await sendPresencePing('   ', { fetchImpl: fetchMock })).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();

    fetchMock.mockResolvedValueOnce(new Response('ok', { status: 200 }));
    const ok = await sendPresencePing('https://example.workers.dev/', {
      fetchImpl: fetchMock,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) Safari/605.1.15',
      sessionId: 'sid-test-1',
    });
    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://example.workers.dev/ping',
      expect.objectContaining({
        method: 'POST',
        keepalive: true,
        body: JSON.stringify({
          sid: 'sid-test-1',
          device: 'Máy tính',
          os: 'macOS',
          browser: 'Safari',
        }),
      })
    );

    fetchMock.mockRejectedValueOnce(new Error('Offline'));
    expect(
      await sendPresencePing('https://example.workers.dev', {
        fetchImpl: fetchMock,
        sessionId: 'sid-test-2',
      })
    ).toBe(false);
  });

  it('returns no-op cleanup when endpoint is unset and respects visibility/interval when configured', () => {
    const noop = startPresenceHeartbeat(undefined);
    noop();

    vi.useFakeTimers();
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response('ok', { status: 200 }));
    const listeners = new Map<string, () => void>();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', {
      setInterval: globalThis.setInterval.bind(globalThis),
      clearInterval: globalThis.clearInterval.bind(globalThis),
    });
    vi.stubGlobal('document', {
      visibilityState: 'visible',
      addEventListener: (event: string, fn: () => void) => listeners.set(event, fn),
      removeEventListener: (event: string) => listeners.delete(event),
    });

    const stop = startPresenceHeartbeat('https://example.workers.dev', 60_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(60_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    stop();
    expect(listeners.size).toBe(0);
    vi.advanceTimersByTime(120_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });
});
