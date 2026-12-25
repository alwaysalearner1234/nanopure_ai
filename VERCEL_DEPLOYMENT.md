# Vercel deployment notes

## Dependency correction

The original GitHub source requested `postcss@^10.4.20`, which does not exist. The client dependency is corrected to `postcss@^8.4.49`. `autoprefixer@^10.4.20` is a separate package and remains valid.

## Apply this fix to GitHub before redeploying

The Vercel log shows it cloned commit `a5bb1b9` from the GitHub `main` branch. Downloading this ZIP does not modify that GitHub repository. To make Vercel use the fix:

1. Extract this ZIP.
2. Copy/replace the contents of the `nanopure-ai/` folder into the root of your local clone of `https://github.com/alwaysalearner1234/nanopure_ai`.
3. Confirm `client/package.json` contains `"postcss": "^8.4.49"` (not `^10.4.20`).
4. Commit and push the changes to the `main` branch.
5. In Vercel, redeploy the new deployment after the new commit appears.

If you do not push the corrected files, Vercel will keep building the old GitHub commit and repeat the same ETARGET error.

## Deployment architecture

Vercel builds and hosts the Vite frontend (`client/dist`). The Express API must be deployed separately on a Node.js host. Set `VITE_API_BASE_URL` in Vercel to the public origin of that API. Configure `DATABASE_URL` (PostgreSQL) and `CLIENT_ORIGIN` on the API host. Do not rely on local SQLite files for persistent serverless production storage.

## Verification commands

Run from the repository root after installing dependencies:

```bash
npm install
npm run build --workspace=server
npm run build --workspace=client
npm test
```

The package correction and ZIP integrity have been checked, but these full install/build/test commands have not been confirmed successful in this environment.
