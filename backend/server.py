from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Query, UploadFile, File, Header, Response
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import re
import logging
import requests
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Any, Dict
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import io
import csv
from fpdf import FPDF

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 72

app = FastAPI(title="PRODUCE Management System API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: str = "admin"

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    role: str
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class BankDetails(BaseModel):
    bank_name: str = ""
    account_type: str = ""
    account_number: str = ""
    swift_code: str = ""

class PartnerBase(BaseModel):
    name: str
    ruc: str
    email: str = ""
    phone: str = ""
    address: str = ""
    person_type: str = "juridica"  # fisica / juridica
    bank_details: BankDetails = Field(default_factory=BankDetails)
    documents: List[str] = Field(default_factory=list)
    status: str = "active"
    payment_status: str = "active"  # active / inactive

class PartnerCreate(PartnerBase):
    pass

class PartnerUpdate(BaseModel):
    name: Optional[str] = None
    ruc: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    person_type: Optional[str] = None
    bank_details: Optional[BankDetails] = None
    documents: Optional[List[str]] = None
    status: Optional[str] = None
    payment_status: Optional[str] = None
    photo_url: Optional[str] = None

class PartnerResponse(PartnerBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    created_at: str
    updated_at: str
    catalogs_count: int = 0
    phonograms_count: int = 0
    total_earnings: float = 0.0

class ArtistBase(BaseModel):
    name: str
    biography: str = ""
    country: str = ""
    genres: List[str] = Field(default_factory=list)
    status: str = "active"
    photo_url: str = ""
    audio_links: List[Dict] = Field(default_factory=list)
    video_links: List[Dict] = Field(default_factory=list)

class ArtistCreate(ArtistBase):
    pass

class ArtistUpdate(BaseModel):
    name: Optional[str] = None
    biography: Optional[str] = None
    country: Optional[str] = None
    genres: Optional[List[str]] = None
    status: Optional[str] = None
    photo_url: Optional[str] = None
    audio_links: Optional[List[Dict]] = None
    video_links: Optional[List[Dict]] = None

class ArtistResponse(ArtistBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    created_at: str
    updated_at: str
    catalogs_count: int = 0
    phonograms_count: int = 0
    partners: List[Dict] = Field(default_factory=list)

class CatalogBase(BaseModel):
    name: str
    partner_id: str
    description: str = ""
    status: str = "active"

class CatalogCreate(CatalogBase):
    pass

class CatalogUpdate(BaseModel):
    name: Optional[str] = None
    partner_id: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None

class CatalogResponse(CatalogBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    created_at: str
    updated_at: str
    partner_name: str = ""
    phonograms_count: int = 0
    phonograms_with_isrc: int = 0
    phonograms_without_isrc: int = 0
    artists: List[str] = Field(default_factory=list)
    conflicts: List[Dict] = Field(default_factory=list)

class PhonogramBase(BaseModel):
    title: str
    artist_id: str = ""
    artist_name: str = ""
    isrc: str = ""
    catalog_id: str
    duration: str = ""
    release_date: str = ""
    genre: str = ""
    album: str = ""
    producer: str = ""
    has_video: bool = False
    has_audio: bool = False
    status: str = "active"
    royalty_rate: float = 1.0
    declared_in_produce: bool = False
    declaration_date: Optional[str] = None

class PhonogramCreate(PhonogramBase):
    pass

class PhonogramUpdate(BaseModel):
    title: Optional[str] = None
    artist_id: Optional[str] = None
    artist_name: Optional[str] = None
    isrc: Optional[str] = None
    catalog_id: Optional[str] = None
    duration: Optional[str] = None
    release_date: Optional[str] = None
    genre: Optional[str] = None
    album: Optional[str] = None
    producer: Optional[str] = None
    has_video: Optional[bool] = None
    has_audio: Optional[bool] = None
    status: Optional[str] = None
    royalty_rate: Optional[float] = None
    declared_in_produce: Optional[bool] = None
    declaration_date: Optional[str] = None

class PhonogramResponse(PhonogramBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    created_at: str
    updated_at: str
    catalog_name: str = ""
    partner_name: str = ""
    partner_id: str = ""
    has_valid_isrc: bool = True

class ISRCValidation(BaseModel):
    is_duplicate: bool
    existing_record: Optional[Dict] = None
    message: str

class ConflictRecord(BaseModel):
    phonogram_id: str
    title: str
    artist_name: str
    isrc: str
    catalog_name: str
    partner_name: str
    conflict_type: str
    conflict_with: Dict
    created_at: str

class Notification(BaseModel):
    id: str
    type: str  # isrc_duplicate, missing_info, declaration_ready, monthly_reminder
    title: str
    message: str
    entity_type: str
    entity_id: str
    severity: str  # info, warning, error
    read: bool = False
    created_at: str

class ImportResult(BaseModel):
    success: bool
    partners_created: int = 0
    partners_updated: int = 0
    artists_created: int = 0
    artists_updated: int = 0
    catalogs_created: int = 0
    catalogs_updated: int = 0
    phonograms_created: int = 0
    phonograms_updated: int = 0
    errors: List[str] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)

class DashboardMetrics(BaseModel):
    total_partners: int
    total_artists: int
    total_catalogs: int
    total_phonograms: int
    phonograms_without_isrc: int
    phonograms_with_isrc: int
    partners_without_bank: int
    artists_without_phonograms: int
    declared_in_produce: int
    pending_declaration: int

class IntegrityIssue(BaseModel):
    entity_type: str
    entity_id: str
    entity_name: str
    issue_type: str
    severity: str
    message: str

class SearchResult(BaseModel):
    type: str
    id: str
    title: str
    subtitle: str
    extra_info: dict = {}

class QuarterlyReport(BaseModel):
    year: int
    quarter: int
    partner_id: str
    partner_name: str
    ruc: str
    bank_details: BankDetails
    phonograms_count: int
    total_amount: float
    phonograms: List[Dict] = Field(default_factory=list)

class MonthlyReport(BaseModel):
    month: int
    year: int
    new_phonograms: int
    new_partners: int
    new_declarations: int
    phonograms_without_isrc: int
    top_partners: List[Dict]
    top_artists: List[Dict]

class ReportTemplateBase(BaseModel):
    name: str
    description: str = ""
    type: str = "quarterly"  # quarterly, monthly, custom
    sections: List[Dict] = Field(default_factory=lambda: [
        {"key": "header", "label": "Encabezado", "enabled": True, "config": {"title": "PRODUCE - Reporte", "subtitle": "Sociedad Panameña de Productores Fonográficos"}},
        {"key": "summary", "label": "Resumen General", "enabled": True, "config": {}},
        {"key": "partner_table", "label": "Tabla de Socios", "enabled": True, "config": {"columns": ["name", "ruc", "bank", "phonograms", "amount"]}},
        {"key": "rankings", "label": "Rankings", "enabled": True, "config": {"show_top": 10}},
        {"key": "footer", "label": "Pie de Página", "enabled": True, "config": {"text": "Generado por PRODUCE Panamá"}}
    ])
    page_orientation: str = "P"  # P=portrait, L=landscape
    include_logo: bool = True

class ReportTemplateCreate(ReportTemplateBase):
    pass

class ReportTemplateUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    type: Optional[str] = None
    sections: Optional[List[Dict]] = None
    page_orientation: Optional[str] = None
    include_logo: Optional[bool] = None

class ReportTemplateResponse(ReportTemplateBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    created_at: str
    updated_at: str

# ==================== HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id, "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS),
        "iat": datetime.now(timezone.utc)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def serialize_doc(doc: dict) -> dict:
    if doc and "_id" in doc:
        del doc["_id"]
    return doc

def normalize_name(name: str) -> str:
    return name.strip().lower().replace("  ", " ")

# ==================== AUTH ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    await db.users.insert_one({
        "id": user_id, "email": user_data.email, "name": user_data.name,
        "role": user_data.role, "password_hash": hash_password(user_data.password),
        "created_at": now, "updated_at": now
    })
    
    return TokenResponse(
        access_token=create_token(user_id, user_data.email),
        user=UserResponse(id=user_id, email=user_data.email, name=user_data.name, role=user_data.role, created_at=now)
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    return TokenResponse(
        access_token=create_token(user["id"], user["email"]),
        user=UserResponse(id=user["id"], email=user["email"], name=user["name"], role=user["role"], created_at=user["created_at"])
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(**{k: current_user[k] for k in ["id", "email", "name", "role", "created_at"]})

# ==================== ISRC VALIDATION ====================

@api_router.get("/isrc/validate/{isrc}", response_model=ISRCValidation)
async def validate_isrc(isrc: str, exclude_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    """Validate if ISRC code already exists"""
    query = {"isrc": isrc.upper().strip()}
    if exclude_id:
        query["id"] = {"$ne": exclude_id}
    
    existing = await db.phonograms.find_one(query, {"_id": 0})
    
    if existing:
        catalog = await db.catalogs.find_one({"id": existing["catalog_id"]}, {"_id": 0, "name": 1, "partner_id": 1})
        partner_name = ""
        if catalog:
            partner = await db.partners.find_one({"id": catalog["partner_id"]}, {"_id": 0, "name": 1})
            partner_name = partner["name"] if partner else ""
        
        return ISRCValidation(
            is_duplicate=True,
            existing_record={
                "id": existing["id"],
                "title": existing["title"],
                "artist_name": existing.get("artist_name", ""),
                "catalog_name": catalog["name"] if catalog else "",
                "partner_name": partner_name,
                "created_at": existing["created_at"],
                "isrc": existing["isrc"]
            },
            message=f"El código ISRC {isrc} ya se encuentra registrado en el tema '{existing['title']}'"
        )
    
    return ISRCValidation(is_duplicate=False, message="ISRC disponible")

# ==================== CONFLICTS ====================

@api_router.get("/conflicts")
async def get_conflicts(current_user: dict = Depends(get_current_user)):
    """Get all ISRC and title conflicts (optimized with batch fetching)"""
    conflicts = []
    
    # Find duplicate ISRCs
    pipeline = [
        {"$match": {"isrc": {"$ne": "", "$exists": True}}},
        {"$group": {"_id": "$isrc", "count": {"$sum": 1}, "phonograms": {"$push": {
            "id": "$id", "title": "$title", "artist_name": "$artist_name",
            "catalog_id": "$catalog_id", "created_at": "$created_at"
        }}}},
        {"$match": {"count": {"$gt": 1}}},
        {"$limit": 50}
    ]
    isrc_duplicates = await db.phonograms.aggregate(pipeline).to_list(50)
    
    # Find duplicate titles with same artist
    title_pipeline = [
        {"$group": {"_id": {"title": {"$toLower": "$title"}, "artist": {"$toLower": "$artist_name"}},
                   "count": {"$sum": 1}, "phonograms": {"$push": {
            "id": "$id", "title": "$title", "artist_name": "$artist_name", "isrc": "$isrc",
            "catalog_id": "$catalog_id", "created_at": "$created_at"
        }}}},
        {"$match": {"count": {"$gt": 1}}},
        {"$limit": 50}
    ]
    title_duplicates = await db.phonograms.aggregate(title_pipeline).to_list(50)
    
    # Batch fetch all catalog_ids and partner_ids
    all_catalog_ids = set()
    for dup in isrc_duplicates + title_duplicates:
        for p in dup["phonograms"]:
            all_catalog_ids.add(p["catalog_id"])
    
    catalogs_list = await db.catalogs.find({"id": {"$in": list(all_catalog_ids)}}, {"_id": 0, "id": 1, "name": 1, "partner_id": 1}).to_list(1000)
    catalogs_dict = {c["id"]: c for c in catalogs_list}
    
    all_partner_ids = set(c["partner_id"] for c in catalogs_list)
    partners_list = await db.partners.find({"id": {"$in": list(all_partner_ids)}}, {"_id": 0, "id": 1, "name": 1}).to_list(1000)
    partners_dict = {p["id"]: p for p in partners_list}
    
    # Process ISRC duplicates
    for dup in isrc_duplicates:
        phonograms = dup["phonograms"]
        if len(phonograms) >= 2:
            p1, p2 = phonograms[0], phonograms[1]
            cat1 = catalogs_dict.get(p1["catalog_id"], {})
            cat2 = catalogs_dict.get(p2["catalog_id"], {})
            partner1 = partners_dict.get(cat1.get("partner_id", ""), {})
            partner2 = partners_dict.get(cat2.get("partner_id", ""), {})
            conflicts.append({
                "type": "isrc_duplicate", "isrc": dup["_id"],
                "phonogram1": {"id": p1["id"], "title": p1["title"], "artist": p1.get("artist_name", ""), "catalog": cat1.get("name", ""), "partner": partner1.get("name", ""), "date": p1.get("created_at", "")},
                "phonogram2": {"id": p2["id"], "title": p2["title"], "artist": p2.get("artist_name", ""), "catalog": cat2.get("name", ""), "partner": partner2.get("name", ""), "date": p2.get("created_at", "")},
                "message": f"ISRC duplicado {dup['_id']}: {partner1.get('name','N/A')} vs {partner2.get('name','N/A')}"
            })
    
    # Process title duplicates
    for dup in title_duplicates:
        phonograms = dup["phonograms"]
        if len(phonograms) >= 2:
            p1, p2 = phonograms[0], phonograms[1]
            if p1.get("isrc") != p2.get("isrc"):
                cat1 = catalogs_dict.get(p1["catalog_id"], {})
                cat2 = catalogs_dict.get(p2["catalog_id"], {})
                if cat1.get("partner_id") != cat2.get("partner_id"):
                    partner1 = partners_dict.get(cat1.get("partner_id", ""), {})
                    partner2 = partners_dict.get(cat2.get("partner_id", ""), {})
                    conflicts.append({
                        "type": "title_duplicate", "title": p1["title"], "artist": p1.get("artist_name", ""),
                        "phonogram1": {"id": p1["id"], "title": p1["title"], "isrc": p1.get("isrc", ""), "catalog": cat1.get("name", ""), "partner": partner1.get("name", ""), "date": p1.get("created_at", "")},
                        "phonogram2": {"id": p2["id"], "title": p2["title"], "isrc": p2.get("isrc", ""), "catalog": cat2.get("name", ""), "partner": partner2.get("name", ""), "date": p2.get("created_at", "")},
                        "message": f"Mismo tema '{p1['title']}' con ISRCs distintos: {partner1.get('name','N/A')} vs {partner2.get('name','N/A')}"
                    })
    
    return conflicts

# ==================== NOTIFICATIONS ====================

@api_router.get("/notifications")
async def get_notifications(current_user: dict = Depends(get_current_user)):
    """Get system notifications and alerts"""
    notifications = []
    now = datetime.now(timezone.utc)
    
    # Phonograms without ISRC
    missing_isrc = await db.phonograms.find({
        "$or": [{"isrc": ""}, {"isrc": None}, {"isrc": {"$exists": False}}]
    }, {"_id": 0, "id": 1, "title": 1, "artist_name": 1}).to_list(50)
    
    for p in missing_isrc:
        notifications.append({
            "id": f"missing_isrc_{p['id']}",
            "type": "missing_info",
            "title": "ISRC Faltante",
            "message": f"El tema '{p['title']}' de {p.get('artist_name', 'N/A')} no tiene código ISRC",
            "entity_type": "phonogram",
            "entity_id": p["id"],
            "severity": "warning",
            "created_at": now.isoformat()
        })
    
    # Partners without bank details
    missing_bank = await db.partners.find({
        "status": "active",
        "$or": [{"bank_details.account_number": ""}, {"bank_details.account_number": {"$exists": False}}]
    }, {"_id": 0, "id": 1, "name": 1}).to_list(50)
    
    for p in missing_bank:
        notifications.append({
            "id": f"missing_bank_{p['id']}",
            "type": "missing_info",
            "title": "Datos Bancarios Faltantes",
            "message": f"El socio '{p['name']}' no tiene datos bancarios registrados",
            "entity_type": "partner",
            "entity_id": p["id"],
            "severity": "error",
            "created_at": now.isoformat()
        })
    
    # Phonograms ready for declaration (have ISRC but not declared)
    ready_declaration = await db.phonograms.find({
        "isrc": {"$ne": "", "$exists": True},
        "declared_in_produce": {"$ne": True}
    }, {"_id": 0, "id": 1, "title": 1, "artist_name": 1}).to_list(50)
    
    for p in ready_declaration:
        notifications.append({
            "id": f"ready_declare_{p['id']}",
            "type": "declaration_ready",
            "title": "Listo para Declarar",
            "message": f"El tema '{p['title']}' está listo para declarar en PRODUCE",
            "entity_type": "phonogram",
            "entity_id": p["id"],
            "severity": "info",
            "created_at": now.isoformat()
        })
    
    # Monthly reminder (if we're at the end of month)
    if now.day >= 25:
        notifications.insert(0, {
            "id": f"monthly_reminder_{now.year}_{now.month}",
            "type": "monthly_reminder",
            "title": "Recordatorio de Declaración",
            "message": f"Recuerde realizar la declaración mensual en PRODUCE antes del fin de mes",
            "entity_type": "system",
            "entity_id": "",
            "severity": "warning",
            "created_at": now.isoformat()
        })
    
    return notifications

# ==================== DASHBOARD ====================

@api_router.get("/dashboard/metrics", response_model=DashboardMetrics)
async def get_dashboard_metrics(current_user: dict = Depends(get_current_user)):
    total_partners = await db.partners.count_documents({"status": "active"})
    total_artists = await db.artists.count_documents({"status": "active"})
    total_catalogs = await db.catalogs.count_documents({"status": "active"})
    total_phonograms = await db.phonograms.count_documents({"status": "active"})
    
    phonograms_without_isrc = await db.phonograms.count_documents({
        "status": "active", "$or": [{"isrc": ""}, {"isrc": None}, {"isrc": {"$exists": False}}]
    })
    phonograms_with_isrc = total_phonograms - phonograms_without_isrc
    
    partners_without_bank = await db.partners.count_documents({
        "status": "active",
        "$or": [{"bank_details.account_number": ""}, {"bank_details.account_number": {"$exists": False}}]
    })
    
    all_artist_ids = await db.phonograms.distinct("artist_id")
    artists_without_phonograms = await db.artists.count_documents({"status": "active", "id": {"$nin": all_artist_ids}})
    
    declared_in_produce = await db.phonograms.count_documents({"declared_in_produce": True})
    pending_declaration = phonograms_with_isrc - declared_in_produce
    
    return DashboardMetrics(
        total_partners=total_partners, total_artists=total_artists,
        total_catalogs=total_catalogs, total_phonograms=total_phonograms,
        phonograms_without_isrc=phonograms_without_isrc, phonograms_with_isrc=phonograms_with_isrc,
        partners_without_bank=partners_without_bank, artists_without_phonograms=artists_without_phonograms,
        declared_in_produce=declared_in_produce, pending_declaration=pending_declaration if pending_declaration > 0 else 0
    )

# ==================== MONTHLY REPORTS ====================

@api_router.get("/reports/monthly", response_model=MonthlyReport)
async def get_monthly_report(
    month: int = Query(..., ge=1, le=12),
    year: int = Query(...),
    current_user: dict = Depends(get_current_user)
):
    """Generate monthly report with rankings"""
    start_date = datetime(year, month, 1, tzinfo=timezone.utc)
    if month == 12:
        end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        end_date = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    
    start_str = start_date.isoformat()
    end_str = end_date.isoformat()
    
    # New phonograms this month
    new_phonograms = await db.phonograms.count_documents({
        "created_at": {"$gte": start_str, "$lt": end_str}
    })
    
    # New partners this month
    new_partners = await db.partners.count_documents({
        "created_at": {"$gte": start_str, "$lt": end_str}
    })
    
    # New declarations this month
    new_declarations = await db.phonograms.count_documents({
        "declaration_date": {"$gte": start_str, "$lt": end_str}
    })
    
    # Phonograms without ISRC
    phonograms_without_isrc = await db.phonograms.count_documents({
        "$or": [{"isrc": ""}, {"isrc": None}]
    })
    
    # Top partners by phonograms
    partner_pipeline = [
        {"$lookup": {"from": "catalogs", "localField": "catalog_id", "foreignField": "id", "as": "catalog"}},
        {"$unwind": "$catalog"},
        {"$group": {"_id": "$catalog.partner_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 10}
    ]
    top_partner_ids = await db.phonograms.aggregate(partner_pipeline).to_list(10)
    
    # Batch fetch top partners
    tp_ids = [p["_id"] for p in top_partner_ids if p["_id"]]
    tp_list = await db.partners.find({"id": {"$in": tp_ids}}, {"_id": 0, "id": 1, "name": 1}).to_list(10)
    tp_dict = {p["id"]: p["name"] for p in tp_list}
    top_partners = [{"id": p["_id"], "name": tp_dict.get(p["_id"], "Unknown"), "phonograms_count": p["count"]} for p in top_partner_ids if p["_id"] in tp_dict]
    
    # Top artists by phonograms
    artist_pipeline = [
        {"$group": {"_id": "$artist_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 10}
    ]
    top_artist_ids = await db.phonograms.aggregate(artist_pipeline).to_list(10)
    
    # Batch fetch top artists
    ta_ids = [a["_id"] for a in top_artist_ids if a["_id"]]
    ta_list = await db.artists.find({"id": {"$in": ta_ids}}, {"_id": 0, "id": 1, "name": 1}).to_list(10)
    ta_dict = {a["id"]: a["name"] for a in ta_list}
    top_artists = [{"id": a["_id"], "name": ta_dict.get(a["_id"], "Unknown"), "phonograms_count": a["count"]} for a in top_artist_ids if a["_id"] in ta_dict]
    
    return MonthlyReport(
        month=month, year=year,
        new_phonograms=new_phonograms, new_partners=new_partners,
        new_declarations=new_declarations, phonograms_without_isrc=phonograms_without_isrc,
        top_partners=top_partners, top_artists=top_artists
    )

# ==================== INTEGRITY ====================

@api_router.get("/integrity/check", response_model=List[IntegrityIssue])
async def check_integrity(current_user: dict = Depends(get_current_user)):
    issues = []
    
    partners_no_bank = await db.partners.find({
        "status": "active",
        "$or": [{"bank_details.account_number": ""}, {"bank_details.account_number": {"$exists": False}}]
    }, {"_id": 0, "id": 1, "name": 1}).to_list(100)
    
    for p in partners_no_bank:
        issues.append(IntegrityIssue(
            entity_type="partner", entity_id=p["id"], entity_name=p["name"],
            issue_type="missing_bank", severity="red",
            message="Socio sin datos bancarios"
        ))
    
    phonograms_no_isrc = await db.phonograms.find({
        "status": "active", "$or": [{"isrc": ""}, {"isrc": None}]
    }, {"_id": 0, "id": 1, "title": 1, "artist_name": 1}).to_list(100)
    
    for p in phonograms_no_isrc:
        issues.append(IntegrityIssue(
            entity_type="phonogram", entity_id=p["id"],
            entity_name=f"{p['title']} - {p.get('artist_name', 'Unknown')}",
            issue_type="missing_isrc", severity="yellow",
            message="Fonograma sin código ISRC"
        ))
    
    all_artist_ids = await db.phonograms.distinct("artist_id")
    artists_no_songs = await db.artists.find({
        "status": "active", "id": {"$nin": all_artist_ids}
    }, {"_id": 0, "id": 1, "name": 1}).to_list(100)
    
    for a in artists_no_songs:
        issues.append(IntegrityIssue(
            entity_type="artist", entity_id=a["id"], entity_name=a["name"],
            issue_type="no_phonograms", severity="yellow",
            message="Artista sin fonogramas registrados"
        ))
    
    return issues

# ==================== SEARCH ====================

@api_router.get("/search", response_model=List[SearchResult])
async def universal_search(
    q: str = Query(..., min_length=1),
    type: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    results = []
    search_regex = {"$regex": q, "$options": "i"}
    
    if not type or type == "partner":
        partners = await db.partners.find({
            "$or": [{"name": search_regex}, {"ruc": search_regex}, {"email": search_regex}, {"phone": search_regex}]
        }, {"_id": 0}).limit(10).to_list(10)
        for p in partners:
            results.append(SearchResult(
                type="partner", id=p["id"], title=p["name"],
                subtitle=f"RUC: {p['ruc']} | {p.get('person_type', 'juridica').capitalize()}",
                extra_info={"email": p.get("email", ""), "status": p.get("status", ""), "person_type": p.get("person_type", "")}
            ))
    
    if not type or type == "artist":
        artists = await db.artists.find({
            "$or": [{"name": search_regex}, {"country": search_regex}]
        }, {"_id": 0}).limit(10).to_list(10)
        if artists:
            # Batch fetch phonogram counts
            artist_ids_search = [a["id"] for a in artists]
            count_pipeline = [
                {"$match": {"artist_id": {"$in": artist_ids_search}}},
                {"$group": {"_id": "$artist_id", "count": {"$sum": 1}}}
            ]
            counts = {r["_id"]: r["count"] for r in await db.phonograms.aggregate(count_pipeline).to_list(100)}
            for a in artists:
                results.append(SearchResult(
                    type="artist", id=a["id"], title=a["name"],
                    subtitle=f"{counts.get(a['id'], 0)} fonogramas",
                    extra_info={"country": a.get("country", "")}
                ))
    
    if not type or type == "catalog":
        catalogs = await db.catalogs.find({"$or": [{"name": search_regex}]}, {"_id": 0}).limit(10).to_list(10)
        if catalogs:
            # Batch fetch partners for catalogs
            cat_partner_ids = list(set(c["partner_id"] for c in catalogs))
            cat_partners = await db.partners.find({"id": {"$in": cat_partner_ids}}, {"_id": 0, "id": 1, "name": 1}).to_list(100)
            cat_partners_dict = {p["id"]: p["name"] for p in cat_partners}
            for c in catalogs:
                results.append(SearchResult(
                    type="catalog", id=c["id"], title=c["name"],
                    subtitle=f"Socio: {cat_partners_dict.get(c['partner_id'], 'Unknown')}",
                    extra_info={"partner_id": c["partner_id"]}
                ))
    
    if not type or type == "phonogram":
        phonograms = await db.phonograms.find({
            "$or": [{"title": search_regex}, {"artist_name": search_regex}, {"isrc": search_regex}]
        }, {"_id": 0}).limit(10).to_list(10)
        for p in phonograms:
            results.append(SearchResult(
                type="phonogram", id=p["id"], title=p["title"],
                subtitle=f"Artista: {p.get('artist_name', 'N/A')} | ISRC: {p.get('isrc', 'N/A')}",
                extra_info={"isrc": p.get("isrc", ""), "has_valid_isrc": bool(p.get("isrc"))}
            ))
    
    return results

# ==================== PARTNERS ====================

@api_router.get("/partners")
async def get_partners(
    skip: int = 0, limit: int = 50,
    status: Optional[str] = None,
    person_type: Optional[str] = None,
    payment_status: Optional[str] = None,
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if status:
        query["status"] = status
    if person_type:
        query["person_type"] = person_type
    if payment_status:
        query["payment_status"] = payment_status
    if search:
        search_regex = {"$regex": search, "$options": "i"}
        query["$or"] = [{"name": search_regex}, {"email": search_regex}, {"phone": search_regex}, {"ruc": search_regex}]
    
    total = await db.partners.count_documents(query)
    partners = await db.partners.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    
    # Batch fetch catalog counts and phonogram counts
    partner_ids = [p["id"] for p in partners]
    
    # Get catalogs grouped by partner
    cat_pipeline = [
        {"$match": {"partner_id": {"$in": partner_ids}}},
        {"$group": {"_id": "$partner_id", "count": {"$sum": 1}, "catalog_ids": {"$push": "$id"}}}
    ]
    cat_agg = {r["_id"]: r for r in await db.catalogs.aggregate(cat_pipeline).to_list(500)}
    
    # Get all catalog_ids for these partners
    all_catalog_ids = []
    for r in cat_agg.values():
        all_catalog_ids.extend(r["catalog_ids"])
    
    # Get phonogram counts grouped by catalog
    phono_pipeline = [
        {"$match": {"catalog_id": {"$in": all_catalog_ids}}},
        {"$group": {"_id": "$catalog_id", "count": {"$sum": 1}}}
    ]
    phono_agg = {r["_id"]: r["count"] for r in await db.phonograms.aggregate(phono_pipeline).to_list(10000)}
    
    result = []
    for p in partners:
        cat_data = cat_agg.get(p["id"], {"count": 0, "catalog_ids": []})
        phono_count = sum(phono_agg.get(cid, 0) for cid in cat_data["catalog_ids"])
        p["catalogs_count"] = cat_data["count"]
        p["phonograms_count"] = phono_count
        p["total_earnings"] = phono_count * 1.0
        result.append(p)
    
    return {"items": result, "total": total, "skip": skip, "limit": limit}

@api_router.get("/partners/{partner_id}", response_model=PartnerResponse)
async def get_partner(partner_id: str, current_user: dict = Depends(get_current_user)):
    partner = await db.partners.find_one({"id": partner_id}, {"_id": 0})
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")
    
    catalogs_count = await db.catalogs.count_documents({"partner_id": partner_id})
    catalog_ids = [c["id"] for c in await db.catalogs.find({"partner_id": partner_id}, {"_id": 0, "id": 1}).to_list(100)]
    phonograms_count = await db.phonograms.count_documents({"catalog_id": {"$in": catalog_ids}}) if catalog_ids else 0
    
    return PartnerResponse(**partner, catalogs_count=catalogs_count, phonograms_count=phonograms_count, total_earnings=phonograms_count * 1.0)

@api_router.get("/partners/{partner_id}/profile")
async def get_partner_profile(partner_id: str, current_user: dict = Depends(get_current_user)):
    partner = await db.partners.find_one({"id": partner_id}, {"_id": 0})
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")
    
    catalogs = await db.catalogs.find({"partner_id": partner_id}, {"_id": 0}).to_list(100)
    catalog_ids = [c["id"] for c in catalogs]
    
    phonograms = await db.phonograms.find({"catalog_id": {"$in": catalog_ids}}, {"_id": 0}).to_list(1000) if catalog_ids else []
    
    artist_ids = list(set([p["artist_id"] for p in phonograms if p.get("artist_id")]))
    artists = await db.artists.find({"id": {"$in": artist_ids}}, {"_id": 0, "id": 1, "name": 1}).to_list(100) if artist_ids else []
    
    for cat in catalogs:
        cat["phonograms_count"] = len([p for p in phonograms if p["catalog_id"] == cat["id"]])
        cat["artists"] = list(set([p.get("artist_name", "") for p in phonograms if p["catalog_id"] == cat["id"] and p.get("artist_name")]))
    
    phonograms_with_isrc = len([p for p in phonograms if p.get("isrc")])
    
    # Aggregate albums
    album_agg = {}
    for p in phonograms:
        album_name = p.get("album", "") or "Sin Album"
        if album_name not in album_agg:
            album_agg[album_name] = {"name": album_name, "count": 0, "with_isrc": 0, "without_isrc": 0}
        album_agg[album_name]["count"] += 1
        if p.get("isrc"):
            album_agg[album_name]["with_isrc"] += 1
        else:
            album_agg[album_name]["without_isrc"] += 1
    albums = sorted(album_agg.values(), key=lambda x: x["count"], reverse=True)

    # Add catalog names to phonograms
    catalogs_dict = {c["id"]: c["name"] for c in catalogs}
    for p in phonograms:
        p["catalog_name"] = catalogs_dict.get(p.get("catalog_id"), "")

    return {
        "partner": partner,
        "catalogs": catalogs,
        "catalogs_count": len(catalogs),
        "phonograms": phonograms[:500],
        "phonograms_count": len(phonograms),
        "phonograms_with_isrc": phonograms_with_isrc,
        "phonograms_without_isrc": len(phonograms) - phonograms_with_isrc,
        "albums": albums,
        "artists": artists,
        "artists_count": len(artists),
        "total_earnings": len(phonograms) * 1.0,
        "has_complete_bank_details": bool(partner.get("bank_details", {}).get("account_number"))
    }

@api_router.post("/partners", response_model=PartnerResponse, status_code=201)
async def create_partner(partner_data: PartnerCreate, current_user: dict = Depends(get_current_user)):
    partner_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    partner_doc = {"id": partner_id, **partner_data.model_dump(), "created_at": now, "updated_at": now}
    await db.partners.insert_one(partner_doc)
    
    return PartnerResponse(**serialize_doc(partner_doc), catalogs_count=0, phonograms_count=0, total_earnings=0.0)

@api_router.put("/partners/{partner_id}", response_model=PartnerResponse)
async def update_partner(partner_id: str, update_data: PartnerUpdate, current_user: dict = Depends(get_current_user)):
    partner = await db.partners.find_one({"id": partner_id})
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.partners.update_one({"id": partner_id}, {"$set": update_dict})
    
    updated = await db.partners.find_one({"id": partner_id}, {"_id": 0})
    return PartnerResponse(**updated, catalogs_count=0, phonograms_count=0, total_earnings=0.0)

@api_router.delete("/partners/{partner_id}")
async def delete_partner(partner_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.partners.delete_one({"id": partner_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Partner not found")
    return {"message": "Partner deleted"}

# ==================== ARTISTS ====================

@api_router.get("/artists")
async def get_artists(skip: int = 0, limit: int = 50, search: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if search:
        query["name"] = {"$regex": search, "$options": "i"}
    
    total = await db.artists.count_documents(query)
    artists = await db.artists.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    
    artist_ids = [a["id"] for a in artists]
    
    # Batch: phonogram counts and catalog_ids per artist
    phono_pipeline = [
        {"$match": {"artist_id": {"$in": artist_ids}}},
        {"$group": {"_id": "$artist_id", "count": {"$sum": 1}, "catalog_ids": {"$addToSet": "$catalog_id"}}}
    ]
    phono_agg = {r["_id"]: r for r in await db.phonograms.aggregate(phono_pipeline).to_list(1000)}
    
    # Batch: all catalog_ids across all artists
    all_catalog_ids = set()
    for r in phono_agg.values():
        all_catalog_ids.update(r["catalog_ids"])
    
    catalogs_list = await db.catalogs.find({"id": {"$in": list(all_catalog_ids)}}, {"_id": 0, "id": 1, "partner_id": 1}).to_list(5000)
    catalogs_dict = {c["id"]: c for c in catalogs_list}
    
    # Batch: all partner_ids
    all_partner_ids = set(c["partner_id"] for c in catalogs_list)
    partners_list = await db.partners.find({"id": {"$in": list(all_partner_ids)}}, {"_id": 0, "id": 1, "name": 1}).to_list(1000)
    partners_dict = {p["id"]: p for p in partners_list}
    
    result = []
    for a in artists:
        stats = phono_agg.get(a["id"], {"count": 0, "catalog_ids": []})
        seen_partner_ids = set()
        partners = []
        for cat_id in stats["catalog_ids"]:
            cat = catalogs_dict.get(cat_id)
            if cat and cat["partner_id"] not in seen_partner_ids:
                partner = partners_dict.get(cat["partner_id"])
                if partner:
                    partners.append({"id": partner["id"], "name": partner["name"]})
                    seen_partner_ids.add(cat["partner_id"])
        result.append({**a, "catalogs_count": len(stats["catalog_ids"]), "phonograms_count": stats["count"], "partners": partners})
    
    return {"items": result, "total": total, "skip": skip, "limit": limit}

@api_router.get("/artists/{artist_id}", response_model=ArtistResponse)
async def get_artist(artist_id: str, current_user: dict = Depends(get_current_user)):
    artist = await db.artists.find_one({"id": artist_id}, {"_id": 0})
    if not artist:
        raise HTTPException(status_code=404, detail="Artist not found")
    
    phonograms_count = await db.phonograms.count_documents({"artist_id": artist_id})
    catalog_ids = await db.phonograms.distinct("catalog_id", {"artist_id": artist_id})
    
    # Batch fetch catalogs and partners
    catalogs_list = await db.catalogs.find({"id": {"$in": catalog_ids}}, {"_id": 0, "id": 1, "partner_id": 1}).to_list(500)
    partner_ids = list(set(c["partner_id"] for c in catalogs_list))
    partners_list = await db.partners.find({"id": {"$in": partner_ids}}, {"_id": 0, "id": 1, "name": 1}).to_list(500)
    
    return ArtistResponse(**artist, catalogs_count=len(catalog_ids), phonograms_count=phonograms_count, partners=partners_list)

@api_router.get("/artists/{artist_id}/profile")
async def get_artist_profile(artist_id: str, current_user: dict = Depends(get_current_user)):
    artist = await db.artists.find_one({"id": artist_id}, {"_id": 0})
    if not artist:
        raise HTTPException(status_code=404, detail="Artist not found")
    
    phonograms = await db.phonograms.find({"artist_id": artist_id}, {"_id": 0}).to_list(1000)
    catalog_ids = list(set([p["catalog_id"] for p in phonograms]))
    
    # Batch fetch catalogs and partners
    catalogs = await db.catalogs.find({"id": {"$in": catalog_ids}}, {"_id": 0}).to_list(500)
    catalogs_dict_by_id = {c["id"]: c for c in catalogs}
    
    partner_ids = list(set(c["partner_id"] for c in catalogs))
    partners_list = await db.partners.find({"id": {"$in": partner_ids}}, {"_id": 0}).to_list(500)
    partners_by_id = {p["id"]: p for p in partners_list}
    
    partners_dict = {}
    for cat in catalogs:
        partner = partners_by_id.get(cat["partner_id"])
        if partner:
            cat["partner_name"] = partner["name"]
            if partner["id"] not in partners_dict:
                partners_dict[partner["id"]] = {"id": partner["id"], "name": partner["name"], "ruc": partner.get("ruc", ""), "catalogs_count": 0, "phonograms_count": 0}
            partners_dict[partner["id"]]["catalogs_count"] += 1
    
    for p in phonograms:
        cat = catalogs_dict_by_id.get(p["catalog_id"])
        if cat and "partner_id" in cat and cat["partner_id"] in partners_dict:
            partners_dict[cat["partner_id"]]["phonograms_count"] += 1
    
    return {
        "artist": artist,
        "phonograms": phonograms,
        "phonograms_count": len(phonograms),
        "phonograms_with_isrc": len([p for p in phonograms if p.get("isrc")]),
        "catalogs": catalogs,
        "catalogs_count": len(catalogs),
        "partners": list(partners_dict.values()),
        "partners_count": len(partners_dict)
    }

@api_router.post("/artists", response_model=ArtistResponse, status_code=201)
async def create_artist(artist_data: ArtistCreate, current_user: dict = Depends(get_current_user)):
    artist_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    artist_doc = {"id": artist_id, **artist_data.model_dump(), "created_at": now, "updated_at": now}
    await db.artists.insert_one(artist_doc)
    
    return ArtistResponse(**serialize_doc(artist_doc), catalogs_count=0, phonograms_count=0, partners=[])

@api_router.put("/artists/{artist_id}", response_model=ArtistResponse)
async def update_artist(artist_id: str, update_data: ArtistUpdate, current_user: dict = Depends(get_current_user)):
    artist = await db.artists.find_one({"id": artist_id})
    if not artist:
        raise HTTPException(status_code=404, detail="Artist not found")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.artists.update_one({"id": artist_id}, {"$set": update_dict})
    
    updated = await db.artists.find_one({"id": artist_id}, {"_id": 0})
    return ArtistResponse(**updated, catalogs_count=0, phonograms_count=0, partners=[])

@api_router.delete("/artists/{artist_id}")
async def delete_artist(artist_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.artists.delete_one({"id": artist_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Artist not found")
    return {"message": "Artist deleted"}

# ==================== CATALOGS ====================

@api_router.get("/catalogs")
async def get_catalogs(skip: int = 0, limit: int = 50, partner_id: Optional[str] = None, search: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if partner_id:
        query["partner_id"] = partner_id
    if search:
        sr = {"$regex": search, "$options": "i"}
        query["name"] = sr
    
    total = await db.catalogs.count_documents(query)
    catalogs = await db.catalogs.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    
    # Batch fetch partners
    partner_ids = list(set(c["partner_id"] for c in catalogs))
    partners_list = await db.partners.find({"id": {"$in": partner_ids}}, {"_id": 0, "id": 1, "name": 1}).to_list(500)
    partners_dict = {p["id"]: p["name"] for p in partners_list}
    
    # Batch fetch phonogram stats per catalog
    catalog_ids = [c["id"] for c in catalogs]
    phono_pipeline = [
        {"$match": {"catalog_id": {"$in": catalog_ids}}},
        {"$group": {
            "_id": "$catalog_id",
            "total": {"$sum": 1},
            "with_isrc": {"$sum": {"$cond": [{"$and": [{"$ne": ["$isrc", ""]}, {"$ne": ["$isrc", None]}]}, 1, 0]}},
            "artists": {"$addToSet": "$artist_name"}
        }}
    ]
    phono_agg = {r["_id"]: r for r in await db.phonograms.aggregate(phono_pipeline).to_list(1000)}
    
    result = []
    for c in catalogs:
        stats = phono_agg.get(c["id"], {"total": 0, "with_isrc": 0, "artists": []})
        c["partner_name"] = partners_dict.get(c["partner_id"], "Unknown")
        c["phonograms_count"] = stats["total"]
        c["phonograms_with_isrc"] = stats["with_isrc"]
        c["phonograms_without_isrc"] = stats["total"] - stats["with_isrc"]
        c["artists"] = [a for a in stats["artists"] if a][:10]
        c["conflicts"] = []
        result.append(c)
    
    return {"items": result, "total": total, "skip": skip, "limit": limit}

@api_router.get("/catalogs/{catalog_id}/detail")
async def get_catalog_detail(
    catalog_id: str, skip: int = 0, limit: int = 50,
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Returns catalog in PRODUCE official format (TEMA, INTERPRETE, Productor, Video, Audio, ALBUM, ISRC)"""
    catalog = await db.catalogs.find_one({"id": catalog_id}, {"_id": 0})
    if not catalog:
        raise HTTPException(status_code=404, detail="Catalog not found")
    
    partner = await db.partners.find_one({"id": catalog["partner_id"]}, {"_id": 0})
    
    query = {"catalog_id": catalog_id}
    if search:
        sr = {"$regex": search, "$options": "i"}
        query["$or"] = [{"title": sr}, {"artist_name": sr}, {"isrc": sr}]
    
    total = await db.phonograms.count_documents(query)
    phonograms = await db.phonograms.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    
    # Use aggregation for stats instead of fetching all documents
    stats_pipeline = [
        {"$match": {"catalog_id": catalog_id}},
        {"$group": {
            "_id": None,
            "total": {"$sum": 1},
            "with_isrc": {"$sum": {"$cond": [{"$and": [{"$ne": ["$isrc", ""]}, {"$ne": ["$isrc", None]}]}, 1, 0]}},
            "artists": {"$addToSet": "$artist_name"}
        }}
    ]
    stats_result = await db.phonograms.aggregate(stats_pipeline).to_list(1)
    stats = stats_result[0] if stats_result else {"total": 0, "with_isrc": 0, "artists": []}
    artists = [a for a in stats.get("artists", []) if a]
    
    return {
        "catalog": catalog,
        "partner": partner,
        "phonograms": phonograms,
        "total_phonograms": total,
        "all_phonograms_count": stats["total"],
        "phonograms_with_isrc": stats["with_isrc"],
        "phonograms_without_isrc": stats["total"] - stats["with_isrc"],
        "artists": artists,
        "artists_count": len(artists),
        "skip": skip, "limit": limit
    }

@api_router.get("/catalogs/{catalog_id}", response_model=CatalogResponse)
async def get_catalog(catalog_id: str, current_user: dict = Depends(get_current_user)):
    catalog = await db.catalogs.find_one({"id": catalog_id}, {"_id": 0})
    if not catalog:
        raise HTTPException(status_code=404, detail="Catalog not found")
    
    partner = await db.partners.find_one({"id": catalog["partner_id"]}, {"_id": 0, "name": 1})
    
    # Use aggregation instead of fetching all phonograms
    stats_pipeline = [
        {"$match": {"catalog_id": catalog_id}},
        {"$group": {
            "_id": None,
            "total": {"$sum": 1},
            "with_isrc": {"$sum": {"$cond": [{"$and": [{"$ne": ["$isrc", ""]}, {"$ne": ["$isrc", None]}]}, 1, 0]}},
            "artists": {"$addToSet": "$artist_name"}
        }}
    ]
    stats_result = await db.phonograms.aggregate(stats_pipeline).to_list(1)
    stats = stats_result[0] if stats_result else {"total": 0, "with_isrc": 0, "artists": []}
    artists = [a for a in stats.get("artists", []) if a]
    
    return CatalogResponse(
        **catalog,
        partner_name=partner["name"] if partner else "Unknown",
        phonograms_count=stats["total"],
        phonograms_with_isrc=stats["with_isrc"],
        phonograms_without_isrc=stats["total"] - stats["with_isrc"],
        artists=artists,
        conflicts=[]
    )

@api_router.post("/catalogs", response_model=CatalogResponse, status_code=201)
async def create_catalog(catalog_data: CatalogCreate, current_user: dict = Depends(get_current_user)):
    partner = await db.partners.find_one({"id": catalog_data.partner_id}, {"_id": 0, "name": 1})
    if not partner:
        raise HTTPException(status_code=400, detail="Partner not found")
    
    catalog_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    catalog_doc = {"id": catalog_id, **catalog_data.model_dump(), "created_at": now, "updated_at": now}
    await db.catalogs.insert_one(catalog_doc)
    
    return CatalogResponse(**serialize_doc(catalog_doc), partner_name=partner["name"], phonograms_count=0, phonograms_with_isrc=0, phonograms_without_isrc=0, artists=[], conflicts=[])

@api_router.put("/catalogs/{catalog_id}", response_model=CatalogResponse)
async def update_catalog(catalog_id: str, update_data: CatalogUpdate, current_user: dict = Depends(get_current_user)):
    catalog = await db.catalogs.find_one({"id": catalog_id})
    if not catalog:
        raise HTTPException(status_code=404, detail="Catalog not found")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.catalogs.update_one({"id": catalog_id}, {"$set": update_dict})
    
    updated = await db.catalogs.find_one({"id": catalog_id}, {"_id": 0})
    partner = await db.partners.find_one({"id": updated["partner_id"]}, {"_id": 0, "name": 1})
    return CatalogResponse(**updated, partner_name=partner["name"] if partner else "Unknown", phonograms_count=0, phonograms_with_isrc=0, phonograms_without_isrc=0, artists=[], conflicts=[])

@api_router.delete("/catalogs/{catalog_id}")
async def delete_catalog(catalog_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.catalogs.delete_one({"id": catalog_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Catalog not found")
    return {"message": "Catalog deleted"}

# ==================== PHONOGRAMS ====================

@api_router.get("/phonograms")
async def get_phonograms(
    skip: int = 0, limit: int = 50,
    catalog_id: Optional[str] = None, partner_id: Optional[str] = None,
    artist_id: Optional[str] = None, without_isrc: bool = False,
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    
    if catalog_id:
        query["catalog_id"] = catalog_id
    elif partner_id:
        catalog_ids = [c["id"] for c in await db.catalogs.find({"partner_id": partner_id}, {"_id": 0, "id": 1}).to_list(100)]
        query["catalog_id"] = {"$in": catalog_ids}
    
    if artist_id:
        query["artist_id"] = artist_id
    
    if without_isrc:
        query["$or"] = [{"isrc": ""}, {"isrc": None}, {"isrc": {"$exists": False}}]
    
    if search:
        sr = {"$regex": search, "$options": "i"}
        query["$or"] = [{"title": sr}, {"artist_name": sr}, {"isrc": sr}]
    
    total = await db.phonograms.count_documents(query)
    phonograms = await db.phonograms.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    
    # Batch fetch catalogs for all phonograms
    catalog_ids = list(set(p["catalog_id"] for p in phonograms))
    catalogs_list = await db.catalogs.find({"id": {"$in": catalog_ids}}, {"_id": 0, "id": 1, "name": 1, "partner_id": 1}).to_list(500)
    catalogs_dict = {c["id"]: c for c in catalogs_list}
    
    # Batch fetch partners
    partner_ids = list(set(c["partner_id"] for c in catalogs_list))
    partners_list = await db.partners.find({"id": {"$in": partner_ids}}, {"_id": 0, "id": 1, "name": 1}).to_list(500)
    partners_dict = {p["id"]: p["name"] for p in partners_list}
    
    result = []
    for p in phonograms:
        catalog = catalogs_dict.get(p["catalog_id"], {})
        result.append({
            **p,
            "catalog_name": catalog.get("name", "Unknown"),
            "partner_name": partners_dict.get(catalog.get("partner_id", ""), "Unknown"),
            "partner_id": catalog.get("partner_id", ""),
            "has_valid_isrc": bool(p.get("isrc"))
        })
    
    return {"items": result, "total": total, "skip": skip, "limit": limit}

@api_router.get("/phonograms/{phonogram_id}", response_model=PhonogramResponse)
async def get_phonogram(phonogram_id: str, current_user: dict = Depends(get_current_user)):
    phonogram = await db.phonograms.find_one({"id": phonogram_id}, {"_id": 0})
    if not phonogram:
        raise HTTPException(status_code=404, detail="Phonogram not found")
    
    catalog = await db.catalogs.find_one({"id": phonogram["catalog_id"]}, {"_id": 0})
    partner_name, partner_id = "", ""
    if catalog:
        partner = await db.partners.find_one({"id": catalog["partner_id"]}, {"_id": 0, "name": 1})
        partner_name = partner["name"] if partner else "Unknown"
        partner_id = catalog["partner_id"]
    
    return PhonogramResponse(**phonogram, catalog_name=catalog["name"] if catalog else "Unknown", partner_name=partner_name, partner_id=partner_id, has_valid_isrc=bool(phonogram.get("isrc")))

@api_router.post("/phonograms", response_model=PhonogramResponse, status_code=201)
async def create_phonogram(phonogram_data: PhonogramCreate, current_user: dict = Depends(get_current_user)):
    catalog = await db.catalogs.find_one({"id": phonogram_data.catalog_id}, {"_id": 0})
    if not catalog:
        raise HTTPException(status_code=400, detail="Catalog not found")
    
    # Validate ISRC if provided
    if phonogram_data.isrc:
        isrc = phonogram_data.isrc.upper().strip()
        existing = await db.phonograms.find_one({"isrc": isrc}, {"_id": 0})
        if existing:
            cat = await db.catalogs.find_one({"id": existing["catalog_id"]}, {"_id": 0, "name": 1, "partner_id": 1})
            partner = await db.partners.find_one({"id": cat["partner_id"]}, {"_id": 0, "name": 1}) if cat else None
            raise HTTPException(
                status_code=400,
                detail={
                    "error": "ISRC_DUPLICATE",
                    "message": f"El código ISRC {isrc} ya se encuentra registrado",
                    "existing_record": {
                        "id": existing["id"],
                        "title": existing["title"],
                        "artist_name": existing.get("artist_name", ""),
                        "catalog_name": cat["name"] if cat else "",
                        "partner_name": partner["name"] if partner else "",
                        "created_at": existing["created_at"]
                    }
                }
            )
    
    phonogram_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    phonogram_doc = {
        "id": phonogram_id,
        **phonogram_data.model_dump(),
        "isrc": phonogram_data.isrc.upper().strip() if phonogram_data.isrc else "",
        "created_at": now,
        "updated_at": now
    }
    
    await db.phonograms.insert_one(phonogram_doc)
    
    partner = await db.partners.find_one({"id": catalog["partner_id"]}, {"_id": 0, "name": 1})
    
    return PhonogramResponse(
        **serialize_doc(phonogram_doc),
        catalog_name=catalog["name"],
        partner_name=partner["name"] if partner else "Unknown",
        partner_id=catalog["partner_id"],
        has_valid_isrc=bool(phonogram_data.isrc)
    )

@api_router.put("/phonograms/{phonogram_id}", response_model=PhonogramResponse)
async def update_phonogram(phonogram_id: str, update_data: PhonogramUpdate, current_user: dict = Depends(get_current_user)):
    phonogram = await db.phonograms.find_one({"id": phonogram_id})
    if not phonogram:
        raise HTTPException(status_code=404, detail="Phonogram not found")
    
    # Validate ISRC if being updated
    if update_data.isrc is not None and update_data.isrc:
        isrc = update_data.isrc.upper().strip()
        existing = await db.phonograms.find_one({"isrc": isrc, "id": {"$ne": phonogram_id}}, {"_id": 0})
        if existing:
            cat = await db.catalogs.find_one({"id": existing["catalog_id"]}, {"_id": 0, "name": 1, "partner_id": 1})
            partner = await db.partners.find_one({"id": cat["partner_id"]}, {"_id": 0, "name": 1}) if cat else None
            raise HTTPException(
                status_code=400,
                detail={
                    "error": "ISRC_DUPLICATE",
                    "message": f"El código ISRC {isrc} ya se encuentra registrado",
                    "existing_record": {
                        "id": existing["id"],
                        "title": existing["title"],
                        "artist_name": existing.get("artist_name", ""),
                        "catalog_name": cat["name"] if cat else "",
                        "partner_name": partner["name"] if partner else "",
                        "created_at": existing["created_at"]
                    }
                }
            )
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    if "isrc" in update_dict:
        update_dict["isrc"] = update_dict["isrc"].upper().strip()
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.phonograms.update_one({"id": phonogram_id}, {"$set": update_dict})
    
    updated = await db.phonograms.find_one({"id": phonogram_id}, {"_id": 0})
    catalog = await db.catalogs.find_one({"id": updated["catalog_id"]}, {"_id": 0})
    partner_name, partner_id = "", ""
    if catalog:
        partner = await db.partners.find_one({"id": catalog["partner_id"]}, {"_id": 0, "name": 1})
        partner_name = partner["name"] if partner else "Unknown"
        partner_id = catalog["partner_id"]
    
    return PhonogramResponse(**updated, catalog_name=catalog["name"] if catalog else "Unknown", partner_name=partner_name, partner_id=partner_id, has_valid_isrc=bool(updated.get("isrc")))

@api_router.delete("/phonograms/{phonogram_id}")
async def delete_phonogram(phonogram_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.phonograms.delete_one({"id": phonogram_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Phonogram not found")
    return {"message": "Phonogram deleted"}

# ==================== REPORTS ====================

@api_router.get("/reports/quarterly", response_model=List[QuarterlyReport])
async def generate_quarterly_report(year: int = Query(...), quarter: int = Query(..., ge=1, le=4), current_user: dict = Depends(get_current_user)):
    reports = await _get_quarterly_data(year, quarter)
    return [QuarterlyReport(
        year=year, quarter=quarter,
        partner_id=r["partner_id"], partner_name=r["partner_name"], ruc=r["ruc"],
        bank_details=BankDetails(**r.get("bank_details", {})),
        phonograms_count=r["phonograms_count"], total_amount=r["total_amount"],
        phonograms=r["phonograms"][:50]
    ) for r in reports]

@api_router.get("/reports/export")
async def export_report(year: int = Query(...), quarter: int = Query(..., ge=1, le=4), format: str = Query("csv"), current_user: dict = Depends(get_current_user)):
    reports = await generate_quarterly_report(year, quarter, current_user)
    
    if format == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Socio", "RUC", "Banco", "Cuenta", "Fonogramas", "Monto Total"])
        
        for r in reports:
            writer.writerow([r.partner_name, r.ruc, r.bank_details.bank_name, r.bank_details.account_number, r.phonograms_count, f"${r.total_amount:.2f}"])
        
        return {"format": "csv", "data": output.getvalue(), "filename": f"reporte_Q{quarter}_{year}.csv"}
    
    return {"format": "json", "data": [r.model_dump() for r in reports], "filename": f"reporte_Q{quarter}_{year}.json"}

# ==================== IMPORT ====================

@api_router.post("/import/excel", response_model=ImportResult)
async def import_excel(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    result = ImportResult(success=True)
    
    try:
        content = await file.read()
        
        if file.filename.endswith('.csv'):
            text_content = content.decode('utf-8')
            reader = csv.DictReader(io.StringIO(text_content))
            rows = list(reader)
        elif file.filename.endswith(('.xlsx', '.xls')):
            import openpyxl
            wb = openpyxl.load_workbook(io.BytesIO(content))
            ws = wb.active
            headers = [cell.value for cell in ws[1]]
            rows = [dict(zip(headers, row)) for row in ws.iter_rows(min_row=2, values_only=True)]
        else:
            raise HTTPException(status_code=400, detail="Unsupported file format")
        
        header_mapping = {
            'socio': 'partner_name', 'partner': 'partner_name', 'empresa': 'partner_name',
            'ruc': 'ruc', 'catalogo': 'catalog_name', 'catalog': 'catalog_name',
            'artista': 'artist_name', 'artist': 'artist_name',
            'titulo': 'title', 'title': 'title', 'tema': 'title', 'cancion': 'title',
            'isrc': 'isrc', 'genero': 'genre', 'genre': 'genre',
            'duracion': 'duration', 'duration': 'duration',
            'tipo_persona': 'person_type', 'person_type': 'person_type'
        }
        
        now = datetime.now(timezone.utc).isoformat()
        partners_cache, artists_cache, catalogs_cache = {}, {}, {}
        
        for row_num, row in enumerate(rows, start=2):
            try:
                normalized_row = {}
                for key, value in row.items():
                    if key is None:
                        continue
                    norm_key = header_mapping.get(key.lower().strip(), key.lower().strip())
                    normalized_row[norm_key] = str(value).strip() if value else ""
                
                if not any(normalized_row.values()):
                    continue
                
                partner_name = normalized_row.get('partner_name', '').strip()
                catalog_name = normalized_row.get('catalog_name', '').strip()
                artist_name = normalized_row.get('artist_name', '').strip()
                title = normalized_row.get('title', '').strip()
                isrc = normalized_row.get('isrc', '').strip().upper()
                ruc = normalized_row.get('ruc', '').strip()
                genre = normalized_row.get('genre', '').strip()
                duration = normalized_row.get('duration', '').strip()
                person_type = normalized_row.get('person_type', 'juridica').strip().lower()
                
                partner_id = None
                if partner_name:
                    cache_key = normalize_name(partner_name)
                    if cache_key in partners_cache:
                        partner_id = partners_cache[cache_key]
                    else:
                        existing = await db.partners.find_one({"name": {"$regex": f"^{partner_name}$", "$options": "i"}}, {"_id": 0, "id": 1})
                        if existing:
                            partner_id = existing["id"]
                            result.partners_updated += 1
                        else:
                            partner_id = str(uuid.uuid4())
                            await db.partners.insert_one({
                                "id": partner_id, "name": partner_name, "ruc": ruc or "",
                                "email": "", "phone": "", "address": "",
                                "person_type": person_type if person_type in ["fisica", "juridica"] else "juridica",
                                "bank_details": {"bank_name": "", "account_type": "", "account_number": "", "swift_code": ""},
                                "documents": [], "status": "active", "payment_status": "active",
                                "created_at": now, "updated_at": now
                            })
                            result.partners_created += 1
                        partners_cache[cache_key] = partner_id
                
                artist_id = None
                if artist_name:
                    cache_key = normalize_name(artist_name)
                    if cache_key in artists_cache:
                        artist_id = artists_cache[cache_key]
                    else:
                        existing = await db.artists.find_one({"name": {"$regex": f"^{artist_name}$", "$options": "i"}}, {"_id": 0, "id": 1})
                        if existing:
                            artist_id = existing["id"]
                            result.artists_updated += 1
                        else:
                            artist_id = str(uuid.uuid4())
                            await db.artists.insert_one({
                                "id": artist_id, "name": artist_name, "biography": "", "country": "",
                                "genres": [genre] if genre else [], "status": "active",
                                "created_at": now, "updated_at": now
                            })
                            result.artists_created += 1
                        artists_cache[cache_key] = artist_id
                
                catalog_id = None
                if catalog_name and partner_id:
                    cache_key = f"{normalize_name(catalog_name)}_{partner_id}"
                    if cache_key in catalogs_cache:
                        catalog_id = catalogs_cache[cache_key]
                    else:
                        existing = await db.catalogs.find_one({"name": {"$regex": f"^{catalog_name}$", "$options": "i"}, "partner_id": partner_id}, {"_id": 0, "id": 1})
                        if existing:
                            catalog_id = existing["id"]
                            result.catalogs_updated += 1
                        else:
                            catalog_id = str(uuid.uuid4())
                            await db.catalogs.insert_one({
                                "id": catalog_id, "name": catalog_name, "partner_id": partner_id,
                                "description": "", "status": "active",
                                "created_at": now, "updated_at": now
                            })
                            result.catalogs_created += 1
                        catalogs_cache[cache_key] = catalog_id
                
                if title and artist_id and catalog_id:
                    existing = None
                    if isrc:
                        existing = await db.phonograms.find_one({"isrc": isrc}, {"_id": 0, "id": 1})
                    if not existing:
                        existing = await db.phonograms.find_one({"title": {"$regex": f"^{title}$", "$options": "i"}, "artist_id": artist_id}, {"_id": 0, "id": 1})
                    
                    if existing:
                        await db.phonograms.update_one({"id": existing["id"]}, {"$set": {
                            "isrc": isrc or existing.get("isrc", ""),
                            "catalog_id": catalog_id, "genre": genre, "duration": duration, "updated_at": now
                        }})
                        result.phonograms_updated += 1
                    else:
                        await db.phonograms.insert_one({
                            "id": str(uuid.uuid4()), "title": title, "artist_id": artist_id, "artist_name": artist_name,
                            "isrc": isrc, "catalog_id": catalog_id, "duration": duration, "release_date": "",
                            "genre": genre, "status": "active", "royalty_rate": 1.0,
                            "declared_in_produce": False, "declaration_date": None,
                            "created_at": now, "updated_at": now
                        })
                        result.phonograms_created += 1
                
            except Exception as e:
                result.errors.append(f"Fila {row_num}: {str(e)}")
        
    except Exception as e:
        result.success = False
        result.errors.append(f"Error general: {str(e)}")
    
    return result

@api_router.get("/import/template")
async def get_import_template(current_user: dict = Depends(get_current_user)):
    template = "Socio,RUC,Tipo_Persona,Catalogo,Artista,Titulo,ISRC,Genero,Duracion\n"
    template += "Sony Music,RUC-123456,Juridica,Catálogo Pop 2024,Artista Ejemplo,Canción Demo,USRC17607839,Pop,3:45\n"
    return {"template": template, "filename": "template_importacion.csv"}

# ==================== VALIDATION ====================

@api_router.get("/validation/isrc")
async def validate_isrc_fields(current_user: dict = Depends(get_current_user)):
    phonograms = await db.phonograms.find({"$or": [{"isrc": ""}, {"isrc": None}]}, {"_id": 0}).limit(1000).to_list(1000)
    
    # Batch fetch catalogs
    catalog_ids = list(set(p["catalog_id"] for p in phonograms))
    catalogs_list = await db.catalogs.find({"id": {"$in": catalog_ids}}, {"_id": 0, "id": 1, "name": 1, "partner_id": 1}).to_list(500)
    catalogs_dict = {c["id"]: c for c in catalogs_list}
    
    # Batch fetch partners
    partner_ids = list(set(c["partner_id"] for c in catalogs_list))
    partners_list = await db.partners.find({"id": {"$in": partner_ids}}, {"_id": 0, "id": 1, "name": 1}).to_list(500)
    partners_dict = {p["id"]: p["name"] for p in partners_list}
    
    result = []
    for p in phonograms:
        catalog = catalogs_dict.get(p["catalog_id"], {})
        result.append({
            **p,
            "catalog_name": catalog.get("name", "Unknown"),
            "partner_name": partners_dict.get(catalog.get("partner_id", ""), "Unknown"),
            "validation_error": "ISRC field is empty"
        })
    
    return result

# ==================== REPORT TEMPLATES ====================

@api_router.get("/report-templates")
async def get_report_templates(current_user: dict = Depends(get_current_user)):
    templates = await db.report_templates.find({}, {"_id": 0}).to_list(100)
    return templates

@api_router.get("/report-templates/{template_id}")
async def get_report_template(template_id: str, current_user: dict = Depends(get_current_user)):
    template = await db.report_templates.find_one({"id": template_id}, {"_id": 0})
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template

@api_router.post("/report-templates", status_code=201)
async def create_report_template(data: ReportTemplateCreate, current_user: dict = Depends(get_current_user)):
    template_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    doc = {"id": template_id, **data.model_dump(), "created_at": now, "updated_at": now}
    await db.report_templates.insert_one(doc)
    del doc["_id"]
    return doc

@api_router.put("/report-templates/{template_id}")
async def update_report_template(template_id: str, data: ReportTemplateUpdate, current_user: dict = Depends(get_current_user)):
    existing = await db.report_templates.find_one({"id": template_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Template not found")
    update_dict = {k: v for k, v in data.model_dump().items() if v is not None}
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.report_templates.update_one({"id": template_id}, {"$set": update_dict})
    updated = await db.report_templates.find_one({"id": template_id}, {"_id": 0})
    return updated

@api_router.delete("/report-templates/{template_id}")
async def delete_report_template(template_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.report_templates.delete_one({"id": template_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Template not found")
    return {"message": "Template deleted"}

# ==================== PDF GENERATION ====================

class ProducePDF(FPDF):
    def __init__(self, orientation='P', header_title='PRODUCE - Reporte', header_subtitle='Sociedad Panameña de Productores Fonograficos', footer_text='Generado por PRODUCE Panama'):
        super().__init__(orientation=orientation)
        self.header_title = header_title
        self.header_subtitle = header_subtitle
        self.footer_text = footer_text

    def header(self):
        self.set_font('Helvetica', 'B', 16)
        self.set_text_color(20, 40, 80)
        self.cell(0, 10, self.header_title, new_x="LMARGIN", new_y="NEXT", align='C')
        self.set_font('Helvetica', '', 10)
        self.set_text_color(100, 100, 100)
        self.cell(0, 6, self.header_subtitle, new_x="LMARGIN", new_y="NEXT", align='C')
        self.ln(8)
        self.set_draw_color(59, 130, 246)
        self.set_line_width(0.5)
        self.line(10, self.get_y(), self.w - 10, self.get_y())
        self.ln(5)

    def footer(self):
        self.set_y(-15)
        self.set_font('Helvetica', 'I', 8)
        self.set_text_color(128, 128, 128)
        self.cell(0, 10, f'{self.footer_text} | Pagina {self.page_no()}/{{nb}}', align='C')

@api_router.get("/reports/export-pdf")
async def export_report_pdf(
    year: int = Query(...),
    quarter: int = Query(..., ge=1, le=4),
    template_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    # Get template config
    header_title = "PRODUCE - Reporte Cuatrimestral"
    header_subtitle = "Sociedad Panameña de Productores Fonograficos"
    footer_text = "Generado por PRODUCE Panama"
    orientation = "P"
    enabled_sections = {"header", "summary", "partner_table", "rankings", "footer"}
    section_configs = {}

    if template_id:
        template = await db.report_templates.find_one({"id": template_id}, {"_id": 0})
        if template:
            orientation = template.get("page_orientation", "P")
            for section in template.get("sections", []):
                if section.get("enabled"):
                    enabled_sections.add(section["key"])
                    section_configs[section["key"]] = section.get("config", {})
                else:
                    enabled_sections.discard(section["key"])
            hdr = section_configs.get("header", {})
            header_title = hdr.get("title", header_title)
            header_subtitle = hdr.get("subtitle", header_subtitle)
            ftr = section_configs.get("footer", {})
            footer_text = ftr.get("text", footer_text)

    # Get report data
    reports = await _get_quarterly_data(year, quarter)

    quarter_labels = {1: "Q1 (Ene-Abr)", 2: "Q2 (May-Ago)", 3: "Q3 (Sep-Dic)"}

    pdf = ProducePDF(orientation=orientation, header_title=header_title, header_subtitle=header_subtitle, footer_text=footer_text)
    pdf.alias_nb_pages()
    pdf.add_page()
    pdf.set_auto_page_break(auto=True, margin=20)

    # Period info
    pdf.set_font('Helvetica', 'B', 12)
    pdf.set_text_color(20, 40, 80)
    pdf.cell(0, 8, f'Periodo: {quarter_labels.get(quarter, f"Q{quarter}")} {year}', new_x="LMARGIN", new_y="NEXT")
    pdf.set_font('Helvetica', '', 9)
    pdf.set_text_color(100, 100, 100)
    pdf.cell(0, 5, f'Fecha de generacion: {datetime.now(timezone.utc).strftime("%d/%m/%Y %H:%M")}', new_x="LMARGIN", new_y="NEXT")
    pdf.ln(5)

    # Summary section
    if "summary" in enabled_sections:
        total_amount = sum(r["total_amount"] for r in reports)
        total_phonograms = sum(r["phonograms_count"] for r in reports)
        pdf.set_font('Helvetica', 'B', 11)
        pdf.set_fill_color(240, 245, 255)
        pdf.set_text_color(20, 40, 80)
        pdf.cell(0, 8, 'Resumen General', new_x="LMARGIN", new_y="NEXT", fill=True)
        pdf.set_font('Helvetica', '', 10)
        pdf.set_text_color(50, 50, 50)
        pdf.cell(0, 7, f'  Socios con fonogramas: {len(reports)}', new_x="LMARGIN", new_y="NEXT")
        pdf.cell(0, 7, f'  Total fonogramas con ISRC: {total_phonograms}', new_x="LMARGIN", new_y="NEXT")
        pdf.cell(0, 7, f'  Monto total: ${total_amount:,.2f}', new_x="LMARGIN", new_y="NEXT")
        pdf.ln(5)

    # Partner table
    if "partner_table" in enabled_sections and reports:
        pdf.set_font('Helvetica', 'B', 11)
        pdf.set_fill_color(240, 245, 255)
        pdf.set_text_color(20, 40, 80)
        pdf.cell(0, 8, 'Detalle por Socio', new_x="LMARGIN", new_y="NEXT", fill=True)
        pdf.ln(2)

        # Table header
        col_widths = [55, 30, 35, 30, 25, 25] if orientation == "P" else [70, 40, 50, 40, 30, 30]
        headers = ['Socio', 'RUC', 'Banco', 'Cuenta', 'Temas', 'Monto']
        pdf.set_font('Helvetica', 'B', 8)
        pdf.set_fill_color(59, 130, 246)
        pdf.set_text_color(255, 255, 255)
        for i, h in enumerate(headers):
            pdf.cell(col_widths[i], 7, h, border=1, fill=True, align='C')
        pdf.ln()

        # Table rows
        pdf.set_font('Helvetica', '', 8)
        pdf.set_text_color(50, 50, 50)
        for idx, r in enumerate(reports):
            fill = idx % 2 == 0
            if fill:
                pdf.set_fill_color(248, 250, 252)
            bank_name = r.get("bank_details", {}).get("bank_name", "-") or "-"
            account = r.get("bank_details", {}).get("account_number", "-") or "-"
            row_data = [
                r["partner_name"][:25],
                r["ruc"][:15],
                bank_name[:18],
                account[:15],
                str(r["phonograms_count"]),
                f'${r["total_amount"]:,.2f}'
            ]
            for i, val in enumerate(row_data):
                pdf.cell(col_widths[i], 6, val, border=1, fill=fill, align='C' if i >= 4 else 'L')
            pdf.ln()
        pdf.ln(5)

    # Rankings
    if "rankings" in enabled_sections:
        top_n = section_configs.get("rankings", {}).get("show_top", 10)
        sorted_reports = sorted(reports, key=lambda x: x["phonograms_count"], reverse=True)[:top_n]
        if sorted_reports:
            pdf.set_font('Helvetica', 'B', 11)
            pdf.set_fill_color(240, 245, 255)
            pdf.set_text_color(20, 40, 80)
            pdf.cell(0, 8, f'Top {top_n} Socios por Fonogramas', new_x="LMARGIN", new_y="NEXT", fill=True)
            pdf.ln(2)
            pdf.set_font('Helvetica', '', 9)
            pdf.set_text_color(50, 50, 50)
            for i, r in enumerate(sorted_reports):
                pdf.cell(0, 6, f'  {i+1}. {r["partner_name"]} - {r["phonograms_count"]} fonogramas (${r["total_amount"]:,.2f})', new_x="LMARGIN", new_y="NEXT")

    # Output PDF
    buffer = io.BytesIO()
    pdf.output(buffer)
    buffer.seek(0)

    filename = f"reporte_Q{quarter}_{year}.pdf"
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

async def _get_quarterly_data(year: int, quarter: int) -> list:
    # Use aggregation pipeline to avoid N+1 queries
    # Step 1: Get phonograms with ISRC, grouped by catalog_id
    phono_pipeline = [
        {"$match": {"isrc": {"$ne": "", "$exists": True}}},
        {"$group": {
            "_id": "$catalog_id",
            "count": {"$sum": 1},
            "total_amount": {"$sum": {"$ifNull": ["$royalty_rate", 1.0]}},
            "phonograms": {"$push": {"id": "$id", "title": "$title", "artist_name": "$artist_name", "isrc": "$isrc", "royalty_rate": "$royalty_rate"}}
        }}
    ]
    phono_by_catalog = {r["_id"]: r for r in await db.phonograms.aggregate(phono_pipeline).to_list(10000)}
    
    if not phono_by_catalog:
        return []
    
    # Step 2: Get catalogs for those catalog_ids
    catalog_ids = list(phono_by_catalog.keys())
    catalogs = await db.catalogs.find({"id": {"$in": catalog_ids}}, {"_id": 0, "id": 1, "partner_id": 1}).to_list(10000)
    
    # Group catalogs by partner_id
    partner_catalogs = {}
    for c in catalogs:
        pid = c["partner_id"]
        if pid not in partner_catalogs:
            partner_catalogs[pid] = []
        partner_catalogs[pid].append(c["id"])
    
    # Step 3: Batch fetch active partners
    partners = await db.partners.find({"status": "active", "id": {"$in": list(partner_catalogs.keys())}}, {"_id": 0}).to_list(1000)
    
    reports = []
    for partner in partners:
        cat_ids = partner_catalogs.get(partner["id"], [])
        total_count = 0
        total_amount = 0.0
        all_phonograms = []
        for cid in cat_ids:
            data = phono_by_catalog.get(cid)
            if data:
                total_count += data["count"]
                total_amount += data["total_amount"]
                all_phonograms.extend(data["phonograms"][:50])
        
        if total_count > 0:
            reports.append({
                "partner_id": partner["id"], "partner_name": partner["name"], "ruc": partner.get("ruc", ""),
                "bank_details": partner.get("bank_details", {}),
                "phonograms_count": total_count, "total_amount": total_amount,
                "phonograms": all_phonograms[:50]
            })
    
    return sorted(reports, key=lambda x: x["total_amount"], reverse=True)

# ==================== OBJECT STORAGE ====================

STORAGE_URL = os.environ.get("STORAGE_URL", "https://integrations.emergentagent.com/objstore/api/v1/storage")
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = "produce-panama"
_storage_key = None

def init_storage():
    global _storage_key
    if _storage_key:
        return _storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
    resp.raise_for_status()
    _storage_key = resp.json()["storage_key"]
    return _storage_key

def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path: str):
    key = init_storage()
    resp = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key}, timeout=60)
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

@api_router.post("/upload")
async def upload_file(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    ext = file.filename.split(".")[-1] if "." in file.filename else "bin"
    path = f"{APP_NAME}/uploads/{uuid.uuid4()}.{ext}"
    data = await file.read()
    result = put_object(path, data, file.content_type or "application/octet-stream")
    file_record = {
        "id": str(uuid.uuid4()), "storage_path": result["path"],
        "original_filename": file.filename, "content_type": file.content_type,
        "size": result.get("size", len(data)), "is_deleted": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.files.insert_one(file_record)
    del file_record["_id"]
    return file_record

@api_router.get("/files/{path:path}")
async def download_file(path: str, auth: str = Query(None), authorization: str = Header(None)):
    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    data, content_type = get_object(path)
    return Response(content=data, media_type=record.get("content_type", content_type))

# ==================== IMPORT MODES ====================

@api_router.post("/import/socios")
async def import_socios(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Import partners and catalogs from CSV/Excel (SOCIOS format)"""
    result = {"success": True, "partners_created": 0, "partners_updated": 0, "catalogs_created": 0, "errors": []}
    try:
        content = await file.read()
        rows = []
        if file.filename.endswith('.csv'):
            text = content.decode('utf-8-sig')
            # Detect delimiter
            first_line = text.split('\n')[0]
            delimiter = ';' if ';' in first_line else ','
            reader = csv.reader(io.StringIO(text), delimiter=delimiter)
            headers_raw = next(reader)
            for row in reader:
                if row and row[0].strip():
                    rows.append(dict(zip(headers_raw, row)))
        else:
            import openpyxl
            wb = openpyxl.load_workbook(io.BytesIO(content))
            ws = wb.active
            headers_raw = [str(c.value).strip() if c.value else f"col{i}" for i, c in enumerate(ws[1])]
            for row in ws.iter_rows(min_row=2, values_only=True):
                if row and row[0]:
                    rows.append(dict(zip(headers_raw, [str(v).strip() if v else '' for v in row])))

        now = datetime.now(timezone.utc).isoformat()
        for i, row in enumerate(rows):
            try:
                # Get partner name from first column
                vals = list(row.values())
                partner_name = vals[0].strip() if vals else ''
                catalog_name = vals[1].strip() if len(vals) > 1 else ''
                if not partner_name:
                    continue

                # Check if partner exists
                existing = await db.partners.find_one({"name": {"$regex": f"^{re.escape(partner_name)}$", "$options": "i"}}, {"_id": 0, "id": 1})
                if existing:
                    partner_id = existing["id"]
                    result["partners_updated"] += 1
                else:
                    partner_id = str(uuid.uuid4())
                    await db.partners.insert_one({
                        "id": partner_id, "name": partner_name, "ruc": "", "email": "", "phone": "",
                        "address": "", "person_type": "juridica", "status": "active", "payment_status": "active",
                        "bank_details": {"bank_name": "", "account_type": "", "account_number": "", "swift_code": ""},
                        "documents": [], "created_at": now, "updated_at": now
                    })
                    result["partners_created"] += 1

                if catalog_name:
                    cat_clean = re.sub(r'\.xlsx?$', '', catalog_name, flags=re.IGNORECASE).strip()
                    existing_cat = await db.catalogs.find_one({"partner_id": partner_id, "name": {"$regex": f"^{re.escape(cat_clean)}$", "$options": "i"}}, {"_id": 0})
                    if not existing_cat:
                        await db.catalogs.insert_one({
                            "id": str(uuid.uuid4()), "name": cat_clean, "partner_id": partner_id,
                            "description": "", "status": "active", "created_at": now, "updated_at": now
                        })
                        result["catalogs_created"] += 1
            except Exception as e:
                result["errors"].append(f"Fila {i+2}: {str(e)}")

    except Exception as e:
        result["success"] = False
        result["errors"].append(f"Error: {str(e)}")
    return result

@api_router.post("/import/temas")
async def import_temas(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Import phonograms from Excel (TEMAS format: TEMA, INTERPRETE, PRODUCTOR, FECHA, ..., ISRC, COMPAÑIAS)"""
    result = {"success": True, "phonograms_created": 0, "phonograms_updated": 0, "artists_created": 0, "errors": []}
    try:
        content = await file.read()
        import openpyxl
        wb = openpyxl.load_workbook(io.BytesIO(content), read_only=True)
        ws = wb.active

        # Find header row
        header_row_idx = 1
        for row in ws.iter_rows(min_row=1, max_row=5, values_only=True):
            vals = [str(v).upper().strip() if v else '' for v in row]
            if 'TEMA' in vals or 'TITULO' in vals:
                break
            header_row_idx += 1

        headers = []
        for cell_val in list(ws.iter_rows(min_row=header_row_idx, max_row=header_row_idx, values_only=True))[0]:
            headers.append(str(cell_val).upper().strip() if cell_val else '')

        # Map columns
        col_map = {}
        for i, h in enumerate(headers):
            if h in ('TEMA', 'TITULO', 'TITLE'):
                col_map['title'] = i
            elif h in ('INTERPRETE', 'ARTISTA', 'ARTIST'):
                col_map['artist'] = i
            elif h in ('PRODUCTOR MU', 'PRODUCTOR', 'PRODUCER'):
                col_map['producer'] = i
            elif h in ('ISRC',):
                col_map['isrc'] = i
            elif h in ('COMPAÑIAS', 'COMPAÑIA', 'COMPANY', 'SOCIO'):
                col_map['company'] = i
            elif h in ('ALBUM', 'ÁLBUM'):
                col_map['album'] = i
            elif h in ('FECHA', 'DATE'):
                col_map['date'] = i
            elif h in ('VIDEO',):
                col_map['video'] = i
            elif h in ('AUDIO',):
                col_map['audio'] = i

        now = datetime.now(timezone.utc).isoformat()
        partners_cache = {}
        artists_cache = {}
        catalogs_cache = {}

        for row in ws.iter_rows(min_row=header_row_idx + 1, values_only=True):
            try:
                title = str(row[col_map.get('title', 0)]).strip() if col_map.get('title') is not None and row[col_map['title']] else ''
                if not title or title == 'None':
                    continue

                artist_name = str(row[col_map.get('artist', 1)]).strip() if col_map.get('artist') is not None and row[col_map['artist']] else ''
                isrc = str(row[col_map.get('isrc', 8)]).strip().upper() if col_map.get('isrc') is not None and row[col_map['isrc']] else ''
                company = str(row[col_map.get('company', 9)]).strip() if col_map.get('company') is not None and row[col_map['company']] else ''
                producer = str(row[col_map.get('producer', 2)]).strip() if col_map.get('producer') is not None and row[col_map['producer']] else ''
                album = str(row[col_map.get('album', 7)]).strip() if col_map.get('album') is not None and row[col_map['album']] else ''

                if isrc == 'NONE':
                    isrc = ''

                # Find partner
                comp_norm = company.upper().strip()
                if comp_norm not in partners_cache:
                    p = await db.partners.find_one({"name": {"$regex": f"^{re.escape(company)}$", "$options": "i"}}, {"_id": 0, "id": 1})
                    partners_cache[comp_norm] = p["id"] if p else None
                partner_id = partners_cache.get(comp_norm)

                if not partner_id:
                    continue

                # Get catalog
                if partner_id not in catalogs_cache:
                    cat = await db.catalogs.find_one({"partner_id": partner_id}, {"_id": 0, "id": 1})
                    catalogs_cache[partner_id] = cat["id"] if cat else None
                catalog_id = catalogs_cache.get(partner_id)
                if not catalog_id:
                    continue

                # Find/create artist
                artist_id = ''
                if artist_name:
                    art_norm = artist_name.upper().strip()
                    if art_norm not in artists_cache:
                        a = await db.artists.find_one({"name": {"$regex": f"^{re.escape(artist_name)}$", "$options": "i"}}, {"_id": 0, "id": 1})
                        if a:
                            artists_cache[art_norm] = a["id"]
                        else:
                            new_id = str(uuid.uuid4())
                            await db.artists.insert_one({
                                "id": new_id, "name": artist_name, "biography": "", "country": "Panamá",
                                "genres": [], "status": "active", "photo_url": "", "audio_links": [], "video_links": [],
                                "created_at": now, "updated_at": now
                            })
                            artists_cache[art_norm] = new_id
                            result["artists_created"] += 1
                    artist_id = artists_cache.get(art_norm, '')

                # Check duplicate
                existing = None
                if isrc:
                    existing = await db.phonograms.find_one({"isrc": isrc, "catalog_id": catalog_id}, {"_id": 0, "id": 1})
                if not existing:
                    existing = await db.phonograms.find_one({"title": {"$regex": f"^{re.escape(title)}$", "$options": "i"}, "artist_id": artist_id, "catalog_id": catalog_id}, {"_id": 0, "id": 1})

                if existing:
                    result["phonograms_updated"] += 1
                else:
                    await db.phonograms.insert_one({
                        "id": str(uuid.uuid4()), "title": title, "artist_id": artist_id,
                        "artist_name": artist_name, "isrc": isrc, "catalog_id": catalog_id,
                        "duration": "", "release_date": "", "genre": "", "album": album,
                        "producer": producer, "has_video": False, "has_audio": False,
                        "status": "active", "royalty_rate": 1.0,
                        "declared_in_produce": bool(isrc), "declaration_date": None,
                        "created_at": now, "updated_at": now
                    })
                    result["phonograms_created"] += 1
            except Exception as e:
                result["errors"].append(str(e)[:100])
                if len(result["errors"]) > 50:
                    break

    except Exception as e:
        result["success"] = False
        result["errors"].append(f"Error: {str(e)}")
    return result

# ==================== EXPORT EXCEL ====================

@api_router.get("/export/{entity}")
async def export_entity(entity: str, format: str = Query("csv"), current_user: dict = Depends(get_current_user)):
    if entity == "partners":
        items = await db.partners.find({}, {"_id": 0}).to_list(10000)
        headers = ["Nombre", "RUC", "Tipo", "Estado", "Teléfono", "Email", "Dirección", "Banco", "Cuenta"]
        rows = []
        for p in items:
            bd = p.get("bank_details", {})
            rows.append([p["name"], p.get("ruc",""), p.get("person_type",""), p.get("status",""),
                        p.get("phone",""), p.get("email",""), p.get("address",""),
                        bd.get("bank_name",""), bd.get("account_number","")])
    elif entity == "phonograms":
        items = await db.phonograms.find({}, {"_id": 0}).to_list(50000)
        headers = ["Título", "Artista", "ISRC", "Álbum", "Productor", "Estado"]
        rows = [[p["title"], p.get("artist_name",""), p.get("isrc",""), p.get("album",""), p.get("producer",""), p.get("status","")] for p in items]
    elif entity == "artists":
        items = await db.artists.find({}, {"_id": 0}).to_list(10000)
        headers = ["Nombre", "País", "Géneros", "Estado"]
        rows = [[a["name"], a.get("country",""), ", ".join(a.get("genres",[])), a.get("status","")] for a in items]
    elif entity == "catalogs":
        items = await db.catalogs.find({}, {"_id": 0}).to_list(10000)
        headers = ["Nombre", "Estado"]
        rows = [[c["name"], c.get("status","")] for c in items]
    else:
        raise HTTPException(status_code=400, detail="Invalid entity")

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(headers)
    writer.writerows(rows)
    content = output.getvalue()

    return StreamingResponse(
        io.BytesIO(content.encode('utf-8-sig')),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={entity}_export.csv"}
    )

# ==================== CHATBOT ====================

class ChatMessage(BaseModel):
    message: str
    session_id: Optional[str] = None

@api_router.post("/chat")
async def chat_endpoint(data: ChatMessage, current_user: dict = Depends(get_current_user)):
    from emergentintegrations.llm.chat import LlmChat, UserMessage

    session_id = data.session_id or str(uuid.uuid4())

    # Get system context from DB
    partners_count = await db.partners.count_documents({})
    artists_count = await db.artists.count_documents({})
    phonograms_count = await db.phonograms.count_documents({})
    catalogs_count = await db.catalogs.count_documents({})
    phonograms_without_isrc = await db.phonograms.count_documents({"$or": [{"isrc": ""}, {"isrc": None}]})

    system_msg = f"""Eres el asistente virtual de PRODUCE (Sociedad Panameña de Productores Fonográficos).
Tu rol es ayudar a los usuarios internos con consultas sobre la base de datos y operaciones del sistema.

DATOS ACTUALES DEL SISTEMA:
- {partners_count} Socios registrados
- {artists_count} Artistas registrados
- {catalogs_count} Catálogos
- {phonograms_count} Fonogramas ({phonograms_without_isrc} sin ISRC)

Puedes ayudar con:
- Consultas sobre socios, artistas, catálogos y fonogramas
- Explicar funcionalidades del sistema (importación, reportes, validación ISRC)
- Guiar en procesos de importación de Excel
- Responder sobre el estado de datos e integridad
- Sugerir mejores prácticas para gestión de derechos fonográficos

Responde siempre en español y sé conciso pero útil."""

    # Load chat history from DB
    history = await db.chat_history.find({"session_id": session_id}, {"_id": 0}).sort("timestamp", 1).to_list(50)

    # Build history context for the system message if there's history
    history_context = ""
    if history:
        history_context = "\n\nHISTORIAL DE CONVERSACIÓN PREVIA:\n"
        for h in history[-10:]:  # Last 10 messages
            role_label = "Usuario" if h["role"] == "user" else "Asistente"
            history_context += f"{role_label}: {h['content']}\n"

    chat = LlmChat(
        api_key=os.environ.get("EMERGENT_LLM_KEY"),
        session_id=session_id,
        system_message=system_msg + history_context
    ).with_model("openai", "gpt-4o-mini")

    # If user asks about specific data, enrich context
    enriched_message = data.message
    lower_msg = data.message.lower()
    if any(kw in lower_msg for kw in ["socio", "partner", "compañia", "empresa"]):
        sample = await db.partners.find({}, {"_id": 0, "name": 1, "ruc": 1, "status": 1}).to_list(10)
        enriched_message += f"\n[Contexto: Primeros 10 socios: {[p['name'] for p in sample]}]"
    elif any(kw in lower_msg for kw in ["artista", "artist", "interprete"]):
        sample = await db.artists.find({}, {"_id": 0, "name": 1}).to_list(10)
        enriched_message += f"\n[Contexto: Primeros 10 artistas: {[a['name'] for a in sample]}]"

    user_message = UserMessage(text=enriched_message)
    response = await chat.send_message(user_message)

    # Save to chat history
    now = datetime.now(timezone.utc).isoformat()
    await db.chat_history.insert_one({"session_id": session_id, "role": "user", "content": data.message, "timestamp": now})
    await db.chat_history.insert_one({"session_id": session_id, "role": "assistant", "content": response, "timestamp": now})

    return {"response": response, "session_id": session_id}

@api_router.get("/chat/history/{session_id}")
async def get_chat_history(session_id: str, current_user: dict = Depends(get_current_user)):
    history = await db.chat_history.find({"session_id": session_id}, {"_id": 0}).sort("timestamp", 1).to_list(100)
    return history

# ==================== BRANDING ====================

@api_router.get("/branding/logo")
async def get_logo():
    try:
        data, ct = get_object("produce-panama/branding/logo.png")
        return Response(content=data, media_type="image/png")
    except:
        raise HTTPException(status_code=404, detail="Logo not found")

# ==================== HEALTH ====================

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    try:
        init_storage()
        logger.info("Object storage initialized")
    except Exception as e:
        logger.warning(f"Storage init deferred: {e}")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
