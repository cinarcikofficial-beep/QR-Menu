const MYMEMORY_URL = 'https://api.mymemory.translated.net/get';
const CACHE_PREFIX = 'tr_cache_';

function getCached(text: string, targetLang: string): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(CACHE_PREFIX + targetLang + '_' + text.trim().toLowerCase());
}

function setCache(text: string, translated: string, targetLang: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CACHE_PREFIX + targetLang + '_' + text.trim().toLowerCase(), translated);
  } catch {}
}

async function translateWithTimeout(text: string, targetLang: string, timeoutMs = 5000): Promise<string> {
  const cached = getCached(text, targetLang);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const params = new URLSearchParams({
      q: text.slice(0, 500),
      langpair: `tr|${targetLang}`,
    });

    const response = await fetch(`${MYMEMORY_URL}?${params}`, { signal: controller.signal });
    clearTimeout(timer);

    if (!response.ok) return text;

    const data = await response.json();
    if (data.responseStatus === 200 && data.responseData?.translatedText) {
      const result = data.responseData.translatedText;
      setCache(text, result, targetLang);
      return result;
    }
    return text;
  } catch {
    clearTimeout(timer);
    return text;
  }
}

async function parallelMap<T, R>(items: T[], fn: (item: T) => Promise<R>, concurrency: number): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let index = 0;

  async function worker() {
    while (index < items.length) {
      const i = index++;
      results[i] = await fn(items[i]);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

export type TargetLang = 'en' | 'ar' | 'ru';

export async function translateBatch(texts: string[], targetLang: TargetLang = 'en'): Promise<Map<string, string>> {
  const results = new Map<string, string>();
  const toTranslate: string[] = [];

  texts.forEach((text) => {
    if (!text || text.trim() === '') {
      results.set(text, text);
      return;
    }
    const cached = getCached(text, targetLang);
    if (cached) {
      results.set(text, cached);
    } else {
      if (!toTranslate.includes(text)) {
        toTranslate.push(text);
      }
    }
  });

  if (toTranslate.length === 0) return results;

  const translated = await parallelMap(toTranslate, (text) => translateWithTimeout(text, targetLang, 5000), 5);

  toTranslate.forEach((original, i) => {
    results.set(original, translated[i]);
  });

  return results;
}
