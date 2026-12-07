# DISABLED: legacy FastAPI + Supabase backend, replaced by Firebase (Auth + Firestore).
# Kept for reference only; uncomment to restore.
# from datetime import datetime, timedelta, timezone
#
# import bcrypt
# from jose import JWTError, jwt
#
# from core.config import settings
#
#
# def hash_password(password: str) -> str:
#     return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
#
#
# def verify_password(password: str, password_hash: str) -> bool:
#     return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
#
#
# def create_access_token(subject: str) -> str:
#     expire = datetime.now(timezone.utc) + timedelta(minutes=settings.access_token_expire_minutes)
#     payload = {"sub": subject, "exp": expire}
#     return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)
#
#
# def decode_access_token(token: str) -> str | None:
#     try:
#         payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
#         return payload.get("sub")
#     except JWTError:
#         return None
