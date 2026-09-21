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

/* =====================================================
   HOSTINGER / EXPRESS SETTINGS
===================================================== */

app.set('trust proxy', 1);
app.disable('x-powered-by');

const clientDist = path.join(__dirname, '..', 'client', 'dist');

const SITE_URL = (
  process.env.SITE_URL || 'https://artaurenovation.com.au'
).replace(/\/$/, '');


/* =====================================================
   URL HELPERS
===================================================== */

const normalizeOrigin = (value = '') =>
  String(value).trim().replace(/\/$/, '');

const absoluteUrl = (value = '') => {
  const clean = String(value || '').trim();

  if (!clean) return '';

  if (/^https?:\/\//i.test(clean)) {
    return clean;
  }

  return `${SITE_URL}${clean.startsWith('/') ? '' : '/'}${clean}`;
};


/* =====================================================
   SECURITY
===================================================== */

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: false,
  })
);


/* =====================================================
   CORS
===================================================== */

const allowedOrigins = new Set();

allowedOrigins.add('https://artaurenovation.com.au');
allowedOrigins.add('https://www.artaurenovation.com.au');
allowedOrigins.add(normalizeOrigin(SITE_URL));


// Read additional domains from Hostinger CLIENT_URL
for (const origin of String(process.env.CLIENT_URL || '').split(',')) {
  const normalized = normalizeOrigin(origin);

  if (normalized) {
    allowedOrigins.add(normalized);
  }
}


// Allow local development only outside production
if (process.env.NODE_ENV !== 'production') {
  allowedOrigins.add('http://localhost:5173');
  allowedOrigins.add('http://127.0.0.1:5173');
}


app.use(
  cors({
    origin(origin, callback) {

      // Allow requests without Origin header
      if (!origin) {
        return callback(null, true);
      }

      const normalized = normalizeOrigin(origin);

      if (allowedOrigins.has(normalized)) {
        return callback(null, true);
      }

      console.warn(`Blocked CORS origin: ${origin}`);

      const error = new Error('Origin not allowed');

      error.code = 'CORS_NOT_ALLOWED';
      error.status = 403;

      return callback(error);
    },

    credentials: true,

    methods: [
      'GET',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
      'OPTIONS',
    ],

    allowedHeaders: [
      'Content-Type',
      'Authorization',
    ],
  })
);


/* =====================================================
   BODY PARSERS
===================================================== */

app.use(
  express.json({
    limit: '8mb',
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: '8mb',
  })
);


/* =====================================================
   RATE LIMITING
===================================================== */

const publicLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});


const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
});


// Admin first to avoid admin requests being counted twice
app.use(
  '/api/admin',
  adminLimiter,
  adminRoutes
);

app.use(
  '/api',
  publicLimiter,
  publicRoutes
);


/* =====================================================
   SEO HELPERS
===================================================== */

const esc = (s = '') =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;',
      })[c]
  );


const jsonSafe = (obj) =>
  JSON.stringify(obj).replace(/</g, '\\u003c');


/* =====================================================
   SITE SETTINGS
===================================================== */

async function getSettings() {

  try {

    const [rows] = await db.query(
      `
      SELECT
        setting_key,
        setting_value
      FROM site_settings
      `
    );

    return Object.fromEntries(
      rows.map((row) => [
        row.setting_key,
        row.setting_value,
      ])
    );

  } catch (error) {

    console.warn(
      'Could not load site settings for SEO:',
      error.message
    );

    return {
      business_name:
        'ARTAU Painting & Renovation',

      service_area:
        'Australia',

      currency:
        'AUD',

      logo_url:
        '/brand/artau-logo.jpg',
    };
  }
}


/* =====================================================
   PAGE SEO DATA
===================================================== */

