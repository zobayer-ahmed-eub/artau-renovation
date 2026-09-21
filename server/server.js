require('dotenv').config();
const express=require('express');
const cors=require('cors');
const helmet=require('helmet');
const rateLimit=require('express-rate-limit');
const path=require('path');
const fs=require('fs');
const db=require('./db');
const initDb=require('./initDb');
const publicRoutes=require('./routes/public');
const adminRoutes=require('./routes/admin');

const app=express();
app.set('trust proxy',1);
const clientDist=path.join(__dirname,'..','client','dist');
const SITE_URL=(process.env.SITE_URL||'https://artaurenovation.com.au').replace(/\/$/,'');

app.use(helmet({contentSecurityPolicy:false,crossOriginResourcePolicy:false}));
const allowed=(process.env.CLIENT_URL||`${SITE_URL},https://www.artaurenovation.com.au`).split(',').map(x=>x.trim()).filter(Boolean);
app.use(cors({origin:(origin,cb)=>!origin||allowed.includes(origin)?cb(null,true):cb(new Error('Origin not allowed')),credentials:true}));
app.use(express.json({limit:'8mb'}));
app.use(express.urlencoded({extended:true,limit:'8mb'}));
app.use('/api',rateLimit({windowMs:15*60*1000,max:300,standardHeaders:true,legacyHeaders:false}),publicRoutes);
app.use('/api/admin',rateLimit({windowMs:15*60*1000,max:120,standardHeaders:true,legacyHeaders:false}),adminRoutes);

const esc=(s='')=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const jsonSafe=o=>JSON.stringify(o).replace(/</g,'\\u003c');
async function getSettings(){try{const [rows]=await db.query('SELECT setting_key,setting_value FROM site_settings');return Object.fromEntries(rows.map(r=>[r.setting_key,r.setting_value]))}catch{return {business_name:'ARTAU Painting & Renovation',service_area:'Australia'}}}

async function pageData(pathname){
  const pages={
    '/':{title:'ARTAU Painting & Renovation | Painting, Renovation & Handyman',description:'ARTAU Painting & Renovation provides professional painting, renovation and handyman services for Australian homes and businesses. Request a free quote.'},
    '/painting':{title:'Professional Painting Services | ARTAU Painting & Renovation',description:'Professional interior and exterior painting services from ARTAU Painting & Renovation. Careful preparation, tidy workmanship and durable finishes.'},
    '/renovation':{title:'Home Renovation Services | ARTAU Painting & Renovation',description:'Renovation services for Australian homes and properties. ARTAU delivers practical upgrades, repairs and finishing work with clear communication.'},
    '/handyman':{title:'Handyman Services | ARTAU Painting & Renovation',description:'Reliable handyman services for repairs, maintenance, installations and property improvement jobs. Request a quote from ARTAU.'},
    '/products':{title:'Book Services & Packages | ARTAU Painting & Renovation',description:'Browse and book ARTAU painting, renovation and handyman service packages with current pricing and availability.'},
    '/projects':{title:'Painting & Renovation Projects | ARTAU',description:'View painting, renovation and handyman projects completed by ARTAU Painting & Renovation.'},
    '/gallery':{title:'Painting & Renovation Gallery | ARTAU',description:'Browse ARTAU Painting & Renovation project and workmanship photos.'},
    '/about':{title:'About ARTAU Painting & Renovation',description:'Learn about ARTAU Painting & Renovation, an Australian painting, renovation and handyman service focused on practical workmanship and clear communication.'},
    '/contact':{title:'Request a Free Quote | ARTAU Painting & Renovation',description:'Contact ARTAU Painting & Renovation for a painting, renovation or handyman quote. Tell us about your job and preferred timing.'},
    '/cart':{title:'Booking Cart | ARTAU',description:'Review your ARTAU booking selection.',noindex:true},
    '/checkout':{title:'Complete Booking | ARTAU',description:'Send your ARTAU booking request.',noindex:true}
  };
  if(pathname.startsWith('/admin')) return {title:'ARTAU Admin',description:'',noindex:true};
  if(pathname.startsWith('/products/')){
    const slug=pathname.split('/')[2];
    try{const [rows]=await db.query('SELECT * FROM products WHERE slug=? AND active=1 LIMIT 1',[slug]);if(rows.length){const p=rows[0];return {title:`${p.name} | ARTAU Painting & Renovation`,description:p.short_description||`Book ${p.name} with ARTAU Painting & Renovation.`,product:p};}}catch{}
  }
  return pages[pathname]||{title:'ARTAU Painting & Renovation',description:'Painting, renovation and handyman services in Australia.',noindex:false};
}

