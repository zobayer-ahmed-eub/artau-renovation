require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

const db = require('./db');
const initDb = require('./initDb');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

const clientDist = path.join(__dirname, '..', 'client', 'dist');
const SITE_URL = (process.env.SITE_URL || 'https://artaurenovation.com.au').replace(/\/$/, '');
const legacyServiceSlugs = new Set(['painting', 'renovation', 'handyman']);

const normalizeOrigin = (value = '') => String(value).trim().replace(/\/$/, '');
const servicePath = slug => legacyServiceSlugs.has(slug) ? `/${slug}` : `/services/${slug}`;
const absoluteUrl = (value = '') => {
  const clean = String(value || '').trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  return `${SITE_URL}${clean.startsWith('/') ? '' : '/'}${clean}`;
};

app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));

const allowedOrigins = new Set([
  'https://artaurenovation.com.au',
  'https://www.artaurenovation.com.au',
  normalizeOrigin(SITE_URL),
]);
for (const origin of String(process.env.CLIENT_URL || '').split(',')) {
  const normalized = normalizeOrigin(origin);
  if (normalized) allowedOrigins.add(normalized);
}
if (process.env.NODE_ENV !== 'production') {
  allowedOrigins.add('http://localhost:5173');
  allowedOrigins.add('http://127.0.0.1:5173');
}

app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    const normalized = normalizeOrigin(origin);
    if (allowedOrigins.has(normalized)) return callback(null, true);
    console.warn(`Blocked CORS origin: ${origin}`);
    const error = new Error('Origin not allowed');
    error.code = 'CORS_NOT_ALLOWED';
    error.status = 403;
    callback(error);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '8mb' }));
app.use(express.urlencoded({ extended: true, limit: '8mb' }));

const publicLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false });
const adminLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 120, standardHeaders: true, legacyHeaders: false });
app.use('/api/admin', adminLimiter, adminRoutes);
app.use('/api', publicLimiter, publicRoutes);

const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]));
const jsonSafe = obj => JSON.stringify(obj).replace(/</g, '\\u003c');

async function getSettings() {
  try {
    const [rows] = await db.query('SELECT setting_key,setting_value FROM site_settings');
    return Object.fromEntries(rows.map(r => [r.setting_key, r.setting_value]));
  } catch (error) {
    console.warn('Could not load site settings for SEO:', error.message);
    return { business_name: 'ARTAU Painting & Renovation', service_area: 'Australia', currency: 'AUD', logo_url: '/brand/artau-logo.jpg' };
  }
}

async function pageData(pathname) {
  const pages = {
    '/': {
      title: 'ARTAU Painting & Renovation | Painting, Renovation & Handyman',
      description: 'ARTAU Painting & Renovation provides professional painting, renovation and handyman services for Australian homes and businesses. Request a free quote.',
    },
    '/products': {
      title: 'Book Services & Packages | ARTAU Painting & Renovation',
      description: 'Browse and book ARTAU painting, renovation and handyman service packages with current pricing and availability.',
    },
    '/projects': {
      title: 'Painting & Renovation Projects | ARTAU',
      description: 'View painting, renovation and handyman projects completed by ARTAU Painting & Renovation.',
    },
    '/gallery': {
      title: 'Painting & Renovation Gallery | ARTAU',
      description: 'Browse ARTAU Painting & Renovation project and workmanship photos.',
    },
    '/about': {
      title: 'About ARTAU Painting & Renovation',
      description: 'Learn about ARTAU Painting & Renovation, an Australian painting, renovation and handyman service focused on practical workmanship and clear communication.',
    },
    '/contact': {
      title: 'Request a Free Quote | ARTAU Painting & Renovation',
      description: 'Contact ARTAU Painting & Renovation for a painting, renovation or handyman quote. Tell us about your job and preferred timing.',
    },
    '/cart': { title: 'Booking Cart | ARTAU', description: 'Review your ARTAU booking selection.', noindex: true },
    '/checkout': { title: 'Complete Booking | ARTAU', description: 'Send your ARTAU booking request.', noindex: true },
  };

  if (pathname.startsWith('/admin')) return { title: 'ARTAU Admin', description: '', noindex: true };

  const serviceSlug = pathname.startsWith('/services/')
    ? pathname.split('/')[2]
    : legacyServiceSlugs.has(pathname.slice(1)) ? pathname.slice(1) : '';

  if (serviceSlug) {
    try {
      const [rows] = await db.query('SELECT * FROM services WHERE slug=? AND active=1 LIMIT 1', [serviceSlug]);
      if (rows.length) {
        const service = rows[0];
        return {
          title: service.seo_title || `${service.title} | ARTAU Painting & Renovation`,
          description: service.seo_description || service.short_description || `${service.title} services from ARTAU Painting & Renovation.`,
          service,
        };
      }
    } catch (error) {
      console.warn('Service SEO lookup failed:', error.message);
    }
    return { title: 'Service not found | ARTAU', description: '', noindex: true };
  }

  if (pathname.startsWith('/products/')) {
    const slug = pathname.split('/')[2];
    try {
      const [rows] = await db.query('SELECT * FROM products WHERE slug=? AND active=1 LIMIT 1', [slug]);
      if (rows.length) {
        const product = rows[0];
        return {
          title: `${product.name} | ARTAU Painting & Renovation`,
          description: product.short_description || `Book ${product.name} with ARTAU Painting & Renovation.`,
          product,
        };
      }
    } catch (error) {
      console.warn('Product SEO lookup failed:', error.message);
    }
    return { title: 'Package not found | ARTAU', description: '', noindex: true };
  }

  return pages[pathname] || { title: 'ARTAU Painting & Renovation', description: 'Painting, renovation and handyman services in Australia.', noindex: true };
}

