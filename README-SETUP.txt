ORDER RETURN - India RMA & Refund Management Portal
===================================================

How to run locally:
1. Extract this ZIP archive.
2. Run: npm install
3. Copy .env.example to .env and optionally set:
     OWNER_EMAIL=your-owner@email.com
     OWNER_PASSCODE=your-strong-password
   (If left blank, the app shows a first-run Owner setup form.)
4. Start the server: npm run dev
5. Open: http://localhost:3000

Security note: .env and data/auth-store.json (password hashes) are excluded.
