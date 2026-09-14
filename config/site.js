// ==========================================================
// config/site.js
// Single source of truth for company + content data.
//
// Why this exists: hard-coding phone numbers, addresses, and
// nav links inside individual views means updating them in six
// places every time something changes. Centralizing it here
// means one edit updates the whole site — navbar, footer,
// schema.org JSON-LD, WhatsApp links, everything.
//
// ⚠️  PLACEHOLDER CONTENT WARNING
// This file was originally built with realistic-looking but
// FABRICATED example content (stats, testimonials, team members,
// project photos) so the design could be demonstrated. Every
// fabricated item below is marked `isPlaceholder: true` (or, for
// single values like foundedYear, flagged in a comment right next
// to it). Run `npm run check-content` any time to get a full,
// itemized report of what still needs replacing before this goes
// live — see CONTENT_CHECKLIST.md for the complete walkthrough.
// Shipping fabricated testimonials/stats to a live client site is
// a real trust and truth-in-advertising problem, not just a style
// nit — please don't launch with `isPlaceholder: true` items still
// in place.
// ==========================================================

export const company = {
  name: 'Graham Construction',
  shortName: 'Graham',
  siteUrl: process.env.SITE_URL || '',
  tagline: 'Building Structures That Outlast Time',
  phoneDisplay: process.env.COMPANY_PHONE || '0704 801 7782',
  whatsappNumber: process.env.WHATSAPP_NUMBER || '2347048017782',
  email: process.env.COMPANY_EMAIL || 'info@grahamconstruction.com',
  address: process.env.COMPANY_ADDRESS || '14 Aba Road, Port Harcourt, Rivers State, Nigeria', // ⚠️ placeholder address — confirm real office address
  mapsEmbedSrc:
    process.env.GOOGLE_MAPS_EMBED_SRC ||
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d63368.98!2d7.0498!3d4.8156!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x1069c8a2!2sPort+Harcourt!5e0!3m2!1sen!2sng', // ⚠️ placeholder map pin — points at generic Port Harcourt coordinates, not the real office
  social: {
    // ⚠️ placeholder URLs — these handles were never verified to exist. Confirm or replace before launch.
    instagram: 'https://instagram.com/grahamconstruction',
    facebook: 'https://facebook.com/grahamconstruction',
    linkedin: 'https://linkedin.com/company/grahamconstruction',
    twitter: 'https://twitter.com/grahamconstr',
  },
  foundedYear: 2011, // ⚠️ placeholder — fabricated, confirm the real founding year
};

// Primary navigation — drives the desktop and mobile navbar.
// Keeping it as data (not hard-coded HTML) means adding a page
// is a one-line change, not a hunt through templates.
export const navLinks = [
  { label: 'Services', href: '/services' },
  { label: 'Why Us', href: '/why-us' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'About Us', href: '/about' },
];

// ⚠️ placeholder — every number below is fabricated. Replace with
// real figures (or remove a stat entirely if there's no honest
// number to put there yet — an empty stats bar is fine; a fake one isn't).
export const stats = [
  { value: 14, suffix: '+', label: 'Years in Business', isPlaceholder: true },
  { value: 320, suffix: '+', label: 'Projects Delivered', isPlaceholder: true },
  { value: 98, suffix: '%', label: 'Client Satisfaction', isPlaceholder: true },
  { value: 60, suffix: '+', label: 'Skilled Professionals', isPlaceholder: true },
];

