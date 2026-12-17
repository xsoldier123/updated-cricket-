# Cricket Scorer (Vite + React + Firebase)

## Firebase setup
1. console.firebase.google.com: create a project and add a Web app.
2. Authentication > Sign-in method: enable Email/Password, Google, Anonymous.
3. Authentication > Settings > Authorized domains: add `localhost`.
4. Firestore Database: create it, paste `firestore.rules` into the Rules tab, publish.

## Run locally (Termux)
    pkg install nodejs-lts
    npm install
    cp .env.example .env
    nano .env
    npm run dev

Keep the project in `~`, not `/sdcard`.

## Push to GitHub
    pkg install git gh
    gh auth login
    git init
    git add .
    git commit -m "Cricket scorer"
    gh repo create cricket-scorer --public --source=. --push

`.env` is ignored by git.

## Deploy to Vercel
1. vercel.com > Add New > Project > import the repo (Vite is detected).
2. Add the four `VITE_FIREBASE_*` variables under Environment Variables, then Deploy.
3. Add the Vercel domain to Firebase Authorized domains.

Changing a variable needs a redeploy. Firebase web keys are visible in any live app, so `firestore.rules` is what protects the data.

## Offline
Deploy to Vercel, or run `npm run build && npm run preview`. Open and sign in once while online.
