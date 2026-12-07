# DISABLED: legacy FastAPI + Supabase backend, replaced by Firebase (Auth + Firestore).
# Kept for reference only; uncomment to restore.
# from collections.abc import Generator
#
# from sqlalchemy import create_engine
# from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
#
# from core.config import settings
#
# # Supabase's transaction pooler (pgbouncer, port 6543) does not support
# # server-side prepared statements, so disable them in psycopg.
# engine = create_engine(
#     settings.database_url,
#     pool_pre_ping=True,
#     connect_args={"prepare_threshold": None},
# )
# SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)
#
#
# class Base(DeclarativeBase):
#     pass
#
#
# def get_db() -> Generator[Session, None, None]:
#     db = SessionLocal()
#     try:
#         yield db
#     finally:
#         db.close()
