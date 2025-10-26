from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorGridFSBucket
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
import os
import logging
import uuid
import jwt
import bcrypt
import base64
import io
from pathlib import Path
from PIL import Image
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]
fs = AsyncIOMotorGridFSBucket(db)

# JWT Settings
JWT_SECRET = os.environ.get('JWT_SECRET', 'smm-preview-creator-secret-key-2025')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION = timedelta(days=7)

# LLM API Key
EMERGENT_LLM_KEY = os.environ['EMERGENT_LLM_KEY']

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

# ============== MODELS ==============

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    role: str = "user"
    subscription_plan: str = "free"
    created_at: datetime

class SessionData(BaseModel):
    id: str
    email: str
    name: str
    picture: Optional[str] = None
    session_token: str

class OAuthSessionData(BaseModel):
    session_id: str

class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    title: str
    description: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class ProjectCreate(BaseModel):
    title: str
    description: Optional[str] = None

class Template(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    project_id: Optional[str] = None
    name: str
    canvas_data: Dict[Any, Any]
    thumbnail_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class TemplateCreate(BaseModel):
    name: str
    project_id: Optional[str] = None
    canvas_data: Dict[Any, Any]

class TemplateUpdate(BaseModel):
    name: Optional[str] = None
    canvas_data: Optional[Dict[Any, Any]] = None

class MediaFile(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    filename: str
    content_type: str
    size: int
    gridfs_id: str
    created_at: datetime

class ExportRequest(BaseModel):
    template_id: str
    format: str = "png"
    width: int = 1080
    height: int = 1080

class Export(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    template_id: str
    format: str
    width: int
    height: int
    status: str
    result_url: Optional[str] = None
    result_file_id: Optional[str] = None
    created_at: datetime

class AITextRequest(BaseModel):
    prompt: str
    tone: Optional[str] = "professional"
    length: Optional[str] = "medium"

class AIImageRequest(BaseModel):
    prompt: str
    width: int = 1080
    height: int = 1080

class AITextResponse(BaseModel):
    variants: List[str]

class AIImageResponse(BaseModel):
    status: str
    image_id: Optional[str] = None
    image_url: Optional[str] = None

# ============== AUTH HELPERS ==============

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    token = credentials.credentials
    
    # Check if it's a session_token from OAuth
    session = await db.sessions.find_one({"session_token": token})
    if session:
        if session['expires_at'] < datetime.now(timezone.utc):
            raise HTTPException(status_code=401, detail="Session expired")
        user = await db.users.find_one({"id": session['user_id']})
        if user:
            return user
    
    # Check if it's a JWT token
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get('user_id')
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def create_jwt_token(user_id: str) -> str:
    payload = {
        'user_id': user_id,
        'exp': datetime.now(timezone.utc) + JWT_EXPIRATION,
        'iat': datetime.now(timezone.utc)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

# ============== AUTH ROUTES ==============

@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Hash password
    hashed_password = bcrypt.hashpw(user_data.password.encode('utf-8'), bcrypt.gensalt())
    
    # Create user
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password_hash": hashed_password.decode('utf-8'),
        "name": user_data.name,
        "role": "user",
        "subscription_plan": "free",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    # Create JWT token
    token = create_jwt_token(user_id)
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "email": user_data.email,
            "name": user_data.name,
            "subscription_plan": "free"
        }
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Verify password
    if not bcrypt.checkpw(credentials.password.encode('utf-8'), user['password_hash'].encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Create JWT token
    token = create_jwt_token(user['id'])
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user['id'],
            "email": user['email'],
            "name": user['name'],
            "subscription_plan": user.get('subscription_plan', 'free')
        }
    }

@api_router.post("/auth/session")
async def create_session_from_oauth(data: OAuthSessionData):
    import aiohttp
    
    # Call Emergent OAuth service to get user data
    async with aiohttp.ClientSession() as session:
        headers = {"X-Session-ID": data.session_id}
        async with session.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers=headers
        ) as response:
            if response.status != 200:
                raise HTTPException(status_code=401, detail="Invalid session")
            
            oauth_data = await response.json()
    
    # Check if user exists
    user = await db.users.find_one({"email": oauth_data['email']})
    
    if not user:
        # Create new user
        user_id = str(uuid.uuid4())
        user_doc = {
            "id": user_id,
            "email": oauth_data['email'],
            "password_hash": "",
            "name": oauth_data['name'],
            "role": "user",
            "subscription_plan": "free",
            "oauth_id": oauth_data['id'],
            "picture": oauth_data.get('picture'),
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(user_doc)
        user = user_doc
    
    # Create session
    session_token = oauth_data['session_token']
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    
    session_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user['id'],
        "session_token": session_token,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.sessions.insert_one(session_doc)
    
    return {
        "access_token": session_token,
        "token_type": "bearer",
        "user": {
            "id": user['id'],
            "email": user['email'],
            "name": user['name'],
            "picture": user.get('picture'),
            "subscription_plan": user.get('subscription_plan', 'free')
        }
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user['id'],
        "email": current_user['email'],
        "name": current_user['name'],
        "picture": current_user.get('picture'),
        "subscription_plan": current_user.get('subscription_plan', 'free')
    }

@api_router.post("/auth/logout")
async def logout(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if credentials:
        token = credentials.credentials
        await db.sessions.delete_many({"session_token": token})
    return {"message": "Logged out successfully"}

# ============== PROJECTS ROUTES ==============

@api_router.get("/projects")
async def get_projects(current_user: dict = Depends(get_current_user)):
    projects = await db.projects.find({"user_id": current_user['id']}, {"_id": 0}).to_list(1000)
    return projects

@api_router.post("/projects")
async def create_project(project_data: ProjectCreate, current_user: dict = Depends(get_current_user)):
    project_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    project_doc = {
        "id": project_id,
        "user_id": current_user['id'],
        "title": project_data.title,
        "description": project_data.description,
        "created_at": now,
        "updated_at": now
    }
    
    await db.projects.insert_one(project_doc)
    return project_doc

@api_router.get("/projects/{project_id}")
async def get_project(project_id: str, current_user: dict = Depends(get_current_user)):
    project = await db.projects.find_one({"id": project_id, "user_id": current_user['id']}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.projects.delete_one({"id": project_id, "user_id": current_user['id']})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Delete associated templates
    await db.templates.delete_many({"project_id": project_id})
    
    return {"message": "Project deleted successfully"}

# ============== TEMPLATES ROUTES ==============

@api_router.get("/templates")
async def get_templates(project_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {"user_id": current_user['id']}
    if project_id:
        query["project_id"] = project_id
    
    templates = await db.templates.find(query, {"_id": 0}).to_list(1000)
    return templates

@api_router.post("/templates")
async def create_template(template_data: TemplateCreate, current_user: dict = Depends(get_current_user)):
    template_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    template_doc = {
        "id": template_id,
        "user_id": current_user['id'],
        "project_id": template_data.project_id,
        "name": template_data.name,
        "canvas_data": template_data.canvas_data,
        "thumbnail_url": None,
        "created_at": now,
        "updated_at": now
    }
    
    await db.templates.insert_one(template_doc)
    return template_doc

@api_router.get("/templates/{template_id}")
async def get_template(template_id: str, current_user: dict = Depends(get_current_user)):
    template = await db.templates.find_one({"id": template_id, "user_id": current_user['id']}, {"_id": 0})
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template

@api_router.patch("/templates/{template_id}")
async def update_template(template_id: str, update_data: TemplateUpdate, current_user: dict = Depends(get_current_user)):
    template = await db.templates.find_one({"id": template_id, "user_id": current_user['id']})
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    update_fields = {"updated_at": datetime.now(timezone.utc).isoformat()}
    if update_data.name is not None:
        update_fields["name"] = update_data.name
    if update_data.canvas_data is not None:
        update_fields["canvas_data"] = update_data.canvas_data
    
    await db.templates.update_one(
        {"id": template_id},
        {"$set": update_fields}
    )
    
    updated_template = await db.templates.find_one({"id": template_id}, {"_id": 0})
    return updated_template

@api_router.delete("/templates/{template_id}")
async def delete_template(template_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.templates.delete_one({"id": template_id, "user_id": current_user['id']})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Template not found")
    return {"message": "Template deleted successfully"}

# ============== MEDIA ROUTES ==============

@api_router.post("/media/upload")
async def upload_media(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    # Read file content
    content = await file.read()
    
    # Upload to GridFS
    gridfs_id = await fs.upload_from_stream(
        file.filename,
        content,
        metadata={"user_id": current_user['id'], "content_type": file.content_type}
    )
    
    # Save media metadata
    media_id = str(uuid.uuid4())
    media_doc = {
        "id": media_id,
        "user_id": current_user['id'],
        "filename": file.filename,
        "content_type": file.content_type,
        "size": len(content),
        "gridfs_id": str(gridfs_id),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.media.insert_one(media_doc)
    
    return {
        "id": media_id,
        "filename": file.filename,
        "url": f"/api/media/{media_id}"
    }

@api_router.get("/media/{media_id}")
async def get_media(media_id: str, current_user: dict = Depends(get_current_user)):
    from fastapi.responses import StreamingResponse
    from bson import ObjectId
    
    media = await db.media.find_one({"id": media_id})
    if not media:
        raise HTTPException(status_code=404, detail="Media not found")
    
    # Download from GridFS
    try:
        grid_out = await fs.open_download_stream(ObjectId(media['gridfs_id']))
        content = await grid_out.read()
        
        return StreamingResponse(
            io.BytesIO(content),
            media_type=media['content_type'],
            headers={"Content-Disposition": f"inline; filename={media['filename']}"}
        )
    except Exception as e:
        raise HTTPException(status_code=404, detail="File not found in storage")

@api_router.get("/media")
async def list_media(current_user: dict = Depends(get_current_user)):
    media_files = await db.media.find({"user_id": current_user['id']}, {"_id": 0, "gridfs_id": 0}).to_list(1000)
    for media in media_files:
        media['url'] = f"/api/media/{media['id']}"
    return media_files

# ============== AI ROUTES ==============

@api_router.post("/ai/generate-text", response_model=AITextResponse)
async def generate_text(request: AITextRequest, current_user: dict = Depends(get_current_user)):
    try:
        session_id = str(uuid.uuid4())
        
        # Create system message based on tone and length
        system_message = f"Ти - професійний SMM-копірайтер. Створи {request.length} текст у {request.tone} тоні для соціальних мереж."
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=system_message
        )
        chat.with_model("openai", "gpt-5")
        
        # Generate 3 variants
        user_message = UserMessage(text=f"{request.prompt}\n\nСтвори 3 різні варіанти тексту. Кожен варіант на новому рядку, пронумерований.")
        response = await chat.send_message(user_message)
        
        # Parse variants
        variants = [line.strip() for line in response.split('\n') if line.strip() and len(line.strip()) > 10]
        
        # Clean up numbering
        cleaned_variants = []
        for variant in variants:
            # Remove leading numbers and dots
            cleaned = variant.lstrip('0123456789.)-* ').strip()
            if cleaned:
                cleaned_variants.append(cleaned)
        
        return AITextResponse(variants=cleaned_variants[:3])
        
    except Exception as e:
        logging.error(f"AI text generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")

@api_router.post("/ai/generate-image", response_model=AIImageResponse)
async def generate_image(request: AIImageRequest, current_user: dict = Depends(get_current_user)):
    try:
        session_id = str(uuid.uuid4())
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message="You are an AI image generation assistant."
        )
        chat.with_model("gemini", "gemini-2.5-flash-image-preview").with_params(modalities=["image", "text"])
        
        user_message = UserMessage(text=request.prompt)
        text, images = await chat.send_message_multimodal_response(user_message)
        
        if images and len(images) > 0:
            # Save image to GridFS
            image_data = base64.b64decode(images[0]['data'])
            
            gridfs_id = await fs.upload_from_stream(
                f"ai_generated_{uuid.uuid4()}.png",
                image_data,
                metadata={"user_id": current_user['id'], "content_type": "image/png"}
            )
            
            # Save media metadata
            media_id = str(uuid.uuid4())
            media_doc = {
                "id": media_id,
                "user_id": current_user['id'],
                "filename": f"ai_generated_{media_id}.png",
                "content_type": "image/png",
                "size": len(image_data),
                "gridfs_id": str(gridfs_id),
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            
            await db.media.insert_one(media_doc)
            
            return AIImageResponse(
                status="success",
                image_id=media_id,
                image_url=f"/api/media/{media_id}"
            )
        else:
            return AIImageResponse(status="failed")
            
    except Exception as e:
        logging.error(f"AI image generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI image generation failed: {str(e)}")

# ============== EXPORTS ROUTES ==============

@api_router.post("/exports")
async def create_export(request: ExportRequest, current_user: dict = Depends(get_current_user)):
    # Mock export for MVP - just return success
    export_id = str(uuid.uuid4())
    
    export_doc = {
        "id": export_id,
        "user_id": current_user['id'],
        "template_id": request.template_id,
        "format": request.format,
        "width": request.width,
        "height": request.height,
        "status": "ready",
        "result_url": None,
        "result_file_id": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.exports.insert_one(export_doc)
    
    return {
        "id": export_id,
        "status": "ready",
        "message": "Експорт буде реалізовано у наступній версії. Canvas можна експортувати через браузер."
    }

@api_router.get("/exports/{export_id}/status")
async def get_export_status(export_id: str, current_user: dict = Depends(get_current_user)):
    export = await db.exports.find_one({"id": export_id, "user_id": current_user['id']}, {"_id": 0})
    if not export:
        raise HTTPException(status_code=404, detail="Export not found")
    return export

# ============== SUBSCRIPTION (MOCKED) ==============

@api_router.get("/subscription")
async def get_subscription(current_user: dict = Depends(get_current_user)):
    plan = current_user.get('subscription_plan', 'free')
    
    plans_info = {
        "free": {
            "name": "Free",
            "price": 0,
            "features": [
                "5 проєктів",
                "20 шаблонів",
                "100 MB сховища",
                "AI генерація текстів (обмежено)"
            ]
        },
        "pro": {
            "name": "Pro",
            "price": 19,
            "features": [
                "Необмежені проєкти",
                "Необмежені шаблони",
                "10 GB сховища",
                "Необмежена AI генерація",
                "Експорт у відео",
                "Пріоритетна підтримка"
            ]
        },
        "team": {
            "name": "Team",
            "price": 49,
            "features": [
                "Всі можливості Pro",
                "Командна співпраця",
                "50 GB сховища",
                "Управління правами доступу",
                "API доступ"
            ]
        }
    }
    
    return {
        "current_plan": plan,
        "plan_info": plans_info.get(plan, plans_info['free']),
        "all_plans": plans_info,
        "stripe_integrated": False,
        "message": "Stripe інтеграція буде додана у наступній версії"
    }

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()