function schemaFor(pathname,settings,meta){
  const base={'@context':'https://schema.org','@type':'HomeAndConstructionBusiness','@id':`${SITE_URL}/#business`,name:settings.business_name||'ARTAU Painting & Renovation',url:SITE_URL,logo:`${SITE_URL}${settings.logo_url||'/brand/artau-logo.jpg'}`,image:`${SITE_URL}/brand/og-artau.jpg`,description:'Painting, renovation and handyman services for Australian homes and businesses.',areaServed:settings.service_area||'Australia'};
  if(settings.phone)base.telephone=settings.phone;if(settings.email)base.email=settings.email;const sameAs=[settings.facebook,settings.instagram].filter(Boolean);if(sameAs.length)base.sameAs=sameAs;
  const schemas=[base,{'@context':'https://schema.org','@type':'WebSite','@id':`${SITE_URL}/#website`,url:SITE_URL,name:'ARTAU Painting & Renovation',publisher:{'@id':`${SITE_URL}/#business`}}];
  const serviceMap={painting:'Painting services',renovation:'Renovation services',handyman:'Handyman services'};const slug=pathname.slice(1);if(serviceMap[slug])schemas.push({'@context':'https://schema.org','@type':'Service',name:serviceMap[slug],provider:{'@id':`${SITE_URL}/#business`},areaServed:settings.service_area||'Australia',url:`${SITE_URL}/${slug}`});
  if(pathname==='/products')schemas.push({'@context':'https://schema.org','@type':'CollectionPage',name:'ARTAU bookable services and packages',url:`${SITE_URL}/products`});
  if(meta.product){const p=meta.product;const price=Number(p.sale_price)>0?p.sale_price:p.price;const prod={'@context':'https://schema.org','@type':'Product',name:p.name,description:p.short_description||p.description||'',sku:`ARTAU-${p.id}`,url:`${SITE_URL}/products/${p.slug}`,brand:{'@type':'Brand',name:'ARTAU'},category:p.category||'Home improvement service'};if(p.image&&String(p.image).startsWith('http'))prod.image=p.image;if(Number(price)>0)prod.offers={'@type':'Offer',url:`${SITE_URL}/products/${p.slug}`,priceCurrency:settings.currency||'AUD',price:Number(price).toFixed(2),availability:Number(p.stock_tracking)===1&&Number(p.stock_qty)<=0?'https://schema.org/OutOfStock':'https://schema.org/InStock'};schemas.push(prod)}
  if(pathname==='/about')schemas.push({'@context':'https://schema.org','@type':'AboutPage',url:`${SITE_URL}/about`,name:'About ARTAU Painting & Renovation'});if(pathname==='/contact')schemas.push({'@context':'https://schema.org','@type':'ContactPage',url:`${SITE_URL}/contact`,name:'Contact ARTAU Painting & Renovation'});
  const crumbs=pathname==='/'?[]:pathname.split('/').filter(Boolean);if(crumbs.length){const els=[{'@type':'ListItem',position:1,name:'Home',item:SITE_URL}];if(crumbs[0]==='products'&&crumbs[1]){els.push({'@type':'ListItem',position:2,name:'Book / Shop',item:`${SITE_URL}/products`},{'@type':'ListItem',position:3,name:meta.product?.name||crumbs[1],item:`${SITE_URL}${pathname}`})}else els.push({'@type':'ListItem',position:2,name:crumbs[0][0].toUpperCase()+crumbs[0].slice(1),item:`${SITE_URL}/${crumbs[0]}`});schemas.push({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:els})}
  return schemas;
}