async function pageData(pathname) {

  const pages = {

    '/': {
      title:
        'ARTAU Painting & Renovation | Painting, Renovation & Handyman',

      description:
        'ARTAU Painting & Renovation provides professional painting, renovation and handyman services for Australian homes and businesses. Request a free quote.',
    },


    '/products': {
      title:
        'Book Services & Packages | ARTAU Painting & Renovation',

      description:
        'Browse and book ARTAU painting, renovation and handyman service packages with current pricing and availability.',
    },


    '/projects': {
      title:
        'Painting & Renovation Projects | ARTAU',

      description:
        'View painting, renovation and handyman projects completed by ARTAU Painting & Renovation.',
    },


    '/gallery': {
      title:
        'Painting & Renovation Gallery | ARTAU',

      description:
        'Browse ARTAU Painting & Renovation project and workmanship photos.',
    },


    '/about': {
      title:
        'About ARTAU Painting & Renovation',

      description:
        'Learn about ARTAU Painting & Renovation, an Australian painting, renovation and handyman service focused on practical workmanship and clear communication.',
    },


    '/contact': {
      title:
        'Request a Free Quote | ARTAU Painting & Renovation',

      description:
        'Contact ARTAU Painting & Renovation for a painting, renovation or handyman quote. Tell us about your job and preferred timing.',
    },


    '/cart': {
      title:
        'Booking Cart | ARTAU',

      description:
        'Review your ARTAU booking selection.',

      noindex: true,
    },


    '/checkout': {
      title:
        'Complete Booking | ARTAU',

      description:
        'Send your ARTAU booking request.',

      noindex: true,
    },
  };


  /* -------------------------
     Admin
  ------------------------- */

  if (pathname.startsWith('/admin')) {

    return {
      title:
        'ARTAU Admin',

      description:
        '',

      noindex:
        true,
    };
  }


  /* -------------------------
     Dynamic Services
  ------------------------- */

  const legacyServiceSlugs = [
    'painting',
    'renovation',
    'handyman',
  ];


  const serviceSlug =
    pathname.startsWith('/services/')
      ? pathname.split('/')[2]
      : legacyServiceSlugs.includes(
          pathname.slice(1)
        )
        ? pathname.slice(1)
        : '';


  if (serviceSlug) {

    try {

      const [rows] = await db.query(
        `
        SELECT *
        FROM services
        WHERE slug = ?
          AND active = 1
        LIMIT 1
        `,
        [serviceSlug]
      );


      if (rows.length) {

        const service = rows[0];


        return {

          title:
            service.seo_title ||
            `${service.title} | ARTAU Painting & Renovation`,


          description:
            service.seo_description ||
            service.short_description ||
            `${service.title} services from ARTAU Painting & Renovation.`,


          service,
        };
      }

    } catch (error) {

      console.warn(
        'Service SEO lookup failed:',
        error.message
      );
    }


    return {

      title:
        'Service not found | ARTAU',

      description:
        '',

      noindex:
        true,
    };
  }


  /* -------------------------
     Product / Package SEO
  ------------------------- */

  if (pathname.startsWith('/products/')) {

    const slug =
      pathname.split('/')[2];


    try {

      const [rows] = await db.query(
        `
        SELECT *
        FROM products
        WHERE slug = ?
          AND active = 1
        LIMIT 1
        `,
        [slug]
      );


      if (rows.length) {

        const product =
          rows[0];


        return {

          title:
            `${product.name} | ARTAU Painting & Renovation`,


          description:
            product.short_description ||
            `Book ${product.name} with ARTAU Painting & Renovation.`,


          product,
        };
      }

    } catch (error) {

      console.warn(
        'Product SEO lookup failed:',
        error.message
      );
    }


    return {

      title:
        'Package not found | ARTAU',

      description:
        '',

      noindex:
        true,
    };
  }


  if (pages[pathname]) {
    return pages[pathname];
  }


  return {

    title:
      'ARTAU Painting & Renovation',

    description:
      'Painting, renovation and handyman services in Australia.',

    noindex:
      true,
  };
}


/* =====================================================
   STRUCTURED DATA / JSON-LD
===================================================== */

