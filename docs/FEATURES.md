# Feature checklist

## Mobile citizen app
- [x] Register/login
- [x] URL check
- [x] Wallet lookup
- [x] Submit fraud report
- [ ] Attach evidence files in mobile UI (backend upload endpoint is ready)
- [x] View own report history/status
- [ ] Push notifications (requires Firebase project configuration)

## Web investigator/admin app
- [x] Role-aware login
- [x] Dashboard metrics
- [x] Report list and status updates
- [x] Investigation notes
- [x] URL check
- [x] Wallet lookup
- [x] Category/status analytics
- [x] Investigator creation
- [ ] Map heatmap (requires geocoded consented locations; planned extension)
- [ ] CSV/PDF export (planned extension)
- [ ] Investigator assignment UI (admin API ready; UI extension)

## Backend
- [x] JWT authentication
- [x] Password hashing
- [x] Role authorization
- [x] MongoDB models
- [x] Evidence upload endpoint (images/PDF/text, max 3 files x 5MB)
- [x] URLhaus lookup
- [x] Optional Google Safe Browsing lookup
- [x] Optional Blockchair wallet lookup
- [x] Demo fallback clearly labelled
- [x] Analytics API
