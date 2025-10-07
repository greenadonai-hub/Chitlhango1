from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
from emergentintegrations.llm.chat import LlmChat, UserMessage
import base64
import json
from bson import ObjectId
from pymongo import ASCENDING, DESCENDING
import bcrypt
from jose import JWTError, jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Settings
SECRET_KEY = "chitlhango_secret_key_2025"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Create the main app without a prefix
app = FastAPI(title="Chitlhango API - Green Property Mozambique", version="2.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Emergent LLM Integration
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# User Models
class UserType(str):
    PROPERTY_OWNER = "property_owner"
    INTERMEDIARY = "intermediary"
    CLIENT = "client"

class DocumentType(str):
    BI = "BI"
    PASSPORT = "passport" 
    DIRE = "dire"
    CARTA_CONDUCAO = "carta_conducao"

class UserCreate(BaseModel):
    name: str
    email: Optional[EmailStr] = None
    phone: str
    password: str
    user_type: str
    document_type: Optional[str] = None
    document_image: Optional[str] = None  # base64
    province: Optional[str] = None
    city: Optional[str] = None
    preferred_language: Optional[str] = "portuguese"

class UserLogin(BaseModel):
    phone_or_email: str
    password: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(ObjectId()))
    name: str
    email: Optional[EmailStr] = None
    phone: str
    user_type: str
    document_type: Optional[str] = None
    document_image: Optional[str] = None
    province: Optional[str] = None
    city: Optional[str] = None
    preferred_language: str = "portuguese"
    is_verified: bool = False
    is_gold_intermediary: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)
    contract_signed: bool = False
    contract_id: Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

# Digital Contract Models
class DigitalContract(BaseModel):
    id: str = Field(default_factory=lambda: str(ObjectId()))
    user_id: str
    user_type: str
    contract_type: str  # owner, intermediary, client
    terms: Dict[str, Any]
    signed: bool = False
    signed_at: Optional[datetime] = None
    reference_number: str = Field(default_factory=lambda: f"GP{datetime.utcnow().strftime('%Y%m%d')}{str(uuid.uuid4())[:8]}")
    created_at: datetime = Field(default_factory=datetime.utcnow)

# Property Models  
class PropertyType(str):
    APARTMENT = "apartment"
    VIVENDA = "vivenda"
    HOTEL = "hotel"
    OFFICE = "office"
    SHOP = "shop"
    WAREHOUSE = "warehouse"
    COWORK = "cowork"
    MACHAMBA = "machamba"
    TERRAIN = "terrain"
    TABACARIA = "tabacaria"
    MINE = "mine"
    COMMERCIAL_COMPLEX = "commercial_complex"
    BUILDING = "building"
    STUDIO = "studio"
    OTHER = "other"

class ListingType(str):
    RENT = "rent"
    SALE = "sale"

class PropertyCondition(str):
    NEW = "new"
    USED = "used"
    UNDER_CONSTRUCTION = "under_construction"

class Property(BaseModel):
    id: str = Field(default_factory=lambda: str(ObjectId()))
    owner_id: str
    title: str
    description: str
    property_type: str
    listing_type: str  # rent or sale
    price: float
    currency: str = "MZN"
    province: str
    district: str
    neighborhood: Optional[str] = None
    address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    area_sqm: Optional[float] = None
    condition: str
    images: List[str] = []  # base64 encoded images
    videos: List[str] = []  # base64 encoded videos
    amenities: List[str] = []
    is_active: bool = True
    is_verified: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    views: int = 0
    favorites: int = 0

class PropertyCreate(BaseModel):
    title: str
    description: str
    property_type: str
    listing_type: str
    price: float
    currency: str = "MZN"
    province: str
    district: str
    neighborhood: Optional[str] = None
    address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    area_sqm: Optional[float] = None
    condition: str
    images: List[str] = []
    videos: List[str] = []
    amenities: List[str] = []

