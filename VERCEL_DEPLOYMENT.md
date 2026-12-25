# Vercel deployment notes

## Why the original deployment failed

`client/package.json` requested `postcss@^10.4.20`. That version range does not exist in the PostCSS 10.x line; PostCSS is currently distributed on the 8.x line. The valid Autoprefixer package is separately versioned as `autoprefixer@^10.4.20`.

The PostCSS dependency is corrected to `^8.4.49`.

## Deployment architecture

Vercel is configured to build and host the Vite client (`client/dist`). It does not automatically host this repository's long-running Express entry point. Deploy the Express API separately on a Node.js service and configure `VITE_API_BASE_URL` in Vercel to that service's public origin.

The API should use PostgreSQL in production (`DATABASE_URL`). Do not rely on local SQLite files for serverless/persistent production storage. Configure `CLIENT_ORIGIN` on the API to the deployed Vercel site URL.

## Verification commands

Run these from the repository root after dependency installation:

```bash
npm install
npm run build --workspace=server
npm run build --workspace=client
npm test
```

A successful dependency install and successful execution of all four commands are still required before calling the project fully verified. This bundle has not been able to run those commands because package installation timed out in the current environment.
