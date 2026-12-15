# GenStayX mobile updates

- Hostel branding cards now fill the full available width using a responsive landscape frame and cover crop.
- Branding image picker uses a landscape 16:7 crop.
- Resident gate-pass QR is standard black on white with a quiet zone.
- Heading typography now uses Plus Jakarta Sans at lighter weights throughout the app.
- Payment errors distinguish server failures from network failures and warn residents to check invoice status before retrying.

## Dashboard carousel, student details, profile
- Account (owner): pick several hostel pictures at once (max 6), remove one or all.
- Dashboard: swipeable, auto-playing carousel with the hostel name, under the greeting, no card frame.
- Student Home: tap the top card for a details sheet (profile + recent paid payments); invoices have date-range filter and PDF / CSV export.
- Student Account: tap the profile card to open the Profile screen (back arrow in the app bar, read-only, "Request change" notifies the organization admin).
- Owner / Super Admin invoice exports respect the selected date range.

## Rebrand
- Product name changed from HostelOS to GenStayX (technical IDs unchanged).

## Carousel per property
- Each property has its own dashboard pictures; switching property switches the carousel.

## GenStayX logo theme
- `src/theme.ts` palette follows the logo: blue (brand), cyan (spark), navy-tinted slate. New `Logo`/`LogoMark`, navy auth header, navy tab bar.
- New icon, adaptive icon (+ monochrome), splash and favicon in `assets/` and `assets/brand/`; `app.config.js` backgrounds set to #081130.
- Technical IDs (slug, bundle id/package, scheme, EAS project id) are intentionally unchanged so store/EAS identity is preserved.
- Fix: wordmark descender ("y") was clipped on the login screen (lineHeight < fontSize); Logo now sets its own lineHeight.
- Fix: Android 12+ crops the splash icon to a circle, cutting the wordmark; Android now uses `splash-icon-android.png` (mark only), iOS keeps the full logo.

## Gate pass single-use + mobile polish (Dec 2026)
- Gate pass QR is single-use: the first scan consumes it; repeat reads of the same QR are rejected ("already scanned") and the scanner ignores a pass it already submitted.
- Student QR page shows "You're going out" / "Welcome back" (with time) in place of the QR once scanned; "Refresh to get a new QR" issues a fresh pass.
- Initials in avatars (profile, account, hostel branding) are centred on Android and iOS.
- Student app bar shows the GenStayX mark with the name beside it.
- Android confirm dialogs (delete all notifications, remove bed, archive, etc.) now match the iOS alert; used by super admin, owner/staff and student.