function schemaFor(
  pathname,
  settings,
  meta
) {

  const businessName =
    settings.business_name ||
    'ARTAU Painting & Renovation';


  const serviceArea =
    settings.service_area ||
    'Australia';


  const currency =
    settings.currency ||
    'AUD';


  const logo =
    absoluteUrl(
      settings.logo_url ||
      '/brand/artau-logo.jpg'
    );


  const business = {

    '@context':
      'https://schema.org',

    '@type':
      'HomeAndConstructionBusiness',

    '@id':
      `${SITE_URL}/#business`,

    name:
      businessName,

    url:
      SITE_URL,

    logo,

    image:
      `${SITE_URL}/brand/og-artau.jpg`,

    description:
      'Painting, renovation and handyman services for Australian homes and businesses.',

    areaServed:
      serviceArea,
  };


  if (settings.phone) {
    business.telephone =
      settings.phone;
  }


  if (settings.email) {
    business.email =
      settings.email;
  }


  const sameAs = [
    settings.facebook,
    settings.instagram,
  ].filter(Boolean);


  if (sameAs.length) {
    business.sameAs =
      sameAs;
  }


  const schemas = [

    business,


    {
      '@context':
        'https://schema.org',

      '@type':
        'WebSite',

      '@id':
        `${SITE_URL}/#website`,

      url:
        SITE_URL,

      name:
        businessName,

      publisher: {
        '@id':
          `${SITE_URL}/#business`,
      },
    },
  ];


/* -------------------------
   Service Schema
------------------------- */

  if (meta.service) {

    const service =
      meta.service;


    const serviceSchema = {

      '@context':
        'https://schema.org',

      '@type':
        'Service',

      name:
        service.title,

      description:
        service.seo_description ||
        service.short_description ||
        '',

      provider: {
        '@id':
          `${SITE_URL}/#business`,
      },

      areaServed:
        serviceArea,

      url:
        `${SITE_URL}${pathname}`,
    };


    const serviceImage =
      absoluteUrl(
        service.image
      );


    if (serviceImage) {
      serviceSchema.image =
        serviceImage;
    }


    if (
      Number(
        service.starting_price
      ) > 0
    ) {

      serviceSchema.offers = {

        '@type':
          'Offer',

        priceCurrency:
          currency,

        price:
          Number(
            service.starting_price
          ).toFixed(2),

        description:
          `${service.price_label || 'From'} price per ${service.price_unit || 'job'}`,

        url:
          `${SITE_URL}${pathname}`,
      };
    }


    schemas.push(
      serviceSchema
    );
  }


/* -------------------------
   Shop Collection
------------------------- */

  if (
    pathname ===
    '/products'
  ) {

    schemas.push({

      '@context':
        'https://schema.org',

      '@type':
        'CollectionPage',

      name:
        'ARTAU bookable services and packages',

      url:
        `${SITE_URL}/products`,
    });
  }


/* -------------------------
   Product Schema
------------------------- */

  if (meta.product) {

    const product =
      meta.product;


    const price =
      Number(
        product.sale_price
      ) > 0
        ? product.sale_price
        : product.price;


    const productSchema = {

      '@context':
        'https://schema.org',

      '@type':
        'Product',

      name:
        product.name,

      description:
        product.short_description ||
        product.description ||
        '',

      sku:
        `ARTAU-${product.id}`,

      url:
        `${SITE_URL}/products/${product.slug}`,

      brand: {

        '@type':
          'Brand',

        name:
          'ARTAU',
      },

      category:
        product.category ||
        'Home improvement service',
    };


    const productImage =
      absoluteUrl(
        product.image
      );


    if (productImage) {

      productSchema.image =
        productImage;
    }


    if (
      Number(price) > 0
    ) {

      productSchema.offers = {

        '@type':
          'Offer',

        url:
          `${SITE_URL}/products/${product.slug}`,

        priceCurrency:
          currency,

        price:
          Number(price).toFixed(2),

        availability:
          Number(
            product.stock_tracking
          ) === 1 &&
          Number(
            product.stock_qty
          ) <= 0
            ? 'https://schema.org/OutOfStock'
            : 'https://schema.org/InStock',
      };
    }


    schemas.push(
      productSchema
    );
  }


/* -------------------------
   About Page
------------------------- */

  if (
    pathname ===
    '/about'
  ) {

    schemas.push({

      '@context':
        'https://schema.org',

      '@type':
        'AboutPage',

      url:
        `${SITE_URL}/about`,

      name:
        'About ARTAU Painting & Renovation',
    });
  }


/* -------------------------
   Contact Page
------------------------- */

  if (
    pathname ===
    '/contact'
  ) {

    schemas.push({

      '@context':
        'https://schema.org',

      '@type':
        'ContactPage',

      url:
        `${SITE_URL}/contact`,

      name:
        'Contact ARTAU Painting & Renovation',
    });
  }


/* -------------------------
   Breadcrumb Schema
------------------------- */

  const crumbs =
    pathname === '/'
      ? []
      : pathname
          .split('/')
          .filter(Boolean);


  if (crumbs.length) {

    const elements = [

      {
        '@type':
          'ListItem',

        position:
          1,

        name:
          'Home',

        item:
          SITE_URL,
      },
    ];


    if (
      crumbs[0] ===
        'products' &&
      crumbs[1]
    ) {

      elements.push(

        {
          '@type':
            'ListItem',

          position:
            2,

          name:
            'Book / Shop',

          item:
            `${SITE_URL}/products`,
        },


        {
          '@type':
            'ListItem',

          position:
            3,

          name:
            meta.product?.name ||
            crumbs[1],

          item:
            `${SITE_URL}${pathname}`,
        }
      );

    } else if (
      crumbs[0] ===
        'services' &&
      crumbs[1]
    ) {

      elements.push({

        '@type':
          'ListItem',

        position:
          2,

        name:
          meta.service?.title ||
          crumbs[1],

        item:
          `${SITE_URL}${pathname}`,
      });

    } else {

      elements.push({

        '@type':
          'ListItem',

        position:
          2,

        name:
          meta.service?.title ||
          crumbs[0]
            .charAt(0)
            .toUpperCase() +
          crumbs[0].slice(1),

        item:
          `${SITE_URL}/${crumbs[0]}`,
      });
    }


    schemas.push({

      '@context':
        'https://schema.org',

      '@type':
        'BreadcrumbList',

      itemListElement:
        elements,
    });
  }


  return schemas;
}


