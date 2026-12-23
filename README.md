# HostelOS Mobile (Android + iOS) + mobile-ready backend

This zip contains **only**:

```
HostelOS-Mobile/
├── mobile/    React Native (Expo) app: every feature of the website, same backend, same roles
├── backend/   Your existing HostelOS backend + a small mobile-token patch (works for website AND app)
└── README.md  (this file)
```

There is no website folder. Keep using your own `frontend/` separately.

---

## 1. What changed in the backend (and why)

A website keeps its refresh token in an HttpOnly cookie. A native app has no browser cookie jar, so the app sends the header
`X-Client: mobile` and then:

* login / refresh responses also return `refreshToken` in the JSON body (the app stores it in the iOS Keychain / Android Keystore),
* `/auth/refresh` and `/auth/logout` read the token from the JSON body, the CSRF-cookie check is skipped **only** for these requests,
* in this mode the cookie is never read, so a browser-based CSRF attack cannot use it.

Everything else (JWT access tokens, tenant isolation, RBAC, rate limits, Razorpay verification, audit log) is untouched.
Requests **without** `X-Client: mobile` behave exactly as before, so the website keeps working against this same backend.

Files changed vs. your original backend (diff them if you like):

| File | Change |
|---|---|
| `middlewares/mobileClient.js` | **new** helper (`isMobile`, `csrfOrMobile`) |
| `routes/auth.js` | mobile-aware login / refresh / logout / sessions / billing-recovery |
| `routes/platform.js` | same for the Super Admin login / refresh / logout |
| `routes/org.js` | staff-invite email also contains the invite code + `hostelos://` link for the app |
| `server.js` | listens on `0.0.0.0` (reachable from a phone), CORS allows `PUT` and `x-client` |
| `.env.example` | `MOBILE_APP_SCHEME=hostelos` |

You can **replace your current backend with this one** and run a single server for both web and mobile.
Copy your existing `backend/.env` into `backend/.env` here (it is not included on purpose, to avoid copying secrets around).
Then add `MOBILE_APP_SCHEME=hostelos` to it.

```bash
cd backend
npm install
npm run dev        # or: npm start      -> http://localhost:5000
```

---

## 2. What you must install (one time)

### On your computer (Windows / macOS / Linux)

| Tool | Why | Check |
|---|---|---|
| **Node.js 20 LTS or newer** | runs Metro, Expo and the backend | `node -v` |
| **Git** (optional) | convenience | `git --version` |
| **JDK 17** (Temurin / OpenJDK) | Android builds need it | `java -version` |
| **Android Studio** (includes the Android SDK, platform-tools and `adb`) | build + install the app over USB | open it once, let it install the SDK |
| **Xcode** (macOS only) + CocoaPods | iOS builds. iOS needs a Mac; there is no way around that | `xcodebuild -version` |
| **MongoDB** (Atlas or local) | already used by your backend | |

Android Studio → *More Actions → SDK Manager* → install **Android SDK Platform (latest)** and **SDK Tools → Android SDK Platform-Tools, Build-Tools, Command-line Tools**.

Set environment variables (so `adb` and Gradle are found):

**Windows (PowerShell, then reopen the terminal):**
```powershell
setx ANDROID_HOME "$env:LOCALAPPDATA\Android\Sdk"
setx PATH "$env:PATH;$env:LOCALAPPDATA\Android\Sdk\platform-tools"
```
**macOS / Linux (`~/.zshrc` or `~/.bashrc`):**
```bash
export ANDROID_HOME=$HOME/Library/Android/sdk     # Linux: $HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/platform-tools
```
Verify: `adb version` prints a version.

### On the phone
**Android:** Settings → About phone → tap **Build number** 7 times → back → *Developer options* → turn on **USB debugging**. (Some brands also need "Install via USB".)
**iPhone:** Settings → Privacy & Security → **Developer Mode** → on (phone restarts). Needs a free Apple ID in Xcode for a dev signing certificate.

---

## 3. Run the app over USB (Android) step by step

1. **Start the backend** on your PC: `cd backend && npm install && npm run dev` (leave it running). Check http://localhost:5000/health shows `{"ok":true}`.
2. **Plug the phone in with a good data cable.** Unlock it. When the phone asks "Allow USB debugging?" tap **Allow** (tick "Always allow").
3. In a terminal run `adb devices`. You should see your device with status `device`.
   * `unauthorized` → unlock the phone and accept the prompt; `adb kill-server && adb devices`.
   * empty list → try another cable/port, install your phone maker's USB driver (Windows), set USB mode to *File transfer*.
4. **Let the phone reach your PC's backend through the cable** (no Wi-Fi needed):
   ```bash
   adb reverse tcp:5000 tcp:5000     # backend
   adb reverse tcp:8081 tcp:8081     # Metro (JS bundler)
   ```
   Re-run these if you unplug/replug the phone.
5. **Install the app dependencies** (first time only):
   ```bash
   cd mobile
   cp .env.example .env            # Windows: copy .env.example .env  (default http://localhost:5000 is right for USB)
   npm run setup                   # installs Expo SDK 58 and the correct versions of every library
   ```
6. **Build and run on the phone** (first build takes several minutes; later runs are fast):
   ```bash
   npx expo run:android
   ```
   Expo compiles the native app with Gradle, installs it over USB, and starts Metro. The HostelOS login screen appears on the phone.
7. Edit any file in `mobile/src` and save: the app reloads instantly (Fast Refresh). Shake the phone (or `adb shell input keyevent 82`) for the dev menu.

