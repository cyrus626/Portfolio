from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from . import models  # noqa: F401  (registers tables on Base)
from .config import get_settings
from .database import Base, engine
from .ratelimit import limiter
from .routers import auth, contact, images, profile, projects, site, skills, timeline

settings = get_settings()


def add_missing_columns():
    """create_all never alters existing tables, so add columns introduced after first deploy."""
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE profile ADD COLUMN IF NOT EXISTS cv_key VARCHAR(255)"))
        conn.execute(
            text("ALTER TABLE profile ADD COLUMN IF NOT EXISTS cv_filename VARCHAR(255) NOT NULL DEFAULT ''")
        )


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)
    add_missing_columns()
    yield


app = FastAPI(title="Portfolio API", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

for r in (auth, projects, skills, profile, images, contact, site):
    app.include_router(r.router)
app.include_router(timeline.experience_router)
app.include_router(timeline.education_router)


@app.get("/health")
def health():
    return {"status": "ok"}