function schemaFor(pathname, settings, meta) {
  const businessName = settings.business_name || 'ARTAU Painting & Renovation';
  const serviceArea = settings.service_area || 'Australia';
  const currency = settings.currency || 'AUD';
  const business = {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    '@id': `${SITE_URL}/#business`,
    name: businessName,
    url: SITE_URL,
    logo: absoluteUrl(settings.logo_url || '/brand/artau-logo.jpg'),
    image: `${SITE_URL}/brand/og-artau.jpg`,
    description: 'Painting, renovation and handyman services for Australian homes and businesses.',
    areaServed: serviceArea,
  };
  if (settings.phone) business.telephone = settings.phone;
  if (settings.email) business.email = settings.email;
  const sameAs = [settings.facebook, settings.instagram].filter(Boolean);
  if (sameAs.length) business.sameAs = sameAs;

  const schemas = [business, {
    '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: businessName,
    publisher: { '@id': `${SITE_URL}/#business` },
  }];

  if (meta.service) {
    const s = meta.service;
    const schema = {
      '@context': 'https://schema.org', '@type': 'Service', name: s.title,
      description: s.seo_description || s.short_description || '',
      provider: { '@id': `${SITE_URL}/#business` }, areaServed: serviceArea, url: `${SITE_URL}${pathname}`,
    };
    const image = absoluteUrl(s.image);
    if (image) schema.image = image;
    if (Number(s.starting_price) > 0) {
      schema.offers = {
        '@type': 'Offer', priceCurrency: currency, price: Number(s.starting_price).toFixed(2),
        description: `${s.price_label || 'From'} price per ${s.price_unit || 'job'}`, url: `${SITE_URL}${pathname}`,
      };
    }
    schemas.push(schema);
  }

  if (pathname === '/products') schemas.push({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'ARTAU bookable services and packages', url: `${SITE_URL}/products` });

  if (meta.product) {
    const p = meta.product;
    const price = Number(p.sale_price) > 0 ? p.sale_price : p.price;
    const schema = {
      '@context': 'https://schema.org', '@type': 'Product', name: p.name,
      description: p.short_description || p.description || '', sku: `ARTAU-${p.id}`,
      url: `${SITE_URL}/products/${p.slug}`, brand: { '@type': 'Brand', name: 'ARTAU' },
      category: p.category || 'Home improvement service',
    };
    const image = absoluteUrl(p.image);
    if (image) schema.image = image;
    if (Number(price) > 0) schema.offers = {
      '@type': 'Offer', url: `${SITE_URL}/products/${p.slug}`, priceCurrency: currency,
      price: Number(price).toFixed(2),
      availability: Number(p.stock_tracking) === 1 && Number(p.stock_qty) <= 0 ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
    };
    schemas.push(schema);
  }

  if (pathname === '/about') schemas.push({ '@context': 'https://schema.org', '@type': 'AboutPage', url: `${SITE_URL}/about`, name: 'About ARTAU Painting & Renovation' });
  if (pathname === '/contact') schemas.push({ '@context': 'https://schema.org', '@type': 'ContactPage', url: `${SITE_URL}/contact`, name: 'Contact ARTAU Painting & Renovation' });

  const crumbs = pathname === '/' ? [] : pathname.split('/').filter(Boolean);
  if (crumbs.length) {
    const elements = [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL }];
    if (crumbs[0] === 'products' && crumbs[1]) {
      elements.push(
        { '@type': 'ListItem', position: 2, name: 'Book / Shop', item: `${SITE_URL}/products` },
        { '@type': 'ListItem', position: 3, name: meta.product?.name || crumbs[1], item: `${SITE_URL}${pathname}` },
      );
    } else if (crumbs[0] === 'services' && crumbs[1]) {
      elements.push({ '@type': 'ListItem', position: 2, name: meta.service?.title || crumbs[1], item: `${SITE_URL}${pathname}` });
    } else {
      elements.push({ '@type': 'ListItem', position: 2, name: meta.service?.title || crumbs[0][0].toUpperCase() + crumbs[0].slice(1), item: `${SITE_URL}/${crumbs[0]}` });
    }
    schemas.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: elements });
  }
  return schemas;
}

