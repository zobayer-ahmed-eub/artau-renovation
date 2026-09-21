# ARTAU Painting & Renovation

Full-stack production website for **artaurenovation.com.au**.

## Stack
- React + Vite frontend
- Node.js + Express backend
- MySQL
- GitHub deployment to Hostinger
- Admin dashboard at `/admin/login`

## Included
- Home, Painting, Renovation, Handyman, Projects, About and Contact pages
- Responsive mobile/tablet/desktop layout
- Admin-editable business details, services, projects and testimonials
- Quote/enquiry storage in MySQL
- Logo and project image upload support via database-backed data URLs
- Full SEO implementation

## SEO included
- Unique title and meta description per public page
- Canonical URLs
- Open Graph tags for Facebook / WhatsApp
- Twitter/X cards
- `robots.txt`
- `sitemap.xml`
- JSON-LD for HomeAndConstructionBusiness / LocalBusiness style entity
- Service schema for Painting, Renovation and Handyman pages
- AboutPage / ContactPage / BreadcrumbList schema
- 1200×630 social preview image
- Google Search Console verification meta support
- Google Analytics GA4 env support
- `/admin` and `/admin/login` marked `noindex,nofollow`

> Product/Fish schema from the RH AGRO checklist is intentionally **not** used here because it would be incorrect for a painting/renovation business. This project uses Service schema instead.

## Important placeholders
The project does **not invent** an ABN, contractor licence, phone number, street address, testimonials, service suburbs or business claims. Add the real details in Admin after deployment.

## Local development
1. Install MySQL and create a database.
2. Copy `.env.example` to `.env` in the project root and fill in credentials.
3. In terminal:
   ```bash
   npm install --prefix client
   npm install --prefix server
   npm run dev:server
   ```
4. Open a second terminal:
   ```bash
   npm run dev:client
   ```
5. Frontend: `http://localhost:5173`
6. Admin: `http://localhost:5173/admin/login`

## Hostinger production
See `HOSTINGER-DEPLOY.md` and `GITHUB-STEPS.md`.
