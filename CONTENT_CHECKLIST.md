# ⚠️ Content Checklist — Read Before Launch

This site was built with realistic-*looking* but **fabricated** example
content, so the design could be demonstrated properly. Every item below
must be replaced with real content before this goes live — publishing
fabricated testimonials, stats, and staff to a live client-facing site is
a genuine truth-in-advertising problem, not a design nitpick.

Run this any time to get a live, itemized report:
```bash
npm run check-content
```
It also prints automatically every time the server starts, so you can't
miss it in your logs. Everything below is edited in **one file**:
`config/site.js`.

---

## 🔴 Highest priority — Testimonials

**Currently:** 4 entirely invented people (names, quotes, and stock
photos) presented as real customers. This is the single riskiest item in
the whole site — attributing a fabricated quote to a named "customer" is
the kind of thing that gets a business in real trouble, not just looks
bad.

**Fix:** In `config/site.js`, find `export const testimonials = [...]`.
Replace all 4 entries with real client quotes (get permission first),
real names, and either a real photo or remove the `image` field (the
design handles a missing photo gracefully — it just shows the name/role
without an avatar). Delete the `isPlaceholder: true` line from each entry
you've replaced.

---

## 🔴 High priority — Stats bar

**Currently:** "14+ Years in Business," "320+ Projects Delivered," "98%
Client Satisfaction," "60+ Skilled Professionals" — all fabricated.

**Fix:** `export const stats = [...]` in `config/site.js`. Replace each
`value`/`suffix`/`label` with a real number. If you don't have an honest
number for one of these yet, **delete that array item** rather than
guess — an empty slot is fine, a made-up one isn't. (The stats bar layout
handles 2, 3, or 4 items without any template changes.)

There's also one more fabricated number hiding in prose, not the stats
array: `export const whyUs = [...]` → the "On-Time Delivery" entry says
"94% of our projects are delivered on or ahead of schedule." Either
replace `94%` with a real figure or rewrite the sentence without a
specific number.

---

## 🟡 Medium priority — Team

**Currently:** 4 invented names/roles ("Chuka Graham, Founder & Principal
Engineer," etc.) over stock headshots.

**Fix:** `export const teamMembers = [...]`. Replace with real staff, or
delete this section from the "Why Us" and "About" pages entirely if you'd
rather not list individuals yet (remove the `teamMembers` import/usage in
`controllers/pages.controller.js` and the corresponding markup in
`views/pages/why-us.ejs` and `views/pages/about.ejs` if you go this
route).

---

## 🟡 Medium priority — Project gallery

**Currently:** 4 invented project names ("Aldgate Residences," "Marina
Business Tower," etc.) over stock photography, presented as completed
work.

**Fix:** `export const projects = [...]`. Replace with real project
photos and real names once available. Until then, consider whether this
section should be on the live site at all — a portfolio of fictional
projects is worse than no portfolio section.

---

## 🟢 Lower priority — Service images

**Currently:** all 6 service card images (`export const services = [...]`,
each entry's `image` field) are stock photography from Unsplash, not
photos of your actual work.

**Fix:** Swap in real project photography per service category, when
available. Lower priority because these are presented as illustrative,
not attributed to a specific claim the way testimonials/stats are — but
still worth replacing for authenticity and to control image licensing
(the current ones are hotlinked from Unsplash, not owned).

---

## 🟢 Lower priority — Company details

A few smaller items in `config/site.js`, `company = {...}`:
- `foundedYear: 2011` — fabricated, confirm the real year
- `address` — placeholder address, confirm the real one
- `social: {...}` — these Instagram/Facebook/LinkedIn/Twitter URLs were
  never verified to exist; confirm the real handles or remove the ones
  you don't have
- `mapsEmbedSrc` — currently points at a generic Port Harcourt map pin,
  not your actual office location. Get a real embed URL from Google Maps
  (search your address → Share → Embed a map → copy the `src`).

---

## ✅ Not fabricated — safe as-is

- **Pricing** (`pricingPlans`) — these are the actual figures configured
  for this build, not fabricated facts. Just confirm you're prepared to
  honor them publicly before launch, since a published price reads as a
  quote to a visitor.
- **FAQs, service descriptions, process steps** — original copy written
  for this build, not fabricated claims about specific outcomes.