# Payment Models
class PaymentSimulation(BaseModel):
    id: str = Field(default_factory=lambda: str(ObjectId()))
    user_id: str
    payment_type: str  # gold_upgrade, commission
    amount: float
    currency: str = "MZN"
    payment_method: str  # e_mola, m_pesa
    phone_number: str
    reference_number: str = Field(default_factory=lambda: f"PAY{datetime.utcnow().strftime('%Y%m%d%H%M%S')}")
    status: str = "pending"  # pending, completed, failed
    created_at: datetime = Field(default_factory=datetime.utcnow)
    processed_at: Optional[datetime] = None

class PaymentCreate(BaseModel):
    payment_type: str
    amount: float
    payment_method: str  # e_mola, m_pesa
    phone_number: str

# Admin Models
class AdminStats(BaseModel):
    total_users: int
    total_properties: int
    total_contracts_signed: int
    gold_intermediaries: int
    revenue_this_month: float
    popular_provinces: List[Dict[str, Any]]
    recent_activities: List[Dict[str, Any]]

# Mozambique Geographic Data
MOZAMBIQUE_PROVINCES = [
    "Maputo Cidade", "Maputo Província", "Gaza", "Inhambane", "Sofala", 
    "Manica", "Tete", "Zambézia", "Nampula", "Cabo Delgado", "Niassa"
]

DISTRICTS_BY_PROVINCE = {
    "Maputo Cidade": ["KaMpfumo", "Nlhamankulo", "KaMaxakeni", "KaMavota", "KaTembe", "KaNyaka", "KaMubukwana"],
    "Maputo Província": ["Matola", "Boane", "Marracuene", "Manhiça", "Magude", "Moamba", "Namaacha", "Matutuíne"],
    "Gaza": ["Xai-Xai", "Bilene", "Chibuto", "Chókwè", "Guijá", "Limpopo", "Mandlakaze", "Massingir"],
    "Inhambane": ["Inhambane", "Maxixe", "Vilanculos", "Inhassoro", "Govuro", "Homoíne", "Inharrime", "Jangamo"],
    "Sofala": ["Beira", "Dondo", "Búzi", "Caia", "Chemba", "Cheringoma", "Chibabava", "Gorongosa"],
    "Manica": ["Chimoio", "Gondola", "Báruè", "Guro", "Machaze", "Macossa", "Manica", "Mossurize"],
    "Tete": ["Tete", "Moatize", "Cahora Bassa", "Angónia", "Chiúta", "Macanga", "Magoe", "Marara"],
    "Zambézia": ["Quelimane", "Mocuba", "Gurué", "Alto Molócuè", "Chinde", "Gilé", "Ile", "Inhassunge"],
    "Nampula": ["Nampula", "Nacala", "Ilha de Moçambique", "Angoche", "Mogincual", "Mossuril", "Murrupula", "Nacarôa"],
    "Cabo Delgado": ["Pemba", "Montepuez", "Mocímboa da Praia", "Palma", "Macomia", "Mueda", "Namuno", "Nangade"],
    "Niassa": ["Lichinga", "Cuamba", "Mandimba", "Sanga", "Lago", "Majune", "Marrupa", "Maúa"]
}

