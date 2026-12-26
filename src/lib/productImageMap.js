// src/lib/productImageMap.js
const GENERIC_PATHS = new Set([
  '',
  '/shop-logo.jpg',
  '/product-placeholder.svg',
  '/images/shop_banner.jpg',
  '/images/shop_logo.jpg',
  '/images/prod_ahuja_nba15_3.jpg',
  '/images/prod_ahuja_wp225.jpg',
  '/images/prod_ahuja_nba30wl.jpg',
  '/images/prod_htc_at115.jpg',
  '/images/prod_htc_at213.jpg',
  '/images/prod_philips_bt1215.jpg'
]);

export function resolveSmartProductImage(prod) {
  if (!prod) return '/shop-logo.jpg';
  const current = String(prod.imageBase64 || prod.image || '').trim();
  if (current.startsWith('data:image')) return current;
  const nl = String(prod.name || '').toLowerCase();
  let exact = '';
  if (nl.includes('olc-302') || nl.includes('olc 302')) exact = '/images/prod_ajanta_olc302.jpg';
  else if (nl.includes('olc-104') || nl.includes('olc 104')) exact = '/images/prod_ajanta_olc104.jpg';
  else if (nl.includes('olc-105') || nl.includes('olc 105')) exact = '/images/prod_ajanta_olc105.jpg';
  else if (nl.includes('olc-30') || nl.includes('olc 30')) exact = '/images/prod_ajanta_olc30.jpg';
  else if (nl.includes('olc-40') || nl.includes('olc 40')) exact = '/images/prod_ajanta_olc40.jpg';
  else if (nl.includes('nba-20dp') || nl.includes('nba 20dp')) exact = '/images/prod_ahuja_nba20dp.jpg';
  else if (nl.includes('m62vp')) exact = '/images/prod_mz_m62vp.jpg';
  else if (nl.includes('mz vocal')) exact = '/images/prod_mz_vocal_mic.jpg';
  else if (nl.includes('supertone')) exact = '/images/prod_supertone_mic.jpg';
  else if (nl.includes('haiden') || nl.includes('hy-898') || nl.includes('hy898')) exact = '/images/prod_hayden_hy898.jpg';
  else if (nl.includes('easter')) exact = '/images/prod_bt_speaker.jpg';
  else if (nl.includes('gemei')) exact = '/images/prod_gemei_3in1.jpg';
  else if (nl.includes('kubra') || nl.includes('1991b')) exact = '/images/prod_kubra_kb1991b.jpg';
  else if (nl.includes('htc 1600')) exact = '/images/prod_htc_1600.jpg';
  else if (nl.includes('at-509') || nl.includes('at509')) exact = '/images/prod_htc_at509.jpg';
  else if (nl.includes('at-538') || nl.includes('at538')) exact = '/images/prod_htc_at538.jpg';
  else if (nl.includes('bt-3101') || nl.includes('bt3101')) exact = '/images/prod_philips_bt3101.jpg';
  else if (nl.includes('hd-8008') || nl.includes('hd8008')) exact = '/images/prod_rocklight_hd8008.jpg';
  else if (nl.includes('rc 1002') || nl.includes('rc1002')) exact = '/images/prod_rocklight_rc.jpg';
  else if (nl.includes('rc9176') || nl.includes('rc 9176')) exact = '/images/prod_rocklight_clipper.jpg';
  else if (nl.includes('boli shaver')) exact = '/images/prod_rocklight_clipper.jpg';
  else if (nl.includes('laptop')) exact = '/images/prod_laptop.jpg';
  else if (nl.includes('watch')) exact = '/images/prod_steel_watch.jpg';
  else if (nl.includes('speaker') && !nl.includes('ahuja')) exact = '/images/prod_bt_speaker.jpg';

  if (exact && GENERIC_PATHS.has(current)) return exact;
  return current || exact || '/shop-logo.jpg';
}