export const services = [
  {
    slug: 'residential-construction',
    icon: 'home',
    title: 'Residential Construction',
    short: 'Custom family homes and residential estates, engineered for comfort and built to last generations.',
    description:
      'From single-family homes to multi-unit residential estates, we manage every phase — site evaluation, structural engineering, and finishing — so you get a home that matches the drawing on day one.',
    features: ['Custom home builds', 'Residential estates', 'Structural engineering', 'Interior fit-out'],
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80', // ⚠️ stock photo — replace with real project photography
    isPlaceholderImage: true,
  },
  {
    slug: 'commercial-construction',
    icon: 'building',
    title: 'Commercial Construction',
    short: 'Offices, retail complexes, and mixed-use developments delivered on schedule and on budget.',
    description:
      'We build commercial spaces that work as hard as the businesses inside them — from ground-up office towers to retail fit-outs — with a relentless focus on timeline and cost control.',
    features: ['Office complexes', 'Retail & mixed-use', 'Warehousing', 'Facility upgrades'],
    image: 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1200&q=80',
    isPlaceholderImage: true,
  },
  {
    slug: 'renovation-remodeling',
    icon: 'hammer',
    title: 'Renovation & Remodeling',
    short: 'Transforming aging structures into modern, code-compliant spaces without losing their character.',
    description:
      'Whether it is a full gut renovation or a targeted remodel, our team works around your schedule to modernize the structure, systems, and finishes while respecting the building\'s original bones.',
    features: ['Full gut renovations', 'Kitchen & bath remodels', 'Structural retrofits', 'Code compliance upgrades'],
    image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80',
    isPlaceholderImage: true,
  },
  {
    slug: 'architectural-design',
    icon: 'drafting-compass',
    title: 'Architectural Design',
    short: 'In-house architects turning ambitious briefs into buildable, permit-ready drawings.',
    description:
      'Our architectural team works alongside our builders from day one, which means every design decision is already tested against real-world buildability, cost, and timeline before it reaches a drawing board.',
    features: ['Concept & schematic design', '3D visualization', 'Permit documentation', 'Structural coordination'],
    image: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=80',
    isPlaceholderImage: true,
  },
  {
    slug: 'project-management',
    icon: 'clipboard-check',
    title: 'Project Management',
    short: 'One point of contact, one schedule, zero surprises — from groundbreaking to handover.',
    description:
      'Every project is assigned a dedicated project manager who owns the schedule, the budget, and the communication — giving you a single point of contact instead of a dozen disconnected contractors.',
    features: ['Site supervision', 'Budget & cost tracking', 'Vendor coordination', 'Quality assurance'],
    image: 'https://images.unsplash.com/photo-1516156008625-3a9d6067fab5?auto=format&fit=crop&w=1200&q=80',
    isPlaceholderImage: true,
  },
  {
    slug: 'civil-infrastructure',
    icon: 'road',
    title: 'Civil & Infrastructure',
    short: 'Roads, drainage, and site works engineered to withstand heavy use and harsh weather.',
    description:
      'We handle the infrastructure that makes a site functional — access roads, drainage systems, and earthworks — engineered to local conditions and built to withstand years of heavy use.',
    features: ['Access roads', 'Drainage systems', 'Site earthworks', 'Land grading'],
    image: 'https://images.unsplash.com/photo-1541976590-713941681591?auto=format&fit=crop&w=1200&q=80',
    isPlaceholderImage: true,
  },
];

export const whyUs = [
  {
    icon: 'shield-check',
    title: 'Licensed & Insured',
    text: 'Fully licensed, bonded, and insured on every project — your investment is protected from groundbreaking to handover.',
  },
  {
    icon: 'clock',
    title: 'On-Time Delivery',
    text: '94% of our projects are delivered on or ahead of schedule, backed by a project management system built for accountability.', // ⚠️ fabricated statistic embedded in copy — replace "94%" with a real number or rephrase without a specific figure
    isPlaceholder: true,
  },
  {
    icon: 'coins',
    title: 'Transparent Pricing',
    text: 'No hidden costs. You receive a detailed, itemized quote before work begins, and change orders always require your sign-off.',
  },
  {
    icon: 'users',
    title: 'In-House Expert Team',
    text: 'Architects, engineers, and site supervisors work under one roof — no miscommunication between disconnected contractors.',
  },
  {
    icon: 'leaf',
    title: 'Sustainable Materials',
    text: 'We source durable, locally-available materials that reduce environmental impact without compromising structural integrity.',
  },
  {
    icon: 'headset',
    title: 'Dedicated Support',
    text: 'A single project manager stays with you throughout, giving you one number to call for every question and update.',
  },
];

export const buildSteps = [
  { step: 1, title: 'Consultation', text: 'We visit your site, understand your brief, and assess feasibility at no cost.' },
  { step: 2, title: 'Design & Quote', text: 'Our architects draft your concept and our estimators return a transparent, itemized quote.' },
  { step: 3, title: 'Construction', text: 'Groundbreaking begins with a locked schedule, weekly progress updates, and dedicated supervision.' },
  { step: 4, title: 'Handover', text: 'A final walkthrough, snag-list resolution, and full documentation before you receive your keys.' },
];

// Pricing figures are illustrative starting points written for this
// build, not fabricated "facts" the way stats/testimonials are — but
// confirm these are numbers you're actually prepared to honor before
// launch, since visitors will treat a published price as a quote.
export const pricingPlans = [
  {
    name: 'Foundation',
    price: '₦8,500,000',
    unit: 'starting from',
    description: 'Ideal for small residential builds and single-unit renovations.',
    features: [
      'Site evaluation & soil testing',
      'Architectural concept design',
      'Up to 150 sqm build area',
      'Standard-grade materials',
      'Dedicated site supervisor',
      '6-month structural warranty',
    ],
    highlighted: false,
    cta: 'Request This Plan',
  },
  {
    name: 'Blueprint',
    price: '₦25,000,000',
    unit: 'starting from',
    description: 'Our most popular tier — full residential or small commercial builds.',
    features: [
      'Everything in Foundation, plus:',
      'Full architectural & structural design',
      'Up to 400 sqm build area',
      'Premium-grade materials',
      'Interior fit-out coordination',
      'Dedicated project manager',
      '12-month structural warranty',
    ],
    highlighted: true,
    cta: 'Request This Plan',
  },
  {
    name: 'Skyline',
    price: 'Custom Quote',
    unit: 'tailored to scope',
    description: 'For commercial developments, estates, and large-scale infrastructure.',
    features: [
      'Everything in Blueprint, plus:',
      'Unlimited build area',
      'Multi-phase project scheduling',
      'Dedicated architecture & engineering team',
      'Priority vendor & material sourcing',
      '24-month structural warranty',
    ],
    highlighted: false,
    cta: 'Talk To Our Team',
  },
];