# Utility Functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed_password.encode('utf-8'))

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def generate_contract_terms(user_type: str, user_data: dict) -> Dict[str, Any]:
    """Generate contract terms using AI"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"contract_{user_data['id']}",
            system_message="You are a legal assistant for Green Property Mozambique. Generate contract terms in Portuguese."
        ).with_model("gemini", "gemini-2.0-flash")
        
        if user_type == "property_owner":
            prompt = f"""
            Generate contract terms for a property owner in Mozambique with the following details:
            - Name: {user_data['name']}
            - Location: {user_data.get('city', 'N/A')}, {user_data.get('province', 'N/A')}
            
            Include these clauses:
            1. 5% commission for sales within Maputo city, 10% outside Maputo
            2. Rental commission terms
            3. Verification requirements
            4. Property listing obligations
            
            Return as JSON with Portuguese text.
            """
        elif user_type == "intermediary":
            prompt = f"""
            Generate contract terms for a real estate intermediary in Mozambique:
            - Name: {user_data['name']}
            
            Include:
            1. 60/40 commission split (Intermediary/Green Property)
            2. Gold membership terms (1000 MT/month)
            3. Professional conduct requirements
            4. Client service obligations
            
            Return as JSON with Portuguese text.
            """
        else:  # client
            prompt = f"""
            Generate contract terms for a property client in Mozambique:
            - Name: {user_data['name']}
            
            Include:
            1. Visit appointment terms
            2. Cancellation policy (1 hour minimum)
            3. False booking penalties
            4. Privacy and data usage
            
            Return as JSON with Portuguese text.
            """
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Parse AI response as JSON
        try:
            contract_terms = json.loads(response)
        except:
            # Fallback to default terms if AI parsing fails
            contract_terms = {
                "title": f"Contrato - {user_type.title()}",
                "clauses": ["Termos padrão gerados automaticamente"],
                "obligations": ["Cumprir com os termos da Green Property Mozambique"],
                "penalties": ["Penalidades conforme legislação moçambicana"]
            }
        
        return contract_terms
        
    except Exception as e:
        print(f"Error generating contract terms: {e}")
        return {
            "title": f"Contrato - {user_type.title()}",
            "clauses": ["Termos padrão"],
            "generated_error": str(e)
        }

# API Routes
@api_router.get("/")
async def root():
    return {"message": "Chitlhango API v2.0 - Green Property Mozambique", "version": "2.0.0"}

@api_router.get("/provinces")
async def get_provinces():
    return {"provinces": MOZAMBIQUE_PROVINCES}

@api_router.get("/districts/{province}")
async def get_districts(province: str):
    districts = DISTRICTS_BY_PROVINCE.get(province, [])
    return {"province": province, "districts": districts}

@api_router.post("/register", response_model=Token)
async def register_user(user_data: UserCreate):
    # Check if user already exists
    existing_user = await db.users.find_one({
        "$or": [
            {"phone": user_data.phone},
            {"email": user_data.email} if user_data.email else {}
        ]
    })
    
    if existing_user:
        raise HTTPException(status_code=400, detail="User already exists with this phone or email")
    
    # Validate document requirements
    if user_data.user_type in ["property_owner", "intermediary"]:
        if not user_data.document_type or not user_data.document_image:
            raise HTTPException(
                status_code=400, 
                detail="Document type and image are required for property owners and intermediaries"
            )
    
    # Hash password
    hashed_password = hash_password(user_data.password)
    
    # Create user
    user_dict = user_data.dict()
    user_dict['password'] = hashed_password
    user_dict['id'] = str(ObjectId())
    user_dict['created_at'] = datetime.utcnow()
    
    # Insert user
    await db.users.insert_one(user_dict)
    
    # Generate and create digital contract
    contract_terms = await generate_contract_terms(user_data.user_type, user_dict)
    
    contract = DigitalContract(
        user_id=user_dict['id'],
        user_type=user_data.user_type,
        contract_type=user_data.user_type,
        terms=contract_terms
    )
    
    contract_dict = contract.dict()
    await db.contracts.insert_one(contract_dict)
    
    # Update user with contract ID
    await db.users.update_one(
        {"id": user_dict['id']},
        {"$set": {"contract_id": contract_dict['id']}}
    )
    
    # Create access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user_dict['phone'], "user_id": user_dict['id']}, 
        expires_delta=access_token_expires
    )
    
    # Remove password from response
    user_dict.pop('password', None)
    user_obj = User(**user_dict)
    
    return Token(access_token=access_token, token_type="bearer", user=user_obj)

@api_router.post("/login", response_model=Token)
async def login(user_credentials: UserLogin):
    # Find user by phone or email
    user = await db.users.find_one({
        "$or": [
            {"phone": user_credentials.phone_or_email},
            {"email": user_credentials.phone_or_email}
        ]
    })
    
    if not user or not verify_password(user_credentials.password, user['password']):
        raise HTTPException(status_code=400, detail="Invalid credentials")
    
    # Create access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user['phone'], "user_id": user['id']}, 
        expires_delta=access_token_expires
    )
    
    # Remove password from response
    user.pop('password', None)
    user_obj = User(**user)
    
    return Token(access_token=access_token, token_type="bearer", user=user_obj)

@api_router.get("/contracts/{user_id}")
async def get_user_contract(user_id: str):
    contract = await db.contracts.find_one({"user_id": user_id})
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")
    
    return DigitalContract(**contract)

@api_router.post("/contracts/{contract_id}/sign")
async def sign_contract(contract_id: str, user_id: str = Form(...)):
    # Find contract
    contract = await db.contracts.find_one({"id": contract_id, "user_id": user_id})
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")
    
    if contract['signed']:
        raise HTTPException(status_code=400, detail="Contract already signed")
    
    # Update contract as signed
    await db.contracts.update_one(
        {"id": contract_id},
        {
            "$set": {
                "signed": True,
                "signed_at": datetime.utcnow()
            }
        }
    )
    
    # Update user contract status
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"contract_signed": True}}
    )
    
    return {"message": "Contract signed successfully", "reference": contract['reference_number']}

@api_router.post("/properties", response_model=Property)
async def create_property(property_data: PropertyCreate, owner_id: str = Query(...)):
    # Verify user is property owner
    user = await db.users.find_one({"id": owner_id, "user_type": "property_owner"})
    if not user:
        raise HTTPException(status_code=400, detail="Only property owners can create listings")
    
    if not user.get('contract_signed', False):
        raise HTTPException(status_code=400, detail="Contract must be signed before creating properties")
    
    # Create property
    property_dict = property_data.dict()
    property_dict['owner_id'] = owner_id
    property_dict['id'] = str(ObjectId())
    property_dict['created_at'] = datetime.utcnow()
    property_dict['updated_at'] = datetime.utcnow()
    property_dict['views'] = 0
    property_dict['favorites'] = 0
    property_dict['is_active'] = True  # Ensure property is active by default
    
    await db.properties.insert_one(property_dict)
    
    return Property(**property_dict)

@api_router.get("/properties")
async def search_properties(
    province: Optional[str] = None,
    district: Optional[str] = None,
    property_type: Optional[str] = None,
    listing_type: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    bedrooms: Optional[int] = None,
    bathrooms: Optional[int] = None,
    condition: Optional[str] = None,
    near_lat: Optional[float] = None,
    near_lng: Optional[float] = None,
    radius_km: Optional[float] = 10,
    sort_by: Optional[str] = "created_at",
    sort_order: Optional[str] = "desc",
    skip: int = 0,
    limit: int = 20
):
    # Build search query  
    query = {"$or": [{"is_active": True}, {"is_active": {"$exists": False}}]}  # Include properties without is_active field
    
    if province:
        query["province"] = province
    if district:
        query["district"] = district
    if property_type:
        query["property_type"] = property_type
    if listing_type:
        query["listing_type"] = listing_type
    if min_price is not None:
        query["price"] = {"$gte": min_price}
    if max_price is not None:
        if "price" in query:
            query["price"]["$lte"] = max_price
        else:
            query["price"] = {"$lte": max_price}
    if bedrooms is not None:
        query["bedrooms"] = bedrooms
    if bathrooms is not None:
        query["bathrooms"] = bathrooms
    if condition:
        query["condition"] = condition
    
    # Location-based search
    if near_lat is not None and near_lng is not None:
        query["latitude"] = {"$exists": True, "$ne": None}
        query["longitude"] = {"$exists": True, "$ne": None}
    
    # Sort configuration
    sort_direction = DESCENDING if sort_order == "desc" else ASCENDING
    sort_field = sort_by if sort_by in ["created_at", "price", "views", "favorites"] else "created_at"
    
    # Execute search
    properties = await db.properties.find(query).sort(sort_field, sort_direction).skip(skip).limit(limit).to_list(limit)
    
    # Convert ObjectId to string for all properties
    for property_data in properties:
        if "_id" in property_data:
            property_data["_id"] = str(property_data["_id"])
    
    # Filter by location if specified
    if near_lat is not None and near_lng is not None:
        from math import radians, cos, sin, asin, sqrt
        
        def haversine(lon1, lat1, lon2, lat2):
            # Convert decimal degrees to radians
            lon1, lat1, lon2, lat2 = map(radians, [lon1, lat1, lon2, lat2])
            
            # Haversine formula
            dlon = lon2 - lon1
            dlat = lat2 - lat1
            a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
            c = 2 * asin(sqrt(a))
            r = 6371  # Radius of earth in kilometers
            return c * r
        
        filtered_properties = []
        for prop in properties:
            if prop.get('latitude') and prop.get('longitude'):
                distance = haversine(prop['longitude'], prop['latitude'], near_lng, near_lat)
                if distance <= radius_km:
                    prop['distance_km'] = round(distance, 2)
                    filtered_properties.append(prop)
        
        properties = sorted(filtered_properties, key=lambda x: x.get('distance_km', 0))
    
    return [Property(**prop) for prop in properties]

@api_router.get("/properties/{property_id}")
async def get_property(property_id: str):
    property_data = await db.properties.find_one({"id": property_id})
    if not property_data:
        raise HTTPException(status_code=404, detail="Property not found")
    
    # Increment view count
    await db.properties.update_one(
        {"id": property_id},
        {"$inc": {"views": 1}}
    )
    property_data["views"] = property_data.get("views", 0) + 1
    
    return Property(**property_data)

@api_router.post("/properties/{property_id}/favorite")
async def toggle_favorite(property_id: str, user_id: str = Query(...)):
    property_data = await db.properties.find_one({"id": property_id})
    if not property_data:
        raise HTTPException(status_code=404, detail="Property not found")
    
    # Check if user has already favorited this property
    favorite = await db.favorites.find_one({"user_id": user_id, "property_id": property_id})
    
    if favorite:
        # Remove from favorites
        await db.favorites.delete_one({"user_id": user_id, "property_id": property_id})
        await db.properties.update_one(
            {"id": property_id},
            {"$inc": {"favorites": -1}}
        )
        return {"favorited": False, "message": "Removed from favorites"}
    else:
        # Add to favorites
        await db.favorites.insert_one({
            "id": str(ObjectId()),
            "user_id": user_id,
            "property_id": property_id,
            "created_at": datetime.utcnow()
        })
        await db.properties.update_one(
            {"id": property_id},
            {"$inc": {"favorites": 1}}
        )
        return {"favorited": True, "message": "Added to favorites"}

@api_router.get("/ai/generate-description")
async def generate_property_description(
    property_type: str,
    location: str,
    bedrooms: Optional[int] = None,
    price: Optional[float] = None
):
    """Generate AI property description"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"description_{datetime.utcnow().timestamp()}",
            system_message="You are a real estate assistant for Mozambique. Generate attractive property descriptions in Portuguese."
        ).with_model("gemini", "gemini-2.0-flash")
        
        prompt = f"""
        Generate an attractive property description in Portuguese for:
        - Type: {property_type}
        - Location: {location}
        - Bedrooms: {bedrooms or 'N/A'}
        - Price: {price or 'N/A'} MZN
        
        Make it appealing and include local Mozambican context.
        Maximum 150 words.
        """
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        return {"description": response}
        
    except Exception as e:
        return {"description": f"Propriedade {property_type} localizada em {location}. Contacte para mais informações."}

