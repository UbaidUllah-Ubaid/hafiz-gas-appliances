const SITE_URL = 'https://hafiz-gas-appliances-backend.vercel.app';
const API_URL = 'https://hafiz-gas-appliances.onrender.com/api/products';

function escapeXml(value) {
  return String(value).replace(/[<>&'"]/g, char => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;'
  })[char]);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).send('Method Not Allowed');
  }

  try {
    const firstResponse = await fetch(`${API_URL}?page=1&limit=100`);

    if (!firstResponse.ok) {
      throw new Error('Products API request failed');
    }

    const firstPage = await firstResponse.json();
    const products = [...(firstPage.data || [])];
    const totalPages = Number(firstPage.pagination?.totalPages || 1);

    for (let page = 2; page <= totalPages; page++) {
      const response = await fetch(`${API_URL}?page=${page}&limit=100`);

      if (!response.ok) {
        throw new Error(`Products page ${page} failed`);
      }

      const result = await response.json();
      products.push(...(result.data || []));
    }

    const urls = [
      `${SITE_URL}/`,
      `${SITE_URL}/products`,
      ...products
        .filter(product => product.is_published && product.id)
        .map(product => `${SITE_URL}/products/${product.id}`)
    ];

    const uniqueUrls = [...new Set(urls)];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${uniqueUrls.map(url => `  <url>
    <loc>${escapeXml(url)}</loc>
  </url>`).join('\n')}
</urlset>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');

    return res.status(200).send(xml);
  } catch (error) {
    console.error('Sitemap error:', error);
    return res.status(500).send('Unable to generate sitemap');
  }
};