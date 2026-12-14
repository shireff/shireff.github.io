/* Where a trial request goes.
 *
 * The page has no backend of its own, so it needs one destination, and it is
 * set here rather than baked into the markup. Fill in whichever exists and the
 * form starts using it; the other two can stay empty.
 *
 *   formEndpoint    a URL that accepts POST JSON (a form service, a Vercel
 *                   function, anything that answers 2xx). Preferred: the
 *                   visitor never leaves the page.
 *   contactWhatsApp a sales number in international form, digits only, e.g.
 *                   "201234567890". The request opens in WhatsApp.
 *   contactEmail    a public inbox. The request opens in the visitor's mail app.
 *
 * Order of use: endpoint, then WhatsApp, then email. With all three empty the
 * form still composes the request and hands it to the visitor's mail app, and
 * `build.mjs` prints a warning so an unconfigured page is never shipped by
 * accident.
 */
window.MARKETING_CONFIG = {
  formEndpoint: '',
  contactWhatsApp: '',
  /* No public inbox has been agreed, so there is none on the page. */
  contactEmail: '',
};
