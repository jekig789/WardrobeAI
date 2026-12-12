# ClosetCast — Personal AI Wardrobe & Weather Stylist

A private React Native (Expo) iPhone app with **SideStore `.ipa` support** and **over-the-air updates (`expo-updates`)**.

## Features
- **One-Time Setup (`src/components/onboarding-modal.tsx`):** Choose your default style and enter your height (in feet/inches or cm) on first launch.
- **Scan Clothes (`src/app/scan.tsx`):** Take photos with your iPhone camera or upload up to 8 clothing photos from your library. Uses Google Gemini Vision to detect name, category, colors, warmth level, water-resistance, and matching styles.
- **My Closet (`src/app/closet.tsx`):** Browse, search, filter by category, edit tags, or remove items. Photos are persisted locally on your iPhone.
- **Weather-Aware Outfits (`src/app/index.tsx`):** Fetches live local weather via iPhone GPS (or a manual city) using Open-Meteo, supports Irish/Metric weather (`°C` & `km/h`) while keeping height in feet, uses Gemini + Google Search grounding for style advice, and builds outfits **strictly from clothes you uploaded**.
- **Over-the-Air Updates (`src/app/settings.tsx`):** Once installed via SideStore, fixes pushed via `eas update --branch production` download automatically when you open the app (or via **Check for App Updates** in Settings).

---

## Option A: Install Standalone `.ipa` with SideStore (No Mac, No \$99 Apple Fee)
1. Upload this `wardrobe-ai` folder to a **GitHub** repository (private or public, with branch `main`).
2. In your GitHub repo, open the **Actions** tab $\rightarrow$ select **Build ClosetCast Unsigned iOS IPA (SideStore)** $\rightarrow$ click **Run workflow**.
3. When it finishes (~8–12 min), download the **`ClosetCast-iOS-IPA`** artifact zip, unzip `ClosetCast.ipa`, send it to your iPhone (Files / iCloud Drive / AirDrop), and install it inside **SideStore**.
4. **Future bug fixes / updates:** After updating code here, run:
   ```powershell
   $env:EAS_NO_VCS="1"; npx.cmd eas-cli@latest update --branch production --message "Describe fix"
   ```
   The installed SideStore app on your iPhone pulls the update automatically without rebuilding the `.ipa`.

## Option B: Run Live During Development via Expo Go
```powershell
cd C:\Users\liamh\.gemini\antigravity\scratch\wardrobe-ai
npx.cmd expo start --go --lan -c
```
*(Or `npx.cmd expo start --go --tunnel ngrok -c` if your Wi-Fi blocks local connections.)*
