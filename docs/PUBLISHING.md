# Publishing Checklist

Melt is maintained in its own public repository: [PhillipVedder/melt-portfolio](https://github.com/PhillipVedder/melt-portfolio). It contains only this implementation, not source or assets from the earlier application. The [hosted practice demo](https://phillipvedder.github.io/melt-portfolio/) serves a fixed-price client only.

## Repository Presentation

Repository name: `melt-portfolio`

Description: `Pour virtual dollars between stocks, preview allocations and stress-test a portfolio. Interactive practice demo with optional local Finnhub quotes.`

Topics: `react`, `typescript`, `fintech`, `portfolio-visualization`, `canvas`, `finnhub`, `playwright`, `data-visualization`, `d3`, `portfolio-simulator`, `vitest`, `nodejs`.

Keep the profile demo link and recording in sync with the repository. Do not imply this paper-trading project manages real assets or provides investment advice.

## Before a Release

1. Rotate any API key previously shared in a conversation or elsewhere; keep the replacement only in `.env`.
2. Run `npm run check`, `npm run test:e2e`, `npm run format:check`, `npm run security:check`, and `npm audit`.
3. Run `git status --short --ignored` and confirm `.env`, `node_modules`, built assets, and local browser reports are ignored.
4. Inspect the staged diff. Do not add user backups or credentials.
5. Commit and push to the existing repository. Create a versioned release only after its commit passes CI; describe both functionality and limitations.
6. Verify GitHub Actions and the rendered README. Keep secret scanning, push protection, and private vulnerability reporting enabled where available.
7. Check the Pages deployment at the project URL. Only `dist-demo` is public. Never deploy the local Node service, personal quotes, backups, or environment files.

The CI workflow needs no Finnhub secrets. Its browser suite uses isolated test fixtures. Real-provider smoke tests are opt-in and should not be added to public pull-request jobs with a shared key.
