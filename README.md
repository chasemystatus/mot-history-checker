# MOT History Checker

A responsive page for looking up a vehicle’s recent recorded MOT tests. I built it as part of my SheCodes front-end refresher.

**[View the live site](https://dvsa-mot-history-checker.netlify.app/)**

## Screenshots

These show the search form without a vehicle registration.

| Desktop view                                                                         |
| ------------------------------------------------------------------------------------ |
| ![MOT History Checker search form on a desktop screen](docs/screenshots/desktop.png) |

| Narrow screen view                                                                 |
| ---------------------------------------------------------------------------------- |
| ![MOT History Checker search form on a narrow screen](docs/screenshots/narrow.png) |

## Features

- Search for a vehicle by registration number.
- Show its registration, make, model and up to three recent recorded MOT tests.
- Display test dates in UK format, pass or fail results, and odometer readings with their returned units.
- Show clear messages when there are no recorded tests, a registration is not found, or a request fails.
- Show a safety recall message with a link to GOV.UK when DVSA reports an outstanding recall.

## Built with

- HTML, CSS and JavaScript for the page and responsive layout.
- A Netlify Function to request data from the DVSA MOT History API without exposing credentials in the browser.
- Netlify Blobs and in-memory caching for the DVSA access token.

## Run locally

You need Node.js, the Netlify CLI and access to the DVSA MOT History API.

1. From the repository root, run `npm install`.
2. Put the DVSA values in a local `.env` file. The function uses `DVSA_CLIENT_ID`, `DVSA_CLIENT_SECRET`, `DVSA_SCOPE`, `DVSA_TOKEN_URL` and `DVSA_API_KEY`. Keep their values private. The `.env` file is ignored by Git.
3. Run `netlify dev`, then open [http://localhost:8888/](http://localhost:8888/).

For deployment, set the same values as server-side environment variables in Netlify. When deploying this standalone repository with Netlify, use the repository root as the base directory; `netlify.toml` publishes `public`.

## Data notes

This page shows recorded MOT history, not a current assessment of the vehicle’s condition or road legality. The recall message appears only when DVSA returns `Yes`. Other recall statuses must not be read as confirmation that there is no recall. For an official recall check, use [GOV.UK’s vehicle recall checker](https://www.gov.uk/check-vehicle-recall).
