# TradeTokk Deployment Guide

Follow these steps to host **TradeTokk** on GitHub Pages.

## 1. Create a GitHub Repository
1. Log in to your [GitHub account](https://github.com/).
2. Create a new repository named `tradetokk`.
3. Keep it **Public** (required for free GitHub Pages).
4. Do **not** initialize with a README, license, or `.gitignore` (we already have one).

## 2. Link Local Repository to GitHub
In your terminal, run the following commands (replace `YOUR_USERNAME` with your actual GitHub username):

```bash
git remote add origin https://github.com/YOUR_USERNAME/tradetokk.git
git branch -M main
git push -u origin main
```

## 3. Enable GitHub Pages
1. Go to your repository's **Settings** tab on GitHub.
2. Click on **Pages** in the left sidebar.
3. Under **Build and deployment > Branch**, select `main` and `/ (root)`.
4. Click **Save**.
5. After a minute, your site will be live at `https://YOUR_USERNAME.github.io/tradetokk/`.

## 4. Whitelist Domain in Firebase Console
Because we use Firebase Authentication, you must allow the GitHub Pages domain to interact with your Firebase project:

1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Select your **TradeTokk** project.
3. Navigate to **Authentication > Settings > Authorized domains**.
4. Click **Add domain**.
5. Enter your GitHub Pages domain: `YOUR_USERNAME.github.io`.
6. Click **Add**.

## 5. Verification
- Open your browser and go to `https://YOUR_USERNAME.github.io/tradetokk/`.
- Verify the splash screen loads and redirects to the feed.
- Test the login/signup functionality.

---
*Note: All paths in this project use relative links, so it should work perfectly on GitHub Pages subdirectories.*
