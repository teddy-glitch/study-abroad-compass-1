# Study Abroad Compass

Free, honest, zero-commission AI consultancy web and mobile (Android & iPhone PWA / Capacitor) application helping students and families plan international higher education from first idea to boarding their flight.

## Key Features
- **Required Verified Account Gate**: Email, Password, Passport Number, Academic Years, Results, Preferred Country, Budget, and multi-language test support (**IELTS, PTE, TOEFL, German Goethe/TestDaF, Japanese JLPT**) + server-verified **"I am not a robot" CAPTCHA** on both Sign Up and Login.
- **Unbiased Qualification & Budget Matcher**: Scores **12 countries** (USA, UK, Germany, Canada, Australia, Japan, Russia, France, Netherlands, Switzerland, Ireland, Italy), **22 cities**, **23 universities**, and **41 courses** purely on student profile fit.
- **True Full Cost Transparency**: Shows Offer Letter Fees, Annual Tuition, Health Insurance, Visa Application Fees, Medical Tests, Living Costs, and Proof of Funds in one view.
- **Scholarships & "Easiest Way" Guides**: 14 major scholarships (DAAD, MEXT, Russian Quota / Open Doors, Chevening, Fulbright, Australia Awards, Lester B. Pearson, Eiffel, TU Delft van Effen, ETH ESOP, GOI-IES Ireland, Italy DSU, Erasmus Mundus) with actionable strategies.
- **SOP & University/City Research Lab**: Research specific university labs, admissions focus, city part-time jobs, and generate tailored Statements of Purpose.
- **Direct Offer Letter Application**: Choose Country → University → Course → Intake, upload original required documents (multipart file upload), and track status from submission to Unconditional Offer Letter.
- **Authentic News & Policy Updates**: Filterable updates on scholarships, visa success/rejections, university success rates, new offers, recruitments, and collaborations.
- **24/7 AI Consultant & Pitch/About Tab**: Profile-aware AI guidance plus a dedicated presentation overview of the 4 core problems solved.

## Quick Start (Web & Local Presentation)
1. Install dependencies (already installed):
   ```powershell
   npm.cmd install
   ```
2. Build & start the full-stack app (Express API + SQLite + built React frontend):
   ```powershell
   npm.cmd run build
   node server/index.js
   ```
   Open **http://localhost:4000** in your browser.
   *(Optional: set `GEMINI_API_KEY` in your environment to route AI Consultant replies through Gemini; otherwise the built-in profile-aware consultancy engine runs automatically offline.)*

## Demo Student Account (For Presentation)
- **Email**: `aarav.sharma@student.edu`
- **Password**: `Compass@2026`
- *(Complete the "I am not a robot" CAPTCHA check on the Login screen, or register a brand-new student account.)*

## Mobile (Android & iPhone)
- **PWA (iPhone Safari & Android Chrome)**: Open the hosted URL on mobile and tap **Add to Home Screen** (`public/manifest.json` + `public/sw.js`).
- **Native Wrapper (Capacitor)**: Configured in `capacitor.config.json` (`webDir: "dist"`). Run `npx cap add android` / `npx cap add ios` and `npx cap sync` after `npm.cmd run build`.
