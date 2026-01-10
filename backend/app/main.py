from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from .core.database import connect_to_mongo, close_mongo_connection
from .api.endpoints import admin, interview, code_generator

app = FastAPI(title="AI Interview Backend")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify actual origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_db_client():
    await connect_to_mongo()

@app.on_event("shutdown")
async def shutdown_db_client():
    await close_mongo_connection()

# Include routers
app.include_router(admin.router, prefix="/api/admin", tags=["admin"])
app.include_router(code_generator.router, prefix="/api/code", tags=["code-generator"])
app.include_router(interview.router, prefix="/api", tags=["interview"])

# Serve static files from the root directory
app.mount("/", StaticFiles(directory="../", html=True), name="static")

@app.get("/")
async def root():
    return {"message": "AI Interview Backend is running"}


