# Plabs — pathology laboratory workspace

A complete React and Vite frontend demonstration of a pathology LIMS. Designed for a fictional Indian laboratory and a fictional SaaS platform, with separate Super Admin and Lab Admin workspaces. All records, sessions, notifications, invoices and workflows are simulated in the browser.

## Install and run

Use Node.js 22.12+ or Node.js 24 LTS. From the workspace:

```powershell
cd C:\Users\Admin\Desktop\PLABS\plabs-frontend
npm.cmd install
npm.cmd run dev
```

Open the local URL printed by Vite, normally `http://127.0.0.1:5173`.

On macOS/Linux, use `npm` instead of `npm.cmd`.

```powershell
npm.cmd run build
npm.cmd run preview
```

The production build is generated in `dist/`. A static host must rewrite unknown application paths to `index.html` to support React Router’s browser history.

## Deploying and refreshing application routes

The application uses React Router's `BrowserRouter`. A direct visit or refresh at `/login`, `/admin/patients` or `/super-admin/dashboard` must serve `index.html` so React can render the requested page. A missing hosting rewrite causes a server 404 before the application can load.

### Vercel

The project's `vercel.json` configures Vercel's SPA rewrite to `/index.html`, following [Vercel's Vite deployment guidance](https://vercel.com/docs/frameworks/frontend/vite#using-vite-to-make-spas). Commit the file and redeploy the existing Vercel project for the fix to take effect.

In Vercel, the project Root Directory must be the directory containing this `package.json` and `vercel.json`. If the repository starts at `plabs-frontend`, leave the Root Directory at its default. If the repository contains the outer `PLABS` directory, select `plabs-frontend`. Use framework preset **Vite**, build command `npm run build`, and output directory `dist`.

Vercel uses `vercel.json`; `.htaccess` is for Apache hosting.

### Apache / cPanel

`public/.htaccess` is automatically copied to `dist/.htaccess` by `npm run build`. Upload the **contents** of `dist/`, including the hidden `.htaccess` file, to the site's document root. Apache must have `mod_rewrite` enabled and permit at least `AllowOverride FileInfo` for that directory. The rules preserve real files, directories and query strings while serving the app for React routes. See [Apache's application routing documentation](https://httpd.apache.org/docs/2.4/rewrite/remapping.html#fallback).

This project is configured for hosting at the domain root. Hosting it under a URL subdirectory also requires matching Vite `base` and React Router `basename` settings.

After deployment, open `/login` directly, sign in, and refresh `/admin/patients` and `/super-admin/dashboard` with their respective demo accounts. These URLs should load the app, and JavaScript/CSS assets should retain their normal content types. The app's existing role guards still apply after a refresh.

## Demo accounts

| Account     | Email                    | Password    | Workspace                |
| ----------- | ------------------------ | ----------- | ------------------------ |
| Lab Admin   | `admin@citylab.com`      | `Admin@123` | `/admin/dashboard`       |
| Super Admin | `superadmin@labdemo.com` | `Admin@123` | `/super-admin/dashboard` |

Click either demo account on the login screen to fill its credentials, then sign in. Remember me stores the simulated session in localStorage; otherwise it uses sessionStorage. Signed-in users are redirected away from the other workspace’s URLs. Sign out using the profile menu.

The Lab Admin profile menu also lets you simulate Receptionist, Technician, Pathologist, Accountant and Collection Staff permissions. The simulated staff role lasts for the browser session and survives page reloads. These demo roles filter navigation and guard direct routes. They do not represent real authentication or authorization security.

## Completed modules

**Super Admin:** overview; laboratory management with activation/deactivation, details and linked branches/subscriptions; branch management; subscriptions and renewal; editable plans, pricing, limits, features and duration; platform payments and invoice PDF downloads; revenue analytics; user management; demo requests; support tickets; notifications; activity logs; settings.

**Lab Admin:** overview; patient registration and profiles with test, booking, payment, report and visit histories; test catalogue with editable numeric/text parameters and illustrative ranges; test bookings; sample tracking with CODE128 barcodes, QR codes and a status timeline; report entry, drafts, verification, explicit approval, history, preview, print and PDF; billing with discounts, illustrative GST, partial payments, balances and invoice PDF/print; doctors; referrals; staff; inventory with calculated reorder statuses; collection centres; notifications; analytics; settings.

**Detailed analytics:** daily patient report, monthly patient report, test-wise collections, daily collections, monthly revenue, pending reports, completed reports, sample status and doctor referrals. Tables include search, sorting, filters, pagination, selected-row CSV export and empty states. Forms, confirmation dialogs, toasts, responsive navigation and global search are shared components.

## Explore a connected workflow

1. Sign in as Lab Admin and register a fictional patient.
2. Create a booking, select tests and optionally a doctor, set a discount and collection time, and generate a linked invoice.
3. Open the sample created for that booking. Move it through **Pending Collection → Collected → Received → Processing → Completed**. Rejection requires a reason. Sample progress updates the linked booking.
4. Create a report for the same patient and booking. Parameters load from the booked tests. Enter illustrative results, save a draft or submit for verification. A sample must be received before submitting.
5. Switch the profile menu’s demo staff role to **Pathologist**. Preview the pending report and explicitly approve it in the confirmation dialog. Reports are never approved automatically.
6. Download or print the PDF, review its history and explicitly mark it delivered. No message is sent.
7. Return to Lab Admin or Accountant to record a partial or full invoice payment. The balance and booking’s payment state update together.

All reports and generated PDF pages are labelled **DEMO DATA — not valid for medical diagnosis**. Reference ranges, critical ranges and flags are illustrative only. QR verification is a clearly identified local placeholder, without a verification service or real signature.

## Mock data and persistence

The initial dataset contains exactly 5 laboratories, 8 branches, 100 patients, 20 test types, 50 bookings, 50 samples, 40 reports, 30 invoices, 15 doctors and 10 staff members, plus fictional plans, payments, referrals, supplies, centres and notifications.

IDs and related records are consistent. Deletion is blocked when it would orphan dependent records. Existing reports preserve their result parameter snapshots, and invoices preserve their line-item prices. Bookings with reports/invoices lock their patient, tests and pricing to preserve their linked records. Use Billing to update invoiced amounts and payments.

Application data is stored under `plabs.demo.v1`. Main sessions use `plabs.session.v1`; staff role simulation uses `plabs.staff-role.v1`. Settings → Demo data provides JSON backup export, validated import and restoration of the original dataset. Optional patient photos are restricted to JPEG/PNG/WebP files under 500 KB to limit browser storage usage.

## Source layout

```text
src/
  components/
    charts/       Recharts visualizations
    common/       Tables, pagination, badges, modal, fields, stat cards
    forms/        Schema-based CRUD form
  context/        Browser persistence, demo sessions, permissions, mutations
  data/           Seed records, catalogue, navigation, module schemas
  layouts/        Responsive workspace shell, sidebar, search, profile
  pages/
    auth/         Demo sign-in and account recovery UI
    admin/        Dashboard, analytics, notifications
    super-admin/  Platform management and activity
    patients/     Registration, directory and patient histories
    tests/        Catalogue and parameter editor
    bookings/     Booking and linked sample/invoice creation
    samples/      Sample tracking, barcodes and QR codes
    reports/      Results, verification, approval and document preview
    billing/      Invoice creation and payment recording
    settings/     Workspace preferences and demo backups
  routes/         Workspace and simulated staff route guards
  services/       Data integrity, state transitions and PDF generation
  utils/          Date, currency, total calculations and CSV downloads
tests/
  data.test.js    Seed, integrity, sample workflow, totals, dates and PDF checks
  e2e/            Browser workflows, both roles and mobile layouts
```

React Router uses explicit routes for both workspaces. Page modules and PDF generation are loaded on demand. The design system uses Tailwind CSS 4 with custom CSS, Lucide icons, Recharts, React Hook Form, React Hot Toast, date-fns, jsPDF, jsPDF AutoTable, JsBarcode and qrcode.react. No TypeScript, Next.js or backend is used.

## Verification commands

```powershell
npm.cmd test
npm.cmd run test:e2e
npm.cmd run build
npm.cmd run format
```

On Windows, browser checks use the installed Chrome at its standard path when available. Otherwise install Playwright Chromium first:

```powershell
npx.cmd playwright install chromium
```

The browser suite starts or reuses Vite on port 5173. It checks both account roles and all 28 workspace pages, patient creation/editing/deletion/persistence/CSV, booking and sample transitions, report drafts/verification/approval/PDF/delivery, invoices and partial payments, plan edits, laboratory activation, notifications, custom dates, global search, staff permissions and mobile overflow.

## Frontend-only limitations

- All authentication, permissions and activity are simulations. Browser storage is user-editable and provides no security boundary.
- Records stay in this browser and origin. There is no server, database, cross-device synchronization or production audit log. Browser storage limits apply; backups can be downloaded manually.
- Platform patient/test totals summarize the one seeded lab workspace. The other platform laboratories do not have independent operational datasets or tenant accounts.
- No payment, WhatsApp, SMS, email, machine, clinical interpretation or third-party integration is connected. Subscription renewals and delivery states are local demo actions.
- Reports, signatures, QR verification, invoices, financial values and tax calculations are fictional. They are not valid clinical, tax, accounting or payment documents. Printing uses the browser/PDF viewer’s print support.
- Demo support tickets and user/staff records are editable local records. They do not create real accounts, send requests or contact other people.
