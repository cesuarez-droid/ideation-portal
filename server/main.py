from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os
from database import engine
import models
from routes import auth, ideas, scores, dashboard, recognition

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Ideation Portal")

app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])

app.include_router(auth.router)
app.include_router(ideas.router)
app.include_router(scores.router)
app.include_router(dashboard.router)
app.include_router(recognition.router)

# Serve frontend
static_dir = os.path.join(os.path.dirname(__file__), "../client")
if os.path.exists(static_dir):
    app.mount("/static", StaticFiles(directory=static_dir), name="static")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_frontend(full_path: str):
        return FileResponse(os.path.join(static_dir, "index.html"))