// ⚠️ placeholder — every testimonial below is entirely fabricated:
// invented names, invented quotes, stock photos presented as real
// customers. This is the single highest-risk item in this file —
// publishing fabricated testimonials attributed to named "customers"
// is a real truth-in-advertising problem in most jurisdictions, not
// a design placeholder. Do not launch with these still in place.
export const testimonials = [
  {
    name: 'Adaeze Okonkwo',
    role: 'Homeowner, Port Harcourt',
    quote:
      'Graham Construction delivered our family home three weeks ahead of schedule. Every update was proactive — we never had to chase them for information.',
    rating: 5,
    image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80',
    isPlaceholder: true,
  },
  {
    name: 'Emeka Nwosu',
    role: 'Director, Nwosu Retail Group',
    quote:
      'We hired them for a retail fit-out across three locations. The consistency in quality and communication across all sites was genuinely impressive.',
    rating: 5,
    image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    isPlaceholder: true,
  },
  {
    name: 'Grace Ibe',
    role: 'Estate Developer',
    quote:
      'Transparent pricing from day one. No surprise costs, no vague change orders — just a team that does exactly what the quote says.',
    rating: 5,
    image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80',
    isPlaceholder: true,
  },
  {
    name: 'Tunde Bakare',
    role: 'Facilities Manager, Bakare & Co.',
    quote:
      'Our warehouse renovation had zero downtime for our operations. The site supervisor coordinated everything around our working hours.',
    rating: 5,
    image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=200&q=80',
    isPlaceholder: true,
  },
];

// ⚠️ placeholder — invented project names over stock photography,
// not real completed work. Replace with actual project photos once available.
export const projects = [
  {
    title: 'Aldgate Residences',
    category: 'Residential Estate',
    image: 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80',
    isPlaceholder: true,
  },
  {
    title: 'Marina Business Tower',
    category: 'Commercial',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
    isPlaceholder: true,
  },
  {
    title: 'Crestview Family Home',
    category: 'Residential',
    image: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=80',
    isPlaceholder: true,
  },
  {
    title: 'Harbor Logistics Warehouse',
    category: 'Industrial',
    image: 'https://images.unsplash.com/photo-1553413077-190dd305871c?auto=format&fit=crop&w=1200&q=80',
    isPlaceholder: true,
  },
];

// ⚠️ placeholder — invented names/roles over stock headshots, not
// real staff. Replace with your actual team before launch (or trim
// this section entirely if you'd rather not list individuals).
export const teamMembers = [
  {
    name: 'Chuka Graham',
    role: 'Founder & Principal Engineer',
    image: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80',
    isPlaceholder: true,
  },
  {
    name: 'Ifeoma Daniels',
    role: 'Lead Architect',
    image: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=400&q=80',
    isPlaceholder: true,
  },
  {
    name: 'Segun Adewale',
    role: 'Head of Project Management',
    image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80',
    isPlaceholder: true,
  },
  {
    name: 'Blessing Umeh',
    role: 'Structural Engineer',
    image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
    isPlaceholder: true,
  },
];

export const faqs = [
  {
    q: 'How long does a typical residential build take?',
    a: 'A standard 3-bedroom home typically takes 5–8 months from groundbreaking to handover, depending on design complexity and site conditions. You will receive a locked schedule before construction begins.',
  },
  {
    q: 'Do you provide free site consultations?',
    a: 'Yes. Every project begins with a free, no-obligation site visit and consultation so our estimators can give you an accurate quote — not a guess.',
  },
  {
    q: 'Can I make changes once construction has started?',
    a: 'Yes, through a formal change order process. Every change is documented with its cost and schedule impact and requires your written sign-off before work proceeds.',
  },
  {
    q: 'What areas do you operate in?',
    a: 'We are based in Port Harcourt and actively deliver projects across Rivers State and neighboring states. Contact us to confirm availability for your location.',
  },
  {
    q: 'Do you offer a warranty on completed work?',
    a: 'Every project includes a structural warranty (6–24 months depending on your plan), covering defects in workmanship and materials.',
  },
];
