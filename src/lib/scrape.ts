export interface ProductPreview {
  title: string | null;
  description: string | null;
  image: string | null;
  price: number | null; // en euros
  store: string | null;
}

const STORES: Record<string, string> = {
  'amazon.': 'Amazon',
  'elcorteingles.': 'El Corte Inglés',
  'ikea.': 'IKEA',
  'zarahome.': 'Zara Home',
  'mediamarkt.': 'MediaMarkt',
  'leroymerlin.': 'Leroy Merlin',
  'fnac.': 'Fnac',
  'pccomponentes.': 'PcComponentes',
  'carrefour.': 'Carrefour',
  'westwing.': 'Westwing',
  'maisonsdumonde.': 'Maisons du Monde',
  'lecreuset.': 'Le Creuset',
};

export function storeFromUrl(url: string): string | null {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    for (const [key, name] of Object.entries(STORES)) if (host.includes(key)) return name;
    const base = host.split('.').slice(-2, -1)[0] ?? host;
    return base.charAt(0).toUpperCase() + base.slice(1);
  } catch {
    return null;
  }
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim();
}

function meta(html: string, names: string[]): string | null {
  for (const name of names) {
    const esc = name.replace(/[:.]/g, '\\$&');
    const re1 = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${esc}["'][^>]*content=["']([^"']+)["']`, 'i');
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name|itemprop)=["']${esc}["']`, 'i');
    const m = html.match(re1) ?? html.match(re2);
    if (m) return decode(m[1]);
  }
  return null;
}

function parsePrice(raw: unknown): number | null {
  if (raw == null) return null;
  let s = String(raw).replace(/[^\d.,]/g, '');
  if (!s) return null;
  // "1.299,99" -> 1299.99 ; "1,299.99" -> 1299.99 ; "29,99" -> 29.99
  if (s.includes(',') && s.includes('.')) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (s.includes(',')) {
    s = s.replace(',', '.');
  }
  const n = Number.parseFloat(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function jsonLdProduct(html: string): { name?: string; image?: string; price?: number; description?: string } {
  const blocks = html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const [, body] of blocks) {
    try {
      const data = JSON.parse(body);
      const items: any[] = Array.isArray(data) ? data : data['@graph'] ?? [data];
      for (const item of items) {
        const type = [].concat(item?.['@type'] ?? []).join(',');
        if (!/Product/i.test(type)) continue;
        const offers = [].concat(item.offers ?? []) as any[];
        const offer = offers[0] ?? {};
        const image = [].concat(item.image ?? [])[0] as any;
        return {
          name: item.name,
          description: item.description,
          image: typeof image === 'string' ? image : image?.url,
          price: parsePrice(offer.price ?? offer.lowPrice ?? offer.priceSpecification?.price) ?? undefined,
        };
      }
    } catch {
      /* JSON-LD inválido: ignorar */
    }
  }
  return {};
}

/** Lee la página del producto y extrae nombre, foto y precio. Algunas tiendas bloquean esto: entonces se rellena a mano. */
export async function previewProduct(url: string): Promise<ProductPreview> {
  const store = storeFromUrl(url);
  const empty = { title: null, description: null, image: null, price: null, store };
  let html: string;
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
        'Accept-Language': 'es-ES,es;q=0.9',
        Accept: 'text/html,application/xhtml+xml',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return empty;
    html = (await res.text()).slice(0, 1_500_000);
  } catch {
    return empty;
  }

  const ld = jsonLdProduct(html);
  const titleTag = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1];
  let image = ld.image ?? meta(html, ['og:image', 'og:image:secure_url', 'twitter:image', 'image']);
  if (image && !/^https?:/i.test(image)) {
    try {
      image = new URL(image, url).toString();
    } catch {
      image = null;
    }
  }

  return {
    title: ld.name ?? meta(html, ['og:title', 'twitter:title']) ?? (titleTag ? decode(titleTag) : null),
    description: ld.description ?? meta(html, ['og:description', 'description']),
    image: image ?? null,
    price:
      ld.price ??
      parsePrice(meta(html, ['product:price:amount', 'og:price:amount', 'price'])) ??
      null,
    store,
  };
}
