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
app = FastAPI(title="Chitlhango API - Green Property Mozambique", version="1.0.0")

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

# Mozambique Geographic Data
MOZAMBIQUE_PROVINCES = [
    "Maputo Cidade", "Maputo Província", "Gaza", "Inhambane", "Sofala", 
    "Manica", "Tete", "Zambézia", "Nampula", "Cabo Delgado", "Niassa"
]

DISTRICTS_BY_PROVINCE = {
    "Maputo Cidade": ["KaMpfumo", "Nlhamankulo", "KaMaxakeni", "KaMavota", "KaTembe", "KaNyaka", "KaMubukwana"],
    "Maputo Província": ["Matola", "Boane", "Marracuene", "Manhiça", "Magude", "Moamba", "Namaacha", "Matutuíne"],
    # Add more districts for other provinces as needed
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
    return {"message": "Chitlhango API - Green Property Mozambique", "version": "1.0.0"}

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
    condition: Optional[str] = None,
    skip: int = 0,
    limit: int = 20
):
    # Build search query
    query = {"is_active": True}
    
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
    if condition:
        query["condition"] = condition
    
    # Execute search
    properties = await db.properties.find(query).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    return [Property(**prop) for prop in properties]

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
    await db.contracts.create_index([("user_id", ASCENDING)])

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()