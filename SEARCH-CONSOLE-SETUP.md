# Google Search Console + sitemap submission

The website code is ready for Search Console. Google account verification must be completed by the domain/account owner.

## Recommended: Domain property
1. Open Google Search Console.
2. Add property: `artaurenovation.com.au`.
3. Choose **Domain**.
4. Copy Google's DNS TXT verification record.
5. Hostinger → Domains → DNS Zone Editor → add the TXT record.
6. Return to Search Console and click **Verify**.

## Alternative: HTML meta verification
If Google gives:
```html
<meta name="google-site-verification" content="ABC123..." />
```
put only `ABC123...` into Hostinger environment variable:
```text
GOOGLE_SITE_VERIFICATION=ABC123...
```
Then redeploy.

## Submit sitemap
Search Console → Sitemaps → submit:
`sitemap.xml`

Live URL:
`https://artaurenovation.com.au/sitemap.xml`

The production sitemap automatically includes all published product/package URLs from MySQL.

## Request indexing for important pages
- `/`
- `/painting`
- `/renovation`
- `/handyman`
- `/products`
- published `/products/<slug>` pages
- `/projects`
- `/gallery`
- `/about`
- `/contact`

Admin, cart and checkout pages are intentionally noindex.
