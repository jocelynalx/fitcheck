from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from auth_router import (
    NotAuthenticated,
    not_authenticated_handler,
    router as auth_router,
)
from body_model_router import router as body_model_router
from config import settings
<<<<<<< Updated upstream
from feed_router import router as feed_router
=======
>>>>>>> Stashed changes
from outfits_router import router as outfits_router
from preferences_router import router as preferences_router
from tryon_router import router as tryon_router
from wardrobe_router import router as wardrobe_router

app = FastAPI(title="FitCheck API")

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
<<<<<<< Updated upstream
app.include_router(feed_router)
=======
>>>>>>> Stashed changes


@app.get("/")
def health():
    return {"status": "ok", "service": "fitcheck-api"}
