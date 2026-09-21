# Hostinger deployment — stage by stage

Domain: **artaurenovation.com.au**

## Stage 1 — Website setup
In Hostinger:
1. Websites → Add/Create website.
2. Choose **Push your code, we host** / Node.js Web App.
3. Choose the server location closest to your customers. For an Australian business, choose an Australian location if Hostinger offers one; otherwise choose the nearest available region shown by Hostinger.
4. Choose **Connect with GitHub**.
5. Select your `artau-renovation` repository and `main` branch.

## Stage 2 — Build settings
Use:
- Framework preset: **Other**
- Branch: `main`
- Node version: **22.x**
- Root directory: `/`
- Build command: `npm run build`
- Package manager: `npm`
- Output directory: `client/dist`
- Entry file: `server/server.js`

## Stage 3 — Create Hostinger MySQL database
Hostinger → Databases → Management.
Create a new database and user.
Copy the **exact full database name and username Hostinger displays**, including the account prefix.

## Stage 4 — Environment variables
Add these in the Hostinger Node.js app:

```text
DB_HOST=localhost
DB_PORT=3306
DB_USER=EXACT_HOSTINGER_DATABASE_USER
DB_PASSWORD=YOUR_DATABASE_PASSWORD
DB_NAME=EXACT_HOSTINGER_DATABASE_NAME
JWT_SECRET=A_LONG_RANDOM_SECRET
ADMIN_EMAIL=admin@artaurenovation.com.au
ADMIN_PASSWORD=YOUR_ADMIN_PASSWORD
CLIENT_URL=https://artaurenovation.com.au,https://www.artaurenovation.com.au
SITE_URL=https://artaurenovation.com.au
GOOGLE_SITE_VERIFICATION=
GA_MEASUREMENT_ID=
```

Never put real passwords into GitHub.

## Stage 5 — Deploy
Click Deploy. When successful, Runtime Logs should contain:
```text
ARTAU running on port 5000
```

## Stage 6 — Test
Open:
- `https://artaurenovation.com.au`
- `https://artaurenovation.com.au/admin/login`
- `https://artaurenovation.com.au/robots.txt`
- `https://artaurenovation.com.au/sitemap.xml`
- `https://artaurenovation.com.au/health`

## Stage 7 — Admin setup
Log in using the values you placed in `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
Then update:
- phone
- email
- service area
- ABN if applicable
- licence if applicable
- social links
- logo if needed
- services text
- projects/photos
- testimonials

## Security note
If a password is ever visible in a screenshot or chat, reset it immediately in Hostinger and update the corresponding environment variable.