# Payment Simulation Endpoints
@api_router.post("/payments/simulate", response_model=PaymentSimulation)
async def simulate_payment(payment_data: PaymentCreate, user_id: str = Query(...)):
    """Simulate payment for Gold intermediary upgrade"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if payment_data.payment_type == "gold_upgrade" and user['user_type'] != "intermediary":
        raise HTTPException(status_code=400, detail="Only intermediaries can upgrade to Gold")
    
    if payment_data.payment_type == "gold_upgrade" and payment_data.amount != 1000:
        raise HTTPException(status_code=400, detail="Gold upgrade fee is 1000 MZN")
    
    # Create payment simulation
    payment_dict = payment_data.dict()
    payment_dict['user_id'] = user_id
    payment_dict['id'] = str(ObjectId())
    payment_dict['status'] = "completed"  # Simulate successful payment
    payment_dict['processed_at'] = datetime.utcnow()
    
    await db.payments.insert_one(payment_dict)
    
    # If Gold upgrade, update user status
    if payment_data.payment_type == "gold_upgrade":
        await db.users.update_one(
            {"id": user_id},
            {"$set": {"is_gold_intermediary": True}}
        )
    
    return PaymentSimulation(**payment_dict)

@api_router.get("/payments/{user_id}")
async def get_user_payments(user_id: str):
    payments = await db.payments.find({"user_id": user_id}).sort("created_at", -1).to_list(100)
    return [PaymentSimulation(**payment) for payment in payments]

# Admin Dashboard Endpoints
@api_router.get("/admin/stats", response_model=AdminStats)
async def get_admin_stats():
    """Get admin dashboard statistics"""
    # Get user statistics
    total_users = await db.users.count_documents({})
    total_properties = await db.properties.count_documents({})
    total_contracts_signed = await db.contracts.count_documents({"signed": True})
    gold_intermediaries = await db.users.count_documents({"is_gold_intermediary": True})
    
    # Calculate revenue this month
    current_month = datetime.utcnow().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    revenue_pipeline = [
        {"$match": {"created_at": {"$gte": current_month}, "status": "completed"}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]
    revenue_result = await db.payments.aggregate(revenue_pipeline).to_list(1)
    revenue_this_month = revenue_result[0]["total"] if revenue_result else 0
    
    # Get popular provinces
    province_pipeline = [
        {"$group": {"_id": "$province", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5}
    ]
    popular_provinces = await db.properties.aggregate(province_pipeline).to_list(5)
    
    # Get recent activities (simplified)
    recent_activities = [
        {"type": "user_registration", "count": await db.users.count_documents({"created_at": {"$gte": current_month}})},
        {"type": "property_listings", "count": await db.properties.count_documents({"created_at": {"$gte": current_month}})},
        {"type": "contracts_signed", "count": await db.contracts.count_documents({"signed_at": {"$gte": current_month}})}
    ]
    
    return AdminStats(
        total_users=total_users,
        total_properties=total_properties,
        total_contracts_signed=total_contracts_signed,
        gold_intermediaries=gold_intermediaries,
        revenue_this_month=float(revenue_this_month),
        popular_provinces=[{"province": p["_id"], "count": p["count"]} for p in popular_provinces],
        recent_activities=recent_activities
    )

@api_router.get("/admin/users")
async def get_all_users(skip: int = 0, limit: int = 50, user_type: Optional[str] = None):
    """Get all users for admin dashboard"""
    query = {}
    if user_type:
        query["user_type"] = user_type
    
    users = await db.users.find(query, {"password": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    # Convert ObjectId to string for JSON serialization
    for user in users:
        if "_id" in user:
            user["_id"] = str(user["_id"])
    
    return users

@api_router.get("/admin/properties")
async def get_all_properties(skip: int = 0, limit: int = 50, is_verified: Optional[bool] = None):
    """Get all properties for admin dashboard"""
    query = {}
    if is_verified is not None:
        query["is_verified"] = is_verified
    
    properties = await db.properties.find(query).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    # Convert ObjectId to string for JSON serialization
    for property in properties:
        if "_id" in property:
            property["_id"] = str(property["_id"])
    
    return properties

@api_router.put("/admin/properties/{property_id}/verify")
async def verify_property(property_id: str, verified: bool = Query(...)):
    """Verify or reject a property"""
    result = await db.properties.update_one(
        {"id": property_id},
        {"$set": {"is_verified": verified, "updated_at": datetime.utcnow()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Property not found")
    
    return {"message": f"Property {'verified' if verified else 'rejected'} successfully"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_db():
    # Create indexes for better performance
    await db.users.create_index([("phone", ASCENDING)], unique=True)
    await db.users.create_index([("email", ASCENDING)], sparse=True)
    await db.properties.create_index([("province", ASCENDING), ("district", ASCENDING)])
    await db.properties.create_index([("property_type", ASCENDING), ("listing_type", ASCENDING)])
    await db.properties.create_index([("price", ASCENDING)])
    await db.properties.create_index([("latitude", ASCENDING), ("longitude", ASCENDING)])
    await db.contracts.create_index([("user_id", ASCENDING)])
    await db.payments.create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
    await db.favorites.create_index([("user_id", ASCENDING), ("property_id", ASCENDING)], unique=True)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()