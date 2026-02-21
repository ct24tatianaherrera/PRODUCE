from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'produce-panama-secret-key-2024-secure-32bytes')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 72  # Extended for better UX

# Create the main app
app = FastAPI(title="PRODUCE Management System API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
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

# Partner (Socio) Models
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
    bank_details: BankDetails = Field(default_factory=BankDetails)
    documents: List[str] = Field(default_factory=list)
    status: str = "active"

class PartnerCreate(PartnerBase):
    pass

class PartnerUpdate(BaseModel):
    name: Optional[str] = None
    ruc: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    bank_details: Optional[BankDetails] = None
    documents: Optional[List[str]] = None
    status: Optional[str] = None

class PartnerResponse(PartnerBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    created_at: str
    updated_at: str
    catalogs_count: int = 0
    phonograms_count: int = 0

# Catalog Models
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

# Phonogram (Fonograma) Models
class PhonogramBase(BaseModel):
    title: str
    artist: str
    isrc: str = ""
    catalog_id: str
    duration: str = ""
    release_date: str = ""
    genre: str = ""
    status: str = "active"

class PhonogramCreate(PhonogramBase):
    pass

class PhonogramUpdate(BaseModel):
    title: Optional[str] = None
    artist: Optional[str] = None
    isrc: Optional[str] = None
    catalog_id: Optional[str] = None
    duration: Optional[str] = None
    release_date: Optional[str] = None
    genre: Optional[str] = None
    status: Optional[str] = None

class PhonogramResponse(PhonogramBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    created_at: str
    updated_at: str
    catalog_name: str = ""
    partner_name: str = ""
    partner_id: str = ""
    has_valid_isrc: bool = True

# Settlement (Liquidación) Models
class SettlementBase(BaseModel):
    period: str  # e.g., "2024-Q1"
    year: int
    quarter: int
    total_amount: float = 0.0
    status: str = "pending"  # pending, approved, paid
    notes: str = ""

class SettlementCreate(BaseModel):
    year: int
    quarter: int
    notes: str = ""

class SettlementItemResponse(BaseModel):
    partner_id: str
    partner_name: str
    ruc: str
    bank_details: BankDetails
    phonograms_count: int
    amount: float

class SettlementResponse(SettlementBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    created_at: str
    updated_at: str
    items: List[SettlementItemResponse] = []

# Dashboard Models
class DashboardMetrics(BaseModel):
    total_partners: int
    total_catalogs: int
    total_phonograms: int
    phonograms_without_isrc: int
    pending_settlements: int
    pending_amount: float

# Search Models
class SearchResult(BaseModel):
    type: str  # partner, catalog, phonogram
    id: str
    title: str
    subtitle: str
    extra_info: dict = {}

# ==================== HELPER FUNCTIONS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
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
    """Remove MongoDB _id and convert ObjectId to string"""
    if doc and "_id" in doc:
        del doc["_id"]
    return doc

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "name": user_data.name,
        "role": user_data.role,
        "password_hash": hash_password(user_data.password),
        "created_at": now,
        "updated_at": now
    }
    
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id, user_data.email)
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user_id,
            email=user_data.email,
            name=user_data.name,
            role=user_data.role,
            created_at=now
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["email"])
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            role=user["role"],
            created_at=user["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        name=current_user["name"],
        role=current_user["role"],
        created_at=current_user["created_at"]
    )

# ==================== DASHBOARD ENDPOINTS ====================

@api_router.get("/dashboard/metrics", response_model=DashboardMetrics)
async def get_dashboard_metrics(current_user: dict = Depends(get_current_user)):
    total_partners = await db.partners.count_documents({"status": "active"})
    total_catalogs = await db.catalogs.count_documents({"status": "active"})
    total_phonograms = await db.phonograms.count_documents({"status": "active"})
    phonograms_without_isrc = await db.phonograms.count_documents({
        "status": "active",
        "$or": [{"isrc": ""}, {"isrc": None}, {"isrc": {"$exists": False}}]
    })
    
    pending_settlements = await db.settlements.count_documents({"status": "pending"})
    
    # Calculate pending amount
    pipeline = [
        {"$match": {"status": "pending"}},
        {"$group": {"_id": None, "total": {"$sum": "$total_amount"}}}
    ]
    result = await db.settlements.aggregate(pipeline).to_list(1)
    pending_amount = result[0]["total"] if result else 0.0
    
    return DashboardMetrics(
        total_partners=total_partners,
        total_catalogs=total_catalogs,
        total_phonograms=total_phonograms,
        phonograms_without_isrc=phonograms_without_isrc,
        pending_settlements=pending_settlements,
        pending_amount=pending_amount
    )

# ==================== SEARCH ENDPOINTS ====================

@api_router.get("/search", response_model=List[SearchResult])
async def universal_search(
    q: str = Query(..., min_length=1),
    type: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    results = []
    search_regex = {"$regex": q, "$options": "i"}
    
    # Search Partners
    if not type or type == "partner":
        partners = await db.partners.find({
            "$or": [
                {"name": search_regex},
                {"ruc": search_regex},
                {"email": search_regex}
            ]
        }, {"_id": 0}).limit(10).to_list(10)
        
        for p in partners:
            results.append(SearchResult(
                type="partner",
                id=p["id"],
                title=p["name"],
                subtitle=f"RUC: {p['ruc']}",
                extra_info={"email": p.get("email", ""), "status": p.get("status", "")}
            ))
    
    # Search Catalogs
    if not type or type == "catalog":
        catalogs = await db.catalogs.find({
            "$or": [
                {"name": search_regex},
                {"description": search_regex}
            ]
        }, {"_id": 0}).limit(10).to_list(10)
        
        for c in catalogs:
            partner = await db.partners.find_one({"id": c["partner_id"]}, {"_id": 0, "name": 1})
            partner_name = partner["name"] if partner else "Unknown"
            results.append(SearchResult(
                type="catalog",
                id=c["id"],
                title=c["name"],
                subtitle=f"Socio: {partner_name}",
                extra_info={"partner_id": c["partner_id"], "status": c.get("status", "")}
            ))
    
    # Search Phonograms
    if not type or type == "phonogram":
        phonograms = await db.phonograms.find({
            "$or": [
                {"title": search_regex},
                {"artist": search_regex},
                {"isrc": search_regex}
            ]
        }, {"_id": 0}).limit(10).to_list(10)
        
        for p in phonograms:
            results.append(SearchResult(
                type="phonogram",
                id=p["id"],
                title=p["title"],
                subtitle=f"Artista: {p['artist']} | ISRC: {p.get('isrc', 'N/A')}",
                extra_info={
                    "isrc": p.get("isrc", ""),
                    "catalog_id": p["catalog_id"],
                    "has_valid_isrc": bool(p.get("isrc"))
                }
            ))
    
    return results

# ==================== PARTNERS ENDPOINTS ====================

@api_router.get("/partners", response_model=List[PartnerResponse])
async def get_partners(
    skip: int = 0,
    limit: int = 50,
    status: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if status:
        query["status"] = status
    
    partners = await db.partners.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    
    # Enrich with counts
    result = []
    for p in partners:
        catalogs_count = await db.catalogs.count_documents({"partner_id": p["id"]})
        phonograms_count = await db.phonograms.count_documents({
            "catalog_id": {"$in": [c["id"] for c in await db.catalogs.find({"partner_id": p["id"]}, {"_id": 0, "id": 1}).to_list(100)]}
        })
        result.append(PartnerResponse(
            **p,
            catalogs_count=catalogs_count,
            phonograms_count=phonograms_count
        ))
    
    return result

@api_router.get("/partners/{partner_id}", response_model=PartnerResponse)
async def get_partner(partner_id: str, current_user: dict = Depends(get_current_user)):
    partner = await db.partners.find_one({"id": partner_id}, {"_id": 0})
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")
    
    catalogs_count = await db.catalogs.count_documents({"partner_id": partner_id})
    catalog_ids = [c["id"] for c in await db.catalogs.find({"partner_id": partner_id}, {"_id": 0, "id": 1}).to_list(100)]
    phonograms_count = await db.phonograms.count_documents({"catalog_id": {"$in": catalog_ids}})
    
    return PartnerResponse(
        **partner,
        catalogs_count=catalogs_count,
        phonograms_count=phonograms_count
    )

@api_router.post("/partners", response_model=PartnerResponse, status_code=201)
async def create_partner(partner_data: PartnerCreate, current_user: dict = Depends(get_current_user)):
    partner_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    partner_doc = {
        "id": partner_id,
        **partner_data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    await db.partners.insert_one(partner_doc)
    
    return PartnerResponse(**serialize_doc(partner_doc), catalogs_count=0, phonograms_count=0)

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
    catalogs_count = await db.catalogs.count_documents({"partner_id": partner_id})
    
    return PartnerResponse(**updated, catalogs_count=catalogs_count, phonograms_count=0)

@api_router.delete("/partners/{partner_id}")
async def delete_partner(partner_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.partners.delete_one({"id": partner_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Partner not found")
    return {"message": "Partner deleted successfully"}

# ==================== CATALOGS ENDPOINTS ====================

@api_router.get("/catalogs", response_model=List[CatalogResponse])
async def get_catalogs(
    skip: int = 0,
    limit: int = 50,
    partner_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if partner_id:
        query["partner_id"] = partner_id
    
    catalogs = await db.catalogs.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    
    result = []
    for c in catalogs:
        partner = await db.partners.find_one({"id": c["partner_id"]}, {"_id": 0, "name": 1})
        phonograms_count = await db.phonograms.count_documents({"catalog_id": c["id"]})
        result.append(CatalogResponse(
            **c,
            partner_name=partner["name"] if partner else "Unknown",
            phonograms_count=phonograms_count
        ))
    
    return result

@api_router.get("/catalogs/{catalog_id}", response_model=CatalogResponse)
async def get_catalog(catalog_id: str, current_user: dict = Depends(get_current_user)):
    catalog = await db.catalogs.find_one({"id": catalog_id}, {"_id": 0})
    if not catalog:
        raise HTTPException(status_code=404, detail="Catalog not found")
    
    partner = await db.partners.find_one({"id": catalog["partner_id"]}, {"_id": 0, "name": 1})
    phonograms_count = await db.phonograms.count_documents({"catalog_id": catalog_id})
    
    return CatalogResponse(
        **catalog,
        partner_name=partner["name"] if partner else "Unknown",
        phonograms_count=phonograms_count
    )

@api_router.post("/catalogs", response_model=CatalogResponse, status_code=201)
async def create_catalog(catalog_data: CatalogCreate, current_user: dict = Depends(get_current_user)):
    # Verify partner exists
    partner = await db.partners.find_one({"id": catalog_data.partner_id}, {"_id": 0, "name": 1})
    if not partner:
        raise HTTPException(status_code=400, detail="Partner not found")
    
    catalog_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    catalog_doc = {
        "id": catalog_id,
        **catalog_data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    await db.catalogs.insert_one(catalog_doc)
    
    return CatalogResponse(
        **serialize_doc(catalog_doc),
        partner_name=partner["name"],
        phonograms_count=0
    )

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
    
    return CatalogResponse(**updated, partner_name=partner["name"] if partner else "Unknown", phonograms_count=0)

@api_router.delete("/catalogs/{catalog_id}")
async def delete_catalog(catalog_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.catalogs.delete_one({"id": catalog_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Catalog not found")
    return {"message": "Catalog deleted successfully"}

# ==================== PHONOGRAMS ENDPOINTS ====================

@api_router.get("/phonograms", response_model=List[PhonogramResponse])
async def get_phonograms(
    skip: int = 0,
    limit: int = 50,
    catalog_id: Optional[str] = None,
    partner_id: Optional[str] = None,
    without_isrc: bool = False,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    
    if catalog_id:
        query["catalog_id"] = catalog_id
    elif partner_id:
        catalog_ids = [c["id"] for c in await db.catalogs.find({"partner_id": partner_id}, {"_id": 0, "id": 1}).to_list(100)]
        query["catalog_id"] = {"$in": catalog_ids}
    
    if without_isrc:
        query["$or"] = [{"isrc": ""}, {"isrc": None}, {"isrc": {"$exists": False}}]
    
    phonograms = await db.phonograms.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    
    result = []
    for p in phonograms:
        catalog = await db.catalogs.find_one({"id": p["catalog_id"]}, {"_id": 0, "name": 1, "partner_id": 1})
        partner_name = ""
        partner_id_val = ""
        if catalog:
            partner = await db.partners.find_one({"id": catalog["partner_id"]}, {"_id": 0, "name": 1})
            partner_name = partner["name"] if partner else "Unknown"
            partner_id_val = catalog["partner_id"]
        
        result.append(PhonogramResponse(
            **p,
            catalog_name=catalog["name"] if catalog else "Unknown",
            partner_name=partner_name,
            partner_id=partner_id_val,
            has_valid_isrc=bool(p.get("isrc"))
        ))
    
    return result

@api_router.get("/phonograms/{phonogram_id}", response_model=PhonogramResponse)
async def get_phonogram(phonogram_id: str, current_user: dict = Depends(get_current_user)):
    phonogram = await db.phonograms.find_one({"id": phonogram_id}, {"_id": 0})
    if not phonogram:
        raise HTTPException(status_code=404, detail="Phonogram not found")
    
    catalog = await db.catalogs.find_one({"id": phonogram["catalog_id"]}, {"_id": 0})
    partner_name = ""
    partner_id = ""
    if catalog:
        partner = await db.partners.find_one({"id": catalog["partner_id"]}, {"_id": 0, "name": 1})
        partner_name = partner["name"] if partner else "Unknown"
        partner_id = catalog["partner_id"]
    
    return PhonogramResponse(
        **phonogram,
        catalog_name=catalog["name"] if catalog else "Unknown",
        partner_name=partner_name,
        partner_id=partner_id,
        has_valid_isrc=bool(phonogram.get("isrc"))
    )

@api_router.post("/phonograms", response_model=PhonogramResponse, status_code=201)
async def create_phonogram(phonogram_data: PhonogramCreate, current_user: dict = Depends(get_current_user)):
    # Verify catalog exists
    catalog = await db.catalogs.find_one({"id": phonogram_data.catalog_id}, {"_id": 0})
    if not catalog:
        raise HTTPException(status_code=400, detail="Catalog not found")
    
    phonogram_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    phonogram_doc = {
        "id": phonogram_id,
        **phonogram_data.model_dump(),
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
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.phonograms.update_one({"id": phonogram_id}, {"$set": update_dict})
    
    updated = await db.phonograms.find_one({"id": phonogram_id}, {"_id": 0})
    catalog = await db.catalogs.find_one({"id": updated["catalog_id"]}, {"_id": 0})
    partner_name = ""
    partner_id = ""
    if catalog:
        partner = await db.partners.find_one({"id": catalog["partner_id"]}, {"_id": 0, "name": 1})
        partner_name = partner["name"] if partner else "Unknown"
        partner_id = catalog["partner_id"]
    
    return PhonogramResponse(
        **updated,
        catalog_name=catalog["name"] if catalog else "Unknown",
        partner_name=partner_name,
        partner_id=partner_id,
        has_valid_isrc=bool(updated.get("isrc"))
    )

@api_router.delete("/phonograms/{phonogram_id}")
async def delete_phonogram(phonogram_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.phonograms.delete_one({"id": phonogram_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Phonogram not found")
    return {"message": "Phonogram deleted successfully"}

# ==================== SETTLEMENTS ENDPOINTS ====================

@api_router.get("/settlements", response_model=List[SettlementResponse])
async def get_settlements(
    skip: int = 0,
    limit: int = 20,
    status: Optional[str] = None,
    year: Optional[int] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if status:
        query["status"] = status
    if year:
        query["year"] = year
    
    settlements = await db.settlements.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return [SettlementResponse(**s) for s in settlements]

@api_router.get("/settlements/{settlement_id}", response_model=SettlementResponse)
async def get_settlement(settlement_id: str, current_user: dict = Depends(get_current_user)):
    settlement = await db.settlements.find_one({"id": settlement_id}, {"_id": 0})
    if not settlement:
        raise HTTPException(status_code=404, detail="Settlement not found")
    return SettlementResponse(**settlement)

@api_router.post("/settlements/generate", response_model=SettlementResponse, status_code=201)
async def generate_settlement(settlement_data: SettlementCreate, current_user: dict = Depends(get_current_user)):
    """Generate a quarterly settlement report"""
    settlement_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    period = f"{settlement_data.year}-Q{settlement_data.quarter}"
    
    # Check if settlement already exists
    existing = await db.settlements.find_one({
        "year": settlement_data.year,
        "quarter": settlement_data.quarter
    })
    if existing:
        raise HTTPException(status_code=400, detail=f"Settlement for {period} already exists")
    
    # Generate settlement items by aggregating phonograms per partner
    items = []
    total_amount = 0.0
    
    # Get all active partners
    partners = await db.partners.find({"status": "active"}, {"_id": 0}).to_list(1000)
    
    for partner in partners:
        # Get catalogs for this partner
        catalog_ids = [c["id"] for c in await db.catalogs.find({"partner_id": partner["id"]}, {"_id": 0, "id": 1}).to_list(100)]
        
        if not catalog_ids:
            continue
        
        # Count phonograms with valid ISRC
        phonograms_count = await db.phonograms.count_documents({
            "catalog_id": {"$in": catalog_ids},
            "isrc": {"$ne": ""},
            "isrc": {"$exists": True}
        })
        
        if phonograms_count == 0:
            continue
        
        # Calculate amount (example: $1 per phonogram with valid ISRC)
        amount = phonograms_count * 1.0
        total_amount += amount
        
        items.append(SettlementItemResponse(
            partner_id=partner["id"],
            partner_name=partner["name"],
            ruc=partner["ruc"],
            bank_details=BankDetails(**partner.get("bank_details", {})),
            phonograms_count=phonograms_count,
            amount=amount
        ))
    
    settlement_doc = {
        "id": settlement_id,
        "period": period,
        "year": settlement_data.year,
        "quarter": settlement_data.quarter,
        "total_amount": total_amount,
        "status": "pending",
        "notes": settlement_data.notes,
        "items": [item.model_dump() for item in items],
        "created_at": now,
        "updated_at": now
    }
    
    await db.settlements.insert_one(settlement_doc)
    
    return SettlementResponse(**serialize_doc(settlement_doc))

@api_router.put("/settlements/{settlement_id}/status")
async def update_settlement_status(
    settlement_id: str,
    new_status: str = Query(..., pattern="^(pending|approved|paid)$"),
    current_user: dict = Depends(get_current_user)
):
    result = await db.settlements.update_one(
        {"id": settlement_id},
        {"$set": {"status": new_status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Settlement not found")
    return {"message": f"Settlement status updated to {new_status}"}

# ==================== ARTIST CONSOLIDATION ====================

@api_router.get("/artists/consolidated")
async def get_consolidated_artists(current_user: dict = Depends(get_current_user)):
    """Get artists consolidated by legal partner to avoid duplicate payments"""
    pipeline = [
        {"$group": {
            "_id": "$artist",
            "phonograms": {"$push": {
                "id": "$id",
                "title": "$title",
                "isrc": "$isrc",
                "catalog_id": "$catalog_id"
            }},
            "count": {"$sum": 1}
        }},
        {"$match": {"count": {"$gt": 1}}},
        {"$sort": {"count": -1}}
    ]
    
    artists = await db.phonograms.aggregate(pipeline).to_list(100)
    
    result = []
    for artist in artists:
        # Get unique partners for this artist
        catalog_ids = list(set([p["catalog_id"] for p in artist["phonograms"]]))
        catalogs = await db.catalogs.find({"id": {"$in": catalog_ids}}, {"_id": 0}).to_list(100)
        
        partner_ids = list(set([c["partner_id"] for c in catalogs]))
        partners = await db.partners.find({"id": {"$in": partner_ids}}, {"_id": 0, "id": 1, "name": 1, "ruc": 1}).to_list(100)
        
        result.append({
            "artist": artist["_id"],
            "phonograms_count": artist["count"],
            "phonograms": artist["phonograms"][:5],  # Limit to first 5
            "partners": partners,
            "needs_consolidation": len(partners) > 1
        })
    
    return result

# ==================== ISRC VALIDATION ====================

@api_router.get("/validation/isrc")
async def validate_isrc_fields(current_user: dict = Depends(get_current_user)):
    """Get all phonograms with invalid or missing ISRC"""
    phonograms = await db.phonograms.find({
        "$or": [{"isrc": ""}, {"isrc": None}, {"isrc": {"$exists": False}}]
    }, {"_id": 0}).to_list(1000)
    
    result = []
    for p in phonograms:
        catalog = await db.catalogs.find_one({"id": p["catalog_id"]}, {"_id": 0, "name": 1, "partner_id": 1})
        partner_name = ""
        if catalog:
            partner = await db.partners.find_one({"id": catalog["partner_id"]}, {"_id": 0, "name": 1})
            partner_name = partner["name"] if partner else "Unknown"
        
        result.append({
            **p,
            "catalog_name": catalog["name"] if catalog else "Unknown",
            "partner_name": partner_name,
            "validation_error": "ISRC field is empty or missing"
        })
    
    return result

# ==================== EXPORT ENDPOINTS ====================

@api_router.get("/export/settlement/{settlement_id}")
async def export_settlement(
    settlement_id: str,
    format: str = Query("json", pattern="^(json|csv)$"),
    current_user: dict = Depends(get_current_user)
):
    """Export settlement data for PDF/Excel generation on frontend"""
    settlement = await db.settlements.find_one({"id": settlement_id}, {"_id": 0})
    if not settlement:
        raise HTTPException(status_code=404, detail="Settlement not found")
    
    if format == "csv":
        # Generate CSV data
        import csv
        import io
        
        output = io.StringIO()
        writer = csv.writer(output)
        
        # Header
        writer.writerow([
            "Partner", "RUC", "Bank", "Account Type", "Account Number",
            "SWIFT", "Phonograms Count", "Amount"
        ])
        
        # Data
        for item in settlement.get("items", []):
            bank = item.get("bank_details", {})
            writer.writerow([
                item["partner_name"],
                item["ruc"],
                bank.get("bank_name", ""),
                bank.get("account_type", ""),
                bank.get("account_number", ""),
                bank.get("swift_code", ""),
                item["phonograms_count"],
                f"${item['amount']:.2f}"
            ])
        
        # Total
        writer.writerow(["", "", "", "", "", "", "TOTAL", f"${settlement['total_amount']:.2f}"])
        
        return {
            "format": "csv",
            "data": output.getvalue(),
            "filename": f"settlement_{settlement['period']}.csv"
        }
    
    return settlement

@api_router.get("/export/phonograms")
async def export_phonograms(
    without_isrc: bool = False,
    partner_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Export phonograms data"""
    query = {}
    
    if partner_id:
        catalog_ids = [c["id"] for c in await db.catalogs.find({"partner_id": partner_id}, {"_id": 0, "id": 1}).to_list(100)]
        query["catalog_id"] = {"$in": catalog_ids}
    
    if without_isrc:
        query["$or"] = [{"isrc": ""}, {"isrc": None}, {"isrc": {"$exists": False}}]
    
    phonograms = await db.phonograms.find(query, {"_id": 0}).to_list(10000)
    
    # Enrich with catalog and partner names
    result = []
    for p in phonograms:
        catalog = await db.catalogs.find_one({"id": p["catalog_id"]}, {"_id": 0, "name": 1, "partner_id": 1})
        partner_name = ""
        if catalog:
            partner = await db.partners.find_one({"id": catalog["partner_id"]}, {"_id": 0, "name": 1})
            partner_name = partner["name"] if partner else ""
        
        result.append({
            **p,
            "catalog_name": catalog["name"] if catalog else "",
            "partner_name": partner_name
        })
    
    return result

# ==================== HEALTH CHECK ====================

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
