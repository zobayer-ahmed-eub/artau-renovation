# ARTAU Admin + E-commerce guide

## Products / packages
Admin > Products / packages lets you create, edit and delete items. Each item supports:
- name + URL slug
- category
- regular price
- sale price
- price unit (each, hour, room, package etc.)
- booking deposit
- image upload or URL
- descriptions
- featured flag
- active/published flag
- bookable flag
- optional stock/availability tracking
- sort order

## Service pricing
Admin > Services & pricing lets you publish starting prices for Painting, Renovation and Handyman independently.

## Booking flow
Customer adds packages to Cart > Checkout > supplies contact/address/date/time > chooses an enabled payment method > booking appears in Admin > Bookings / orders.

Admin can update:
- new / contacted / confirmed / scheduled / in progress / completed / cancelled
- unpaid / deposit due / deposit paid / paid / refunded / not required
- payment method
- date/time and notes

## Payment methods
Controlled from Admin > Settings:
- Pay later / invoice
- Bank transfer
- Request quote first
- Optional Stripe card payment

Stripe requires `STRIPE_SECRET_KEY` in Hostinger. Card details are entered on Stripe Checkout, not on the ARTAU server.

## Tax / GST
Admin can set a tax/GST percentage and whether displayed prices already include tax. Only configure GST if it is correct for the business.
