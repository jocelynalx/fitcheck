import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import body_model
import outfits
from auth_router import (
    NotAuthenticated,
    not_authenticated_handler,
    router as auth_router,
)
from body_model_router import router as body_model_router
from config import settings
from feed_router import router as feed_router
from outfits_router import router as outfits_router
from preferences_router import router as preferences_router
from travel_router import router as travel_router
from tryon_router import router as tryon_router
from wardrobe_router import router as wardrobe_router

log = logging.getLogger("fitcheck.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Any row still 'processing' from before this boot belongs to a background
    # task that died with the previous process — it can never resolve on its
    # own, so sweep it into 'failed' rather than leaving the UI spinning forever.
    failed_models = await body_model.sweep_stale()
    failed_outfits = await outfits.sweep_stale()
    if failed_models or failed_outfits:
        log.info(
            "Startup sweep: failed %s stale body model(s), %s stale outfit(s)",
            failed_models,
            failed_outfits,
        )
    yield


app = FastAPI(title="FitCheck API", lifespan=lifespan)

# Allow the frontend origin to call the API with credentials (cookies).
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_exception_handler(NotAuthenticated, not_authenticated_handler)

app.include_router(auth_router)
app.include_router(tryon_router)
app.include_router(preferences_router)
app.include_router(wardrobe_router)
app.include_router(body_model_router)
app.include_router(outfits_router)
app.include_router(feed_router)
app.include_router(travel_router)


@app.get("/")
def health():
    return {"status": "ok", "service": "fitcheck-api"}