async function buildHead(pathname,settings){
  const m=await pageData(pathname);const canonical=`${SITE_URL}${pathname==='/'?'/':pathname}`;const image=`${SITE_URL}/brand/og-artau.jpg`;const robots=m.noindex?'noindex,nofollow':'index,follow,max-image-preview:large';const verify=process.env.GOOGLE_SITE_VERIFICATION?`<meta name="google-site-verification" content="${esc(process.env.GOOGLE_SITE_VERIFICATION)}" />`:'';const ld=schemaFor(pathname,settings,m).map(x=>`<script type="application/ld+json">${jsonSafe(x)}</script>`).join('\n');const ga=process.env.GA_MEASUREMENT_ID?`<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(process.env.GA_MEASUREMENT_ID)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(process.env.GA_MEASUREMENT_ID)}');</script>`:'';
  return `<title>${esc(m.title)}</title><meta name="description" content="${esc(m.description)}" /><meta name="robots" content="${robots}" /><link rel="canonical" href="${canonical}" /><meta property="og:locale" content="en_AU" /><meta property="og:type" content="website" /><meta property="og:site_name" content="ARTAU Painting & Renovation" /><meta property="og:title" content="${esc(m.title)}" /><meta property="og:description" content="${esc(m.description)}" /><meta property="og:url" content="${canonical}" /><meta property="og:image" content="${image}" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content="ARTAU Painting & Renovation" /><meta name="twitter:card" content="summary_large_image" /><meta name="twitter:title" content="${esc(m.title)}" /><meta name="twitter:description" content="${esc(m.description)}" /><meta name="twitter:image" content="${image}" />${verify}\n${ld}\n${ga}`;
}

app.get('/robots.txt',(req,res)=>res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin\nDisallow: /cart\nDisallow: /checkout\n\nSitemap: ${SITE_URL}/sitemap.xml\n`));
app.get('/sitemap.xml',async(req,res)=>{const routes=['/','/painting','/renovation','/handyman','/products','/projects','/gallery','/about','/contact'];let productRoutes=[];try{const [rows]=await db.query('SELECT slug,updated_at FROM products WHERE active=1 ORDER BY id');productRoutes=rows.map(x=>`/products/${x.slug}`)}catch{}const all=[...routes,...productRoutes];const lastmod=new Date().toISOString().slice(0,10);const xml=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${all.map((r,i)=>`<url><loc>${SITE_URL}${r}</loc><lastmod>${lastmod}</lastmod><changefreq>${i===0?'weekly':'monthly'}</changefreq><priority>${i===0?'1.0':r.startsWith('/products/')?'0.7':'0.8'}</priority></url>`).join('')}</urlset>`;res.type('application/xml').send(xml)});
app.get('/health',(req,res)=>res.json({ok:true,service:'ARTAU'}));

if(fs.existsSync(clientDist)){app.use(express.static(clientDist,{index:false,maxAge:'1h'}));app.get('*',async(req,res,next)=>{if(req.path.startsWith('/api'))return next();try{const html=fs.readFileSync(path.join(clientDist,'index.html'),'utf8');const settings=await getSettings();res.type('html').send(html.replace('<!--SEO_HEAD-->',await buildHead(req.path,settings)))}catch(e){next(e)}})}
app.use((err,req,res,next)=>{console.error(err);res.status(500).json({message:'Server error'})});
async function start(){try{await initDb();const port=Number(process.env.PORT||5000);app.listen(port,()=>console.log(`ARTAU running on port ${port}`))}catch(err){console.error('ARTAU startup failed:',err);process.exit(1)}}
start();
