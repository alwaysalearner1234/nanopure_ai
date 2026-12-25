# NanoPure AI — Node.js 26 / better-sqlite3 deployment fix

## What this patch fixes

The supplied Vercel build log shows Node.js `v26.15.1` compiling `better-sqlite3@11.10.0` from source. Compilation fails against Node 26's V8 API (`GetPrototype`, `GetIsolate`, and `This` are missing). This is a native-addon/runtime compatibility failure, not a React or TypeScript error.

This patch pins the project to Node.js 22.x for Vercel builds and local development.

## Apply it

1. Extract this ZIP.
2. In the extracted folder, copy `.nvmrc` to the root of your GitHub repository.
3. Open the repository's existing root `package.json`. Add this property at the top level (do not create a second `engines` property):

   ```json
   "engines": {
     "node": "22.x"
   },
   ```

   If you prefer, the included `package.json` is the root manifest reconstructed from the source provided earlier, with the Node engine pin added. Compare it with your current root manifest before replacing it, so you do not overwrite any newer scripts or dependencies.

4. In Vercel, open your project → Settings → Build and Deployment → Node.js Version → select `22.x`.
   The root `engines.node` setting also pins the build version and overrides the project setting on new deployments.
5. Commit and push the changes to the same GitHub branch connected to Vercel.
6. Trigger a fresh deployment. Confirm the install log uses Node.js 22.x, not 26.x.

## Warnings in the supplied log that are not the cause

- `Unknown env config "cache-dir"`: npm configuration warning; not the install-stopping error shown here.
- `prebuild-install` deprecated: warning.
- `recharts@2.15.4` deprecated: warning; not the current failure.

## Verification status

This patch addresses the specific Node.js 26 native compilation failure shown in the supplied log. It has not been tested against the live GitHub repository or a Vercel deployment. After Node is pinned to 22.x, rerun the deployment; any subsequent error will be a separate issue to diagnose.
