## Development & Browser Verification (Windows)

- For manual CLI use, Astro supports `astro dev --background` (`astro dev stop`, `astro dev status`, `astro dev logs`).
- **When auditing locally with Chrome DevTools MCP on Windows**, run `npx astro preview --port 4321 --host 127.0.0.1` (or `npx astro dev --port 4321 --host 127.0.0.1`) as a daemon process outside the sandbox (`IsDaemon: true`, `BypassSandbox: true`) so host Chrome can reach it reliably, and stop the daemon task when finished.
- **Prevent Chrome DevTools hangs on animated pages (GSAP / Lenis):**
  - Always pass `waitForStableDom: false` to `evaluate_script`.
  - Keep `evaluate_script` callbacks **synchronous** (never `await` long `setTimeout` sleeps inside CDP; split scroll/click and DOM inspection into separate calls).
  - Always pass an explicit `timeout` (`10000`–`12000` ms) to `new_page` and `navigate_page`.
  - Call `list_pages` first and pass explicit `pageId` values; verify `390x844x2,mobile,touch`, `768x1024x2,mobile,touch`, and `1440x900x1`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Estado del proyecto

Antes de seguir con el desarrollo, lee `DESARROLLO.md` (estado, convenciones y pendientes) y `PRODUCT.md`.