Next time you only need: backend running → `adb reverse …` (two commands) → `npx expo start --dev-client` (or `npx expo run:android` again).

### iPhone / iOS (Mac required)
```bash
cd mobile && npm run setup
npx expo run:ios --device          # pick your plugged-in iPhone; sign in with your Apple ID in Xcode if asked
```
iPhones can't use `adb reverse`. Put your Mac's Wi-Fi IP in `mobile/.env` (`EXPO_PUBLIC_API_URL=http://192.168.1.25:5000`), keep phone and Mac on the same Wi-Fi, or change it later in the app: **Sign-in screen → gear icon (Server settings)**.

### Other ways to point the app at the backend
| Situation | Server address |
|---|---|
| Android phone via USB + `adb reverse` | `http://localhost:5000` |
| Android emulator | `http://10.0.2.2:5000` |
| iOS simulator | `http://localhost:5000` |
| Phone on same Wi-Fi as PC | `http://<PC-IP>:5000` (find it with `ipconfig` / `ifconfig`; allow port 5000 in the firewall) |
| Production | `https://api.yourdomain.com` |

You can change it any time inside the app (Server settings → Test connection → Save), no rebuild needed.

### Troubleshooting
| Symptom | Fix |
|---|---|
| "Cannot reach the server" in the app | backend not running, wrong address, or `adb reverse` not re-run after replugging. Use *Server settings → Test connection* |
| `adb devices` shows nothing | cable is charge-only, USB debugging off, or missing driver |
| Build fails: `SDK location not found` | set `ANDROID_HOME` (section 2) or create `mobile/android/local.properties` with `sdk.dir=...` |
| Build fails: Java version | use JDK 17, `JAVA_HOME` pointing to it |
| White screen / "Unable to load script" | Metro not reachable: `adb reverse tcp:8081 tcp:8081`, then reload |
| Email OTP never arrives | same as the website: configure SMTP/Gmail in `backend/.env` |
| Camera black in scanner | allow the camera permission in phone settings |
| `npm run setup` peer-dependency warnings | harmless; the script uses `--legacy-peer-deps` and `expo install` picks compatible versions. Run `npx expo-doctor` to double check |

---

## 4. Feature map (website → app)

Everything on the website exists in the app, driven by the same API and the same role rules.

| Role | Screens |
|---|---|
| **Everyone** | Sign in, verify email (OTP), forgot/reset password, accept staff invite (deep link `hostelos://accept-invite?token=…` or paste code), request organization onboarding + Razorpay, billing-recovery payment for suspended organizations, notifications bell, account + signed-in devices, server settings |
| **Resident** | Home (dues, bed, agreement, invoices, **Pay with Razorpay**), QR gate pass (auto-refresh), requests (complaint / leave / visitor + visitor QR pass) |
| **Owner / Manager / Accountant / Warden / Receptionist / Maintenance** | Dashboard, bed matrix (add room/bed, edit, rename/remove floor, occupant details), enquiries & 24h holds, admissions (+ agreement, check-in), billing (generate month, record payment), checkout (financial + room sign-off), leaves & visitors approval, **gate scanner using the phone camera**, complaints, AI assistant (with confirm-before-action), audit log. Menu items follow the same permission matrix as the website. |
| **Owner only** | Properties (switch + request new + pay), platform invoices (pay), agreement template editor, team & roles (invite, suspend, restore, remove) |
| **Super Admin** | Separate sign-in (link at the bottom of the sign-in screen): summary, pricing, onboarding & property requests, organizations & properties (archive/restore), invoices (record / mark paid / reverse), payment ledger, notifications |

Mobile-specific behaviour: pull-to-refresh, automatic refresh on screen focus, 30-second live refresh of billing and notifications while the app is open,
session survives app restarts (refresh token in Keychain/Keystore), the saved login is kept if the server is temporarily unreachable,
the active property is remembered, haptic feedback on gate scans, "Share" instead of "Print" for agreements.

### Payments (Razorpay)
Checkout opens in a secure in-app WebView (`mobile/src/payments/razorpay.tsx`). The amount is still computed by your server and the payment signature is still verified by your server. This works in debug and release builds without extra native setup. For the best UPI-app-intent experience in production you can later swap that single file for the official `react-native-razorpay` SDK; no screen code changes.

---

## 5. Building a release (APK / AAB / IPA)

1. In `mobile/.env` set `EXPO_PUBLIC_API_URL=https://api.yourdomain.com` and `APP_ENV=production` (this switches off http:// access).
2. Android: `npx expo run:android --variant release` for a local release APK, or use EAS Build (`npm i -g eas-cli && eas build -p android`) for a Play-Store `.aab`.
3. iOS: `eas build -p ios` (needs an Apple Developer account) or archive from Xcode after `npx expo prebuild -p ios`.
4. Change `com.genignite.hostelos` in `mobile/app.config.js` if you want another bundle/package id.
5. Backend in production must be behind HTTPS.

## 6. Project layout (mobile)

```
mobile/
├── App.tsx, index.js, app.config.js, package.json, .env.example
├── assets/                 icon, adaptive icon, splash
└── src/
    ├── api/                axios clients (+ silent token refresh), secure token storage
    ├── store/              zustand: auth, platform admin, notifications, toasts
    ├── hooks/              useFetch (pull-to-refresh, focus refresh), polling, permissions
    ├── components/         UI kit (Button, Card, Sheet, Select, DateField, BedMatrixGrid, QR scanner…)
    ├── payments/           Razorpay checkout host + resident pay hook
    ├── navigation/         role-aware navigation + deep links
    └── screens/            auth, resident, staff, owner, shared, platform
```
