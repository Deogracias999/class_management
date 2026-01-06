from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING

MONGO_URL = "mongodb://localhost:27017"
DB_NAME = "gestion_pedagogique"

client = AsyncIOMotorClient(MONGO_URL)
database = client[DB_NAME]

formateurs_collection = database.get_collection("formateurs")
promotions_collection = database.get_collection("promotions")
etudiants_collection = database.get_collection("etudiants")
espaces_collection = database.get_collection("espaces")

async def init_db():
    await etudiants_collection.create_index([("email", ASCENDING)], unique=True)
    await etudiants_collection.create_index([("matricule", ASCENDING)], unique=True)