/* =====================================================
   BUILD SEO HEAD
===================================================== */

async function buildHead(
  pathname,
  settings
) {

  const meta =
    await pageData(
      pathname
    );


  const canonical =
    `${SITE_URL}${pathname === '/' ? '/' : pathname}`;


  const image =
    `${SITE_URL}/brand/og-artau.jpg`;


  const robots =
    meta.noindex
      ? 'noindex,nofollow'
      : 'index,follow,max-image-preview:large';


  const verification =
    process.env
      .GOOGLE_SITE_VERIFICATION

      ? `<meta name="google-site-verification" content="${esc(
          process.env
            .GOOGLE_SITE_VERIFICATION
        )}" />`

      : '';


  const structuredData =
    schemaFor(
      pathname,
      settings,
      meta
    )
      .map(
        (schema) =>
          `<script type="application/ld+json">${jsonSafe(
            schema
          )}</script>`
      )
      .join('\n');


  const analytics =
    process.env
      .GA_MEASUREMENT_ID

      ? `
<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(
          process.env
            .GA_MEASUREMENT_ID
        )}"></script>

<script>
window.dataLayer =
  window.dataLayer || [];

function gtag(){
  dataLayer.push(arguments);
}

gtag(
  'js',
  new Date()
);

gtag(
  'config',
  '${esc(
    process.env
      .GA_MEASUREMENT_ID
  )}'
);
</script>
`

      : '';


  return `

<title>${esc(meta.title)}</title>

<meta
  name="description"
  content="${esc(meta.description)}"
/>

<meta
  name="robots"
  content="${robots}"
/>

<link
  rel="canonical"
  href="${canonical}"
/>


<meta
  property="og:locale"
  content="en_AU"
/>

<meta
  property="og:type"
  content="website"
/>

<meta
  property="og:site_name"
  content="ARTAU Painting & Renovation"
/>

<meta
  property="og:title"
  content="${esc(meta.title)}"
/>

<meta
  property="og:description"
  content="${esc(meta.description)}"
/>

<meta
  property="og:url"
  content="${canonical}"
/>

<meta
  property="og:image"
  content="${image}"
/>

<meta
  property="og:image:width"
  content="1200"
/>

<meta
  property="og:image:height"
  content="630"
/>

<meta
  property="og:image:alt"
  content="ARTAU Painting & Renovation"
/>


<meta
  name="twitter:card"
  content="summary_large_image"
/>

<meta
  name="twitter:title"
  content="${esc(meta.title)}"
/>

<meta
  name="twitter:description"
  content="${esc(meta.description)}"
/>

<meta
  name="twitter:image"
  content="${image}"
/>


${verification}

${structuredData}

${analytics}

`;
}


/* =====================================================
   ROBOTS.TXT
===================================================== */

app.get(
  '/robots.txt',
  (req, res) => {

    res
      .type('text/plain')
      .send(
`User-agent: *
Allow: /

Disallow: /admin
Disallow: /api/admin
Disallow: /cart
Disallow: /checkout

Sitemap: ${SITE_URL}/sitemap.xml
`
      );
  }
);


/* =====================================================
   DYNAMIC SITEMAP
===================================================== */

