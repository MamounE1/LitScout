# Backend (disabled)

This FastAPI + SQLAlchemy backend (Supabase Postgres, deployed on Railway) is no longer in use.
Auth and favorites now run on Firebase (Firebase Auth + Firestore) directly from the frontend;
see `frontend/src/lib/firebase.ts` and `firestore.rules` at the repo root.

Every file here is commented out and kept for reference. To restore it, uncomment the files
and point `frontend/src/context/*` back at the API.
