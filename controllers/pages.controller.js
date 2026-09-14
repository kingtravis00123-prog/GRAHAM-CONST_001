// ==========================================================
// controllers/pages.controller.js
// Renders every static/content page.
//
// Pattern: each handler builds a `meta` object (title/description/
// canonical path) and passes only the data that page needs.
// This keeps views defensive by default — a view never assumes
// a variable exists that its controller didn't explicitly send.
// ==========================================================

import {
  company,
  stats,
  services,
  whyUs,
  buildSteps,
  pricingPlans,
  testimonials,
  projects,
  teamMembers,
  faqs,
} from '../config/site.js';

export const renderHome = (req, res) => {
  res.render('pages/index', {
    meta: {
      title: 'Graham Construction | Premium Building Contractors in Port Harcourt',
      description:
        'Graham Construction delivers residential, commercial, and infrastructure projects across Rivers State — on schedule, on budget, and built to last. Request a free quote today.',
      path: '/',
    },
    stats,
    services: services.slice(0, 6),
    whyUs: whyUs.slice(0, 3),
    testimonials,
    projects,
  });
};

export const renderServices = (req, res) => {
  res.render('pages/services', {
    meta: {
      title: 'Our Services | Graham Construction',
      description:
        'Explore Graham Construction\'s full range of services — residential and commercial construction, renovation, architectural design, project management, and civil infrastructure.',
      path: '/services',
    },
    services,
    process: buildSteps,
  });
};

export const renderWhyUs = (req, res) => {
  res.render('pages/why-us', {
    meta: {
      title: 'Why Choose Us | Graham Construction',
      description:
        'Licensed, insured, and trusted by 320+ clients. See why homeowners and developers across Rivers State choose Graham Construction for their next project.',
      path: '/why-us',
    },
    whyUs,
    stats,
    teamMembers,
  });
};

export const renderPricing = (req, res) => {
  res.render('pages/pricing', {
    meta: {
      title: 'Pricing Plans | Graham Construction',
      description:
        'Transparent, itemized pricing plans for residential and commercial construction projects. No hidden costs — see what your investment includes.',
      path: '/pricing',
    },
    pricingPlans,
    faqs,
  });
};

export const renderAbout = (req, res) => {
  res.render('pages/about', {
    meta: {
      title: 'About Us | Graham Construction',
      description: `Founded in ${company.foundedYear}, Graham Construction has delivered 320+ projects across Rivers State. Learn about our story, our values, and the team behind the builds.`,
      path: '/about',
    },
    stats,
    teamMembers,
    testimonials: testimonials.slice(0, 2),
  });
};

export const renderContact = (req, res) => {
  res.render('pages/contact', {
    meta: {
      title: 'Get a Free Quote | Graham Construction',
      description:
        'Request a free, no-obligation quote for your next construction project. Call, WhatsApp, or fill out our form and our team will respond within 24 hours.',
      path: '/contact',
    },
    formData: {},
    errors: [],
    success: false,
  });
};

export const render404 = (req, res) => {
  res.status(404).render('errors/404', {
    meta: {
      title: 'Page Not Found | Graham Construction',
      description: 'The page you are looking for could not be found.',
      path: req.originalUrl,
    },
  });
};

export const render500 = (req, res) => {
  res.status(500).render('errors/500', {
    meta: {
      title: 'Something Went Wrong | Graham Construction',
      description: 'An unexpected error occurred.',
      path: req.originalUrl,
    },
  });
};
