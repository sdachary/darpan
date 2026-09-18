# Darpan — User Guide

AI-powered social media audit and content strategy platform. Run a full profile audit, get a 30-day strategy, and download reports.

## Getting Started

### Sign In
1. Open the app URL and click **Get Started**.
2. Register or sign in with your **email and password** (shared Better-Auth; password must be at least 12 characters with upper/lowercase, a number, and a special character).
3. Forgot your password? Use **Forgot?** on the login screen — we email you a reset link.
4. Once signed in, you land on the **Dashboard**.
5. Use the language switcher in the sidebar to toggle **English / हिन्दी**.

## Dashboard
- Lists your **profiles** (platform, handle, followers, engagement rate).
- **Add Profile** → takes you to the Profile Audit page.
- **View Audit** on a profile card opens that profile's latest audit.

## Run an Audit
1. Go to **Profile Audit** in the sidebar (or **Add Profile**).
2. Select a platform (Instagram, Facebook, LinkedIn, YouTube, TikTok, Reddit, X, Snapchat).
3. Enter the profile URL.
4. Choose a data method:
   - **Manual Entry** — fill in handle, followers, engagement, bio, etc.
   - **Upload CSV** — select an Insights CSV (data is staged for parsing).
   - **OAuth Login** — connect the account (stub; API integration is planned).
5. Click **Run Full AI Analysis** — Gemini analyzes the profile and generates a structured report with **Audit**, **Strategy**, **Grid**, and **Brand Kit** sections.
6. **Export PDF** to download the report.

## Reports
- Lists every saved audit per profile (handle, platform, date).
- **Re-scan** — run a fresh AI analysis for the profile.
- **Download PDF** — save the report as a PDF.
- **View Online** — jump back to the audit view.
- **Scheduled Scans** — set up automatic re-audits per profile (daily / weekly / monthly). Due scans run via the worker's cron trigger.

## Settings
- **Consent Preferences** — view and revoke data-processing consents (DPDP).
- **Download My Data** — export a JSON archive of your profiles, audits, and consent history.
- **Delete Account** — start a 30-day cooling period; your account and data are permanently erased after it expires. You can cancel the request anytime within the period.

## Pricing
Free and Pro plans are listed on the **Pricing** page. Upgrading opens a Stripe Checkout session.

## Support
- **Email**: [dpo@darpan.app](mailto:dpo@darpan.app)
- **Response time**: Within 24 hours on business days
- **Bug reports**: Include your account email, browser version, and steps to reproduce