app.get(
  '/sitemap.xml',
  async (
    req,
    res,
    next
  ) => {

    try {

      const staticRoutes = [

        '/',

        '/products',

        '/projects',

        '/gallery',

        '/about',

        '/contact',
      ];


      let serviceRoutes =
        [];


      let productRoutes =
        [];


      try {

        const [services] =
          await db.query(
            `
            SELECT
              slug,
              updated_at
            FROM services
            WHERE active = 1
            ORDER BY
              sort_order,
              id
            `
          );


        serviceRoutes =
          services.map(
            (service) =>
              [
                'painting',
                'renovation',
                'handyman',
              ].includes(
                service.slug
              )

                ? `/${service.slug}`

                : `/services/${service.slug}`
          );

      } catch (error) {

        console.warn(
          'Could not add services to sitemap:',
          error.message
        );
      }


      try {

        const [products] =
          await db.query(
            `
            SELECT
              slug,
              updated_at
            FROM products
            WHERE active = 1
            ORDER BY id
            `
          );


        productRoutes =
          products.map(
            (product) =>
              `/products/${product.slug}`
          );

      } catch (error) {

        console.warn(
          'Could not add products to sitemap:',
          error.message
        );
      }


      const routes = [

        ...staticRoutes,

        ...serviceRoutes,

        ...productRoutes,
      ];


      const lastmod =
        new Date()
          .toISOString()
          .slice(0, 10);


      const xml =
`<?xml version="1.0" encoding="UTF-8"?>

<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">

${routes
  .map(
    (
      route,
      index
    ) => {

      const priority =
        index === 0

          ? '1.0'

          : route.startsWith(
              '/products/'
            )

            ? '0.7'

            : '0.8';


      const changefreq =
        index === 0
          ? 'weekly'
          : 'monthly';


      return `
  <url>

    <loc>
      ${SITE_URL}${route}
    </loc>

    <lastmod>
      ${lastmod}
    </lastmod>

    <changefreq>
      ${changefreq}
    </changefreq>

    <priority>
      ${priority}
    </priority>

  </url>
`;
    }
  )
  .join('\n')}

</urlset>`;


      res
        .type(
          'application/xml'
        )
        .send(xml);

    } catch (error) {

      next(error);
    }
  }
);


/* =====================================================
   HEALTH CHECK
===================================================== */

app.get(
  '/health',
  (req, res) => {

    res.json({

      ok:
        true,

      service:
        'ARTAU',
    });
  }
);


/* =====================================================
   SERVE REACT WEBSITE
===================================================== */

if (
  fs.existsSync(
    clientDist
  )
) {

  app.use(
    express.static(
      clientDist,
      {
        index:
          false,

        maxAge:
          '1h',
      }
    )
  );


  app.get(
    '*',

    async (
      req,
      res,
      next
    ) => {

      if (
        req.path.startsWith(
          '/api'
        )
      ) {

        return next();
      }


      try {

        const indexPath =
          path.join(
            clientDist,
            'index.html'
          );


        const html =
          fs.readFileSync(
            indexPath,
            'utf8'
          );


        const settings =
          await getSettings();


        const seoHead =
          await buildHead(
            req.path,
            settings
          );


        res
          .type('html')
          .send(
            html.replace(
              '<!--SEO_HEAD-->',
              seoHead
            )
          );

      } catch (error) {

        next(error);
      }
    }
  );

} else {

  console.warn(
    `Client build not found at: ${clientDist}`
  );
}


/* =====================================================
   ERROR HANDLER
===================================================== */

app.use(
  (
    err,
    req,
    res,
    next
  ) => {

    if (
      err?.code ===
      'CORS_NOT_ALLOWED'
    ) {

      return res
        .status(403)
        .json({

          message:
            'Origin not allowed',
        });
    }


    console.error(err);


    return res
      .status(
        err?.status ||
        500
      )
      .json({

        message:
          err?.status &&
          err.status < 500

            ? err.message

            : 'Server error',
      });
  }
);


/* =====================================================
   START SERVER
===================================================== */

async function start() {

  try {

    await initDb();


    const port =
      Number(
        process.env.PORT ||
        5000
      );


    app.listen(
      port,
      () => {

        console.log(
          `ARTAU running on port ${port}`
        );


        console.log(
          `SITE_URL: ${SITE_URL}`
        );


        console.log(
          `CORS allowed origins: ${[
            ...allowedOrigins,
          ].join(', ')}`
        );
      }
    );

  } catch (error) {

    console.error(
      'ARTAU startup failed:',
      error
    );


    process.exit(1);
  }
}


start();