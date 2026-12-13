# Google sign-in for WERKAR staging

Google OpenID Connect can authenticate management users without Cloudflare Access. Existing D1 role checks apply to every management API request. The public enquiry API retains its current authentication. Keep staging on its own Worker and D1 database.

1. Apply the migrations to the staging D1 database, including 0015. Check that the target binding is the staging database before applying changes.
2. In Google Cloud, create a Web application OAuth client for the staging Worker. Register its exact HTTPS callback URL, ending in `/auth/google/callback`. If the Google app is in testing mode, add the approved users as test users.
3. Configure the staging Worker with `AUTH_PROVIDER=google`, `GOOGLE_CLIENT_ID` and `GOOGLE_REDIRECT_URI`. Store `GOOGLE_CLIENT_SECRET` as a Worker secret. Ensure the Worker runs first for `/auth/google/*`, management pages and API routes.
4. If the management user table is empty, set `GOOGLE_BOOTSTRAP_ADMIN_EMAIL` to the approved administrator's Gmail address. Open `/management.html` and sign in with that account. Google must confirm ownership of that address. The first login creates the administrator and an audit record in one transaction. Remove the bootstrap setting after verification. For a database with existing users, use the existing account provisioning flow to register the verified Google identity explicitly.
5. To enroll another user, have them sign in and provide their own `google:<subject>` identifier from the access-denied screen. Verify the person's identity, create their account, grant only the required roles and activate it via the user management panel.
6. Verify the allowed and denied sign-in paths, project permissions, logout and account deactivation with synthetic records. Obtain approval before publishing production changes.

Keep the previous Access configuration available for rollback. When `AUTH_PROVIDER=google`, only the Google-backed management session is accepted by the Worker. Otherwise the existing Access integration applies. If an Access policy already protects the same staging URL, it will still run before the Worker. Use a separate staging hostname to test Google login independently before making changes to that policy.


## Deploy from the staging branch

Use the existing Cloudflare account with the staging D1 database. The staging-only script checks the Worker name, D1 binding and Git branch, then packages the Worker before checking the schema and deploying. It does not need the Cloudflare Git build integration. The staging package serves only the management HTML and its JavaScript. Run from a clean checkout.

- Register `https://werkar-management-staging.arifkosar.workers.dev/auth/google/callback` on the staging Google OAuth client.
- Run `node worker/deploy-staging.mjs --check` to package locally without deploying.
- In your authorized Wrangler session, provide `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` through the local environment. For the first staging login, also set `GOOGLE_BOOTSTRAP_ADMIN_EMAIL` to the approved Gmail address. Run `node worker/deploy-staging.mjs --deploy`.
- After the first administrator signs in, redeploy with `GOOGLE_BOOTSTRAP_ADMIN_EMAIL` unset to remove it. Verify staging login and authorization before requesting any production release.

## Stage 4 integration gate
Run `node worker/deploy-staging.mjs --verify-db` for a read-only audit. Check the target D1 and save a private backup and restore point before any approved schema work. Do not replay the legacy 0018 lifecycle migration. A historical name or pre-existing object requires reconciliation first. Apply only reviewed missing steps separately. Deployment checks history and stops on drift, including in Workers Builds. Restore the last known good Worker if login fails. Worker rollback does not undo database changes.
