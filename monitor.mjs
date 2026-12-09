import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const BOOKING_URL = 'https://s.pathe.fr/fr/V3116S59574/booking?pos=c2VhdGluZw%3D%3D';
const EXPECTED = 5;
const END = Date.parse('2026-12-16T19:00:00Z');

export function parseFreeSeats(text) {
  const match = text.trim().match(/^(\d+)\s+places?\s+libres?$/i);
  if (!match) throw new Error('Compteur absent ou invalide : aucun nombre de places ne peut être confirmé.');
  const count = Number(match[1]);
  if (!Number.isSafeInteger(count)) throw new Error('Compteur de places invalide.');
  return count;
}

function report(text) {
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n');
}

async function main() {
  if (Date.now() >= END) {
    report('Surveillance terminée : la séance du 16 décembre 2026 à 20 h (Paris) a commencé.');
    return;
  }
  const { chromium } = await import('playwright');
  let browser;
  let page;
  const diagnostics = [];
  try {
    browser = await chromium.launch({ headless: false });
    page = await browser.newPage({ locale: 'fr-FR' });
    page.on('pageerror', error => diagnostics.push({type: 'javascript', message: error.message.slice(0, 300)}));
    page.on('requestfailed', request => diagnostics.push({type: 'network', path: new URL(request.url()).pathname, error: request.failure()?.errorText}));
    page.on('response', response => {
      const url = new URL(response.url());
      if (url.hostname === 's.pathe.fr' && (response.status() >= 400 || /\/seating$|\/jwt\/token$/.test(url.pathname))) {
        diagnostics.push({type: 'http', path: url.pathname, status: response.status(), challenge: response.headers()['www-authenticate'] || null});
      }
    });
    const navigation = await page.goto(BOOKING_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    diagnostics.push({type: 'navigation', status: navigation?.status()});
    if (navigation && navigation.status() >= 400) throw new Error('La page de réservation renvoie HTTP '+navigation.status());
    const heading = page.getByRole('heading', { name: /^\d+\s+places?\s+libres?$/i });
    await heading.waitFor({ state: 'visible', timeout: 60000 });
    const freeSeats = parseFreeSeats(await heading.innerText());
    const timestamp = new Date().toISOString();
    if (freeSeats !== EXPECTED) {
      report(`ALERTE — séance 59574 : ${freeSeats} place(s) libre(s), référence ${EXPECTED}. Contrôle : ${timestamp}.\n\nRéservation : ${BOOKING_URL}`);
      console.error(`::error title=Places Pathé modifiées::${EXPECTED} → ${freeSeats} places libres. Voir le résumé du contrôle.`);
      process.exitCode = 1;
    } else {
      report(`Compteur confirmé : ${freeSeats} places libres. Aucun changement. Contrôle : ${timestamp}.`);
    }
  } catch (error) {
    if (page) {
      try {
        report('Diagnostic : '+JSON.stringify({title: await page.title(), visibleText: (await page.locator('body').innerText({timeout: 3000})).slice(0, 1800), requests: diagnostics.slice(-20)}));
      } catch { report('Diagnostic réseau : '+JSON.stringify(diagnostics.slice(-20))); }
    }
    report(`SURVEILLANCE INDISPONIBLE — impossible de lire le compteur. Une erreur de lecture ne signifie pas que les places ont changé.\n\n${error.message}`);
    console.error('::error title=Lecture Pathé impossible::Compteur non confirmé. Voir le résumé du contrôle.');
    process.exitCode = 2;
  } finally {
    await browser?.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
