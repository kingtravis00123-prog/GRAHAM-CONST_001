// ==========================================================
// scripts/check-placeholder-content.mjs
// Scans config/site.js for content explicitly flagged as
// fabricated/placeholder (isPlaceholder / isPlaceholderImage)
// and prints an itemized report.
//
// Runs automatically at server boot (see server.js) as a
// non-blocking warning, and can be run standalone any time:
//   npm run check-content
//
// Exit code is 1 when placeholder content remains — harmless for
// the boot-time warning (which ignores it), but makes this usable
// as a CI/pre-deploy gate if you want to hard-block a launch until
// every item is replaced: `npm run check-content || exit 1`.
// ==========================================================

import { company, stats, whyUs, testimonials, projects, teamMembers, services } from '../config/site.js';

export const findPlaceholders = () => {
  const findings = [];

  if (company.foundedYear === 2011) {
    findings.push({ area: 'company.foundedYear', detail: `Currently ${company.foundedYear} — confirm this is the real founding year.` });
  }

  stats.forEach((s, i) => {
    if (s.isPlaceholder) {
      findings.push({ area: `stats[${i}]`, detail: `"${s.value}${s.suffix} ${s.label}" is fabricated.` });
    }
  });

  whyUs.forEach((w, i) => {
    if (w.isPlaceholder) {
      findings.push({ area: `whyUs[${i}] (${w.title})`, detail: 'Contains a fabricated statistic embedded in the copy.' });
    }
  });

  testimonials.forEach((t, i) => {
    if (t.isPlaceholder) {
      findings.push({ area: `testimonials[${i}]`, detail: `"${t.name}" is a fabricated person with a fabricated quote and stock photo.` });
    }
  });

  projects.forEach((p, i) => {
    if (p.isPlaceholder) {
      findings.push({ area: `projects[${i}]`, detail: `"${p.title}" is a fabricated project name over stock photography.` });
    }
  });

  teamMembers.forEach((m, i) => {
    if (m.isPlaceholder) {
      findings.push({ area: `teamMembers[${i}]`, detail: `"${m.name}" is a fabricated person over a stock photo.` });
    }
  });

  const placeholderImageCount = services.filter((s) => s.isPlaceholderImage).length;
  if (placeholderImageCount > 0) {
    findings.push({ area: 'services[*].image', detail: `${placeholderImageCount} service images are stock photography, not real project photos.` });
  }

  return findings;
};

export const printPlaceholderReport = ({ quiet = false } = {}) => {
  const findings = findPlaceholders();
  if (findings.length === 0) {
    if (!quiet) console.log('✅ No flagged placeholder content remaining in config/site.js.');
    return findings;
  }

  console.warn(`\n⚠️  ${findings.length} placeholder content item(s) still in config/site.js — see CONTENT_CHECKLIST.md before launch:`);
  findings.forEach((f) => console.warn(`   • ${f.area}: ${f.detail}`));
  console.warn(''); // trailing blank line for readability in logs
  return findings;
};

// Allow `node scripts/check-placeholder-content.mjs` directly, not just as an import.
const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const findings = printPlaceholderReport();
  process.exit(findings.length > 0 ? 1 : 0);
}
