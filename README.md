# CyberShield

Integrated cyber-fraud reporting and investigation demo:
- React web dashboard for administrators and investigators
- Flutter mobile app for citizens
- Node.js + Express REST API
- MongoDB persistence
- URL reputation checks (URLhaus; optional Google Safe Browsing)
- Public blockchain transaction lookup (Blockchair endpoint; optional API key)
- Report correlation, case management, analytics and evidence uploads

## Important
This is a hackathon prototype, not a certified cybercrime reporting service.
A URL risk result is an indicator, not proof. Blockchain data is public transaction
data; it does not establish wallet ownership or prove criminal activity. Do not
upload sensitive identity documents or real victims' private data to a demo system.

## Requirements
- Node.js 18+
- MongoDB Community or MongoDB Atlas
- Flutter stable + Android SDK (for mobile app)
- Git optional

## 1. Start the backend
```bash
cd server
copy .env.example .env
npm install
npm run dev
```
Edit `server/.env` and set `MONGO_URI`, `JWT_SECRET`, and optional API keys.
Default API URL: `http://localhost:5001/api`

If MongoDB is not running, the server will explain the connection error.
The API includes a demo mode for URL and wallet checks; authentication and reports
still require MongoDB.

## 2. Start the web app
Open another terminal:
```bash
cd web
copy .env.example .env
npm install
npm run dev
```
Open http://localhost:5173

The web app proxies `/api` to `http://localhost:5001`.

## 3. Run the Flutter app
Open another terminal:
```bash
cd mobile
flutter create --platforms=android .
flutter pub get
```
For Android emulator, the app defaults to `http://10.0.2.2:5001/api`.
For a physical phone, change `apiBaseUrl` in `lib/config.dart` to your computer's
LAN IP, for example `http://192.168.1.5:5001/api`. Both devices must share Wi-Fi.
Then:
```bash
flutter run
```

## 4. Create accounts and roles
Register from the mobile app or web login page. Public registration always creates
a `citizen` account. Never expose admin registration publicly.

To create the first administrator, use the backend seed command:
```bash
cd server
npm run seed:admin
```
Default seed credentials:
- Email: admin@cybershield.local
- Password: ChangeMe123!

Change these immediately after first login. The seed command can be run again to
reset/update that account.

Investigators must be created by an administrator from the web dashboard.

## Main features
### Citizen mobile app
- Register/login
- URL safety check
- Submit cyber-fraud report with category, description, optional URL/wallet/location
- View own reports and status
- Wallet lookup
- Notifications/report updates

### Web app
- Role-based login
- Dashboard metrics
- Report queue, filtering and case status updates
- Assign reports to investigators (admin)
- URL analysis and history
- Wallet transaction lookup and graph-like transaction list
- Cybercrime analytics and map
- Investigator creation (admin)
- CSV export

## API integrations
- URLhaus: checks URL submissions against its public URL database.
- Google Safe Browsing: optional; configure `GOOGLE_SAFE_BROWSING_API_KEY`.
- Blockchair: optional API key; configure `BLOCKCHAIR_API_KEY`. Public endpoints/rate limits
  may change. The app reports unavailable data rather than inventing transactions.
- Demo mode: set `DEMO_MODE=true` to enable clearly labelled sample results when providers
  are unavailable. Demo data is not live intelligence.

## Security notes
- JWT authentication, bcrypt password hashing, role checks, input validation,
  upload size/type limits, Helmet, CORS and rate limiting are included.
- Set a long random JWT_SECRET.
- Restrict CORS in production.
- Use HTTPS, private object storage, audit logging, backups and a security review
  before any real deployment.
- Uploaded evidence is stored locally in `server/uploads` for this prototype.