async function buildHead(pathname, settings) {
  const meta = await pageData(pathname);
  const canonical = `${SITE_URL}${pathname === '/' ? '/' : pathname}`;
  const socialImage = `${SITE_URL}/brand/og-artau.jpg`;
  const robots = meta.noindex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large';
  const verification = process.env.GOOGLE_SITE_VERIFICATION
    ? `<meta name="google-site-verification" content="${esc(process.env.GOOGLE_SITE_VERIFICATION)}" />` : '';
  const structuredData = schemaFor(pathname, settings, meta)
    .map(schema => `<script type="application/ld+json">${jsonSafe(schema)}</script>`).join('\n');
  const analytics = process.env.GA_MEASUREMENT_ID ? `
<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(process.env.GA_MEASUREMENT_ID)}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(process.env.GA_MEASUREMENT_ID)}');</script>` : '';

  return `<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}" />
<meta name="robots" content="${robots}" />
<link rel="canonical" href="${canonical}" />
<meta property="og:locale" content="en_AU" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="ARTAU Painting & Renovation" />
<meta property="og:title" content="${esc(meta.title)}" />
<meta property="og:description" content="${esc(meta.description)}" />
<meta property="og:url" content="${canonical}" />
<meta property="og:image" content="${socialImage}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="ARTAU Painting & Renovation" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(meta.title)}" />
<meta name="twitter:description" content="${esc(meta.description)}" />
<meta name="twitter:image" content="${socialImage}" />
${verification}\n${structuredData}\n${analytics}`;
}

app.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin\nDisallow: /cart\nDisallow: /checkout\n\nSitemap: ${SITE_URL}/sitemap.xml\n`));

app.get('/sitemap.xml', async (req, res, next) => {
  try {
    const staticRoutes = ['/', '/products', '/projects', '/gallery', '/about', '/contact'];
    let serviceRoutes = [], productRoutes = [];
    try {
      const [services] = await db.query('SELECT slug FROM services WHERE active=1 ORDER BY sort_order,id');
      serviceRoutes = services.map(s => servicePath(s.slug));
    } catch (error) { console.warn('Could not add services to sitemap:', error.message); }
    try {
      const [products] = await db.query('SELECT slug FROM products WHERE active=1 ORDER BY id');
      productRoutes = products.map(p => `/products/${p.slug}`);
    } catch (error) { console.warn('Could not add products to sitemap:', error.message); }
    const routes = [...new Set([...staticRoutes, ...serviceRoutes, ...productRoutes])];
    const lastmod = new Date().toISOString().slice(0, 10);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map((route, index) => `<url><loc>${SITE_URL}${route}</loc><lastmod>${lastmod}</lastmod><changefreq>${index === 0 ? 'weekly' : 'monthly'}</changefreq><priority>${index === 0 ? '1.0' : route.startsWith('/products/') ? '0.7' : '0.8'}</priority></url>`).join('')}</urlset>`;
    res.type('application/xml').send(xml);
  } catch (error) { next(error); }
});

app.get('/health', (req, res) => res.json({ ok: true, service: 'ARTAU' }));

if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist, { index: false, maxAge: '1h' }));
  app.get('*', async (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    try {
      const html = fs.readFileSync(path.join(clientDist, 'index.html'), 'utf8');
      const settings = await getSettings();
      res.type('html').send(html.replace('<!--SEO_HEAD-->', await buildHead(req.path, settings)));
    } catch (error) { next(error); }
  });
} else {
  console.warn(`Client build not found at: ${clientDist}`);
}

app.use((err, req, res, next) => {
  if (err?.code === 'CORS_NOT_ALLOWED') return res.status(403).json({ message: 'Origin not allowed' });
  console.error(err);
  return res.status(err?.status || 500).json({ message: err?.status && err.status < 500 ? err.message : 'Server error' });
});

async function start() {
  try {
    await initDb();
    const port = Number(process.env.PORT || 5000);
    app.listen(port, () => {
      console.log(`ARTAU running on port ${port}`);
      console.log(`SITE_URL: ${SITE_URL}`);
      console.log(`CORS allowed origins: ${[...allowedOrigins].join(', ')}`);
    });
  } catch (error) {
    console.error('ARTAU startup failed:', error);
    process.exit(1);
  }
}

start();
