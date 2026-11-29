# Pooja Boutique Work Designers — Website + Android PWA

A mobile-friendly blouse design catalogue with public browsing and a private Firebase admin panel. Admin can add, edit, and delete designs and update prices/images without changing the app code.

## Included
- Responsive catalogue, search, category filter, price sorting and design details
- Admin sign-in using Firebase Authentication
- Design data in Cloud Firestore
- Image uploads in Firebase Storage
- Installable PWA manifest and service worker
- Demo cards before Firebase is configured

## Step 1 — Create Firebase project
1. Open https://console.firebase.google.com/ and sign in with your Google account.
2. Select **Add project**, name it `pooja-boutique-designers`, and finish setup.
3. In Project Overview, click the Web `</>` icon, register the app, and copy the Firebase config.
4. Open `app.js` and replace all six `PASTE_...` values in `firebaseConfig` with your real values. Keep the quotes.

## Step 2 — Turn on database and images
1. Firebase Console → Build → Firestore Database → Create database. Choose production mode and a nearby region.
2. Firestore → Rules: paste `firestore.rules`, replace `REPLACE_WITH_YOUR_ADMIN_EMAIL` with the exact admin email, and Publish.
3. Build → Storage → Get started. If Firebase asks you to enable billing for Storage, follow its current setup requirements before using image uploads.
4. Storage → Rules: paste `storage.rules`, replace the admin email, and Publish.

## Step 3 — Create your private admin login
1. Build → Authentication → Get started → Sign-in method → enable **Email/Password**.
2. Authentication → Users → Add user.
3. Enter your admin email and a strong password. Do not share this password.
4. Use the same email in both rules files.

## Step 4 — Publish the website
Easy option: use Firebase Hosting.
1. Install Node.js on a computer, then open a terminal in this folder.
2. Run:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase init hosting
   ```
3. Select your Firebase project, set public directory to `.`, configure as a single-page app: **No**, do not overwrite `index.html`.
4. Run `firebase deploy --only hosting`.
5. Firebase prints your live website URL.

You can also deploy this folder to another HTTPS static host. PWA installation requires HTTPS (localhost is okay for testing).

## Step 5 — Install on Android
1. Open your deployed HTTPS website in Chrome on Android.
2. Tap the browser menu (⋮) → **Install app** or **Add to Home screen**.
3. The boutique catalogue will appear like an app on your home screen.

## Add or update designs
1. Open the live website and tap **Admin**.
2. Sign in using your admin email and password.
3. Fill design name, category, price, description and choose a photo.
4. Tap **Save design**. Use Edit to change details or price; Delete to remove a design.

## Important notes
- Visitors can browse without signing in. Only the admin email in the Firebase rules can modify the catalogue.
- The Firebase web config is intended to be present in a client app; security comes from Firestore/Storage rules and Authentication, not from hiding the config.
- Never publish admin passwords or service-account private keys.
- Demo designs are sample placeholders. Replace them with your own boutique photos and accurate prices.
- If Storage asks for a billing plan, do not enter payment details unless you and your parent/guardian have reviewed the terms and costs.
- After changing app source files, redeploy. Normal catalogue edits in Admin do not require redeployment.
