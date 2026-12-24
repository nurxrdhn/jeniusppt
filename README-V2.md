# JeniusPPT 2.0.0
Base: GitHub main 73f65ece (15 October 2026). All original web features retained; local uncommitted versions were not supplied. New responsive toolbar, brand animation, subscription page, and Android Trusted Web Activity shell.

## Web
Node.js 22+, npm ci, npm run build. For local development: npm run dev.
Deploy from a separate branch to Vercel first, verify release-v2.json and /.well-known/assetlinks.json, then promote after backup. Existing Firebase configuration should be retained. Do not place service secrets in client variables or commit them.

## Subscription
Run server/subscriptions.sql in the dedicated Neon database, set the server environment from .env.example. MAPAY must supply an authenticated customer-merchant create and status contract. Until then checkout stays disabled. No admin credentials should be used. Verify currency, amount, payment reference and actual final settlement against MAPAY. Plans are membership options; existing features remain available. No automatic renewal.

## Android
The new package online.jeniusppt.app requires Android 7+ and a compatible browser to load the live web app; native opening animation then Trusted Web Activity when the HTTPS Digital Asset Links verification succeeds. Google sign-in uses the official browser. For the signed APK, verify the web domain's /.well-known/assetlinks.json with the app certificate SHA-256. Without verification, a Custom Tab/browser may show a toolbar.
The APK was packaged and verified with Android SDK build tools; Gradle's repository access was blocked here. Standard Gradle build on Windows with Android SDK 35, Gradle 8.9, JDK 17:
    cd android
    gradle :app:assembleRelease
For a signed release set JP_KEYSTORE and JP_STOREPASS in the environment using the separately stored signing file. Keep this key offline and never upload to GitHub. New package does not overwrite the previous Android package.
