# ShiftLog

Factory attendance and overtime tracker. Installable PWA that works offline.
React + Vite + TypeScript + Tailwind, Firebase Auth + Cloud Firestore (free Spark plan), hosted on Vercel.

## Run it on your computer

Needs Node 22 or newer.

```bash
npm install
cp .env.example .env    # fill in after step 1 below
npm run dev
```

Without a `.env`, the app still runs in **Explore App** (preview) mode.

## 1. Connect Firebase (free)

1. Go to <https://console.firebase.google.com> → **Add project** (Analytics not needed). Stay on the **Spark** plan.
2. **Build → Authentication → Get started → Sign-in method**: enable **Email/Password** and **Google**.
3. **Build → Firestore Database → Create database**. Choose **production mode** and a region near your users
   (for India, `asia-south1`). The region cannot be changed later.
4. **Firestore → Rules**: replace everything with the contents of `firestore.rules`, then **Publish**.
   (Or from the terminal: `npx firebase-tools login` then `npx firebase-tools deploy --only firestore:rules --project YOUR_PROJECT_ID`.)
5. **Project settings → General → Your apps → Web (`</>`)**: register the app and copy the config values into `.env`.

## 2. Push to GitHub

Create an empty repository on GitHub, then in this folder:

```bash
git init
git add .
git commit -m "ShiftLog"
git branch -M main
git remote add origin https://github.com/YOUR_NAME/shiftlog.git
git push -u origin main
```

`.env` is ignored by git, so your values are not uploaded.

## 3. Deploy on Vercel

1. <https://vercel.com> → **Add New → Project** → import the repository. Vercel detects Vite on its own.
2. Under **Environment Variables**, add the six `VITE_FIREBASE_*` values from `.env`.
3. **Deploy**. If you change a variable later, redeploy: values are baked in at build time.
4. Back in Firebase: **Authentication → Settings → Authorized domains → Add domain** → your
   `something.vercel.app` address. Google sign-in fails without this.

## 4. Check before giving it to workers

The app logic was tested in preview mode. Sign-in, cloud sync and the security rules need your Firebase project,
so run through these once:

- [ ] Sign up with email, log out, log in, and use **Forgot password** (check spam).
- [ ] **Continue with Google** on an Android phone and on an iPhone, both in the browser and installed.
      If Google's window does not return inside the installed iPhone app, use email and password there.
- [ ] Mark a day, add OT, then see it in Firestore under `users/<uid>/entries`.
- [ ] Turn on airplane mode, mark a day, close and reopen the app, reconnect. The record should reach Firestore.
- [ ] Clear a day, check it appears in the Recovery Bin, restore it.
- [ ] Log in as a second user and confirm none of the first user's records appear.

## Install on a phone

- **Android (Chrome):** tap **Install** on the banner, or menu → **Install app**.
- **iPhone (Safari):** **Share** → **Add to Home Screen**.

Open the app once with internet and sign in; after that it works without a connection.

## How it behaves

| Topic | Behaviour |
| --- | --- |
| Dates | The phone's local date. A night shift that ends after midnight is logged by tapping the previous day. |
| Overtime | 0 to 16 hours, in 15-minute steps. Only on Present days. |
| Edited | Shown when an already-saved past day is changed. |
| Delete | Moves to the Recovery Bin for 7 days. The rules block deleting a record without a bin copy. |
| Purge | Expired items are hidden at once and erased the next time the app is opened online (no paid server functions). |
| Sign out | Removes the offline copy from that phone, for shared phones. |
| Preview mode | Sample data, kept only until the browser tab closes. |

## Project layout

```
src/
  lib/         firebase.ts, repo.ts (Firestore), guestRepo.ts (preview), entries.ts (rules of the data), dates.ts
  screens/     Welcome, Today, History, Summary, Settings (+ Recovery Bin)
  components/  DayEditor, Overlay (sheet/confirm), Badges, MonthSwitcher, InstallBanner
  hooks/       useInstall, useTheme, useToday
firestore.rules   per-user security
vite.config.ts    PWA manifest and service worker (manifest.json and sw.js are generated on build)
tests/            npm test
```
