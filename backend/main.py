from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from bson import ObjectId
from typing import List, Dict, Any
from contextlib import asynccontextmanager

from database import (
    init_db,
    formateurs_collection,
    promotions_collection,
    etudiants_collection,
    espaces_collection
)
from models import (
    FormateurCreate, FormateurUpdate, FormateurResponse,
    PromotionCreate, PromotionUpdate, PromotionResponse,
    EtudiantCreate, EtudiantUpdate, EtudiantResponse,
    EspaceCreate, EspaceUpdate, EspaceResponse,
    AddFormateurRequest, AddPromotionRequest, AddEtudiantsRequest
)
from utils import hash_password, validate_password

@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield

app = FastAPI(title="Gestion Pédagogique API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def formateur_helper(formateur) -> dict:
    return {
        "id": str(formateur["_id"]),
        "nom_complet": formateur["nom_complet"],
        "email": formateur["email"],
        "telephone": formateur.get("telephone"),
        "specialite": formateur.get("specialite")
    }

def promotion_helper(promotion) -> dict:
    return {
        "id": str(promotion["_id"]),
        "nom": promotion["nom"],
        "annee_debut": promotion["annee_debut"],
        "filiere": promotion["filiere"]
    }

def etudiant_helper(etudiant) -> dict:
    return {
        "id": str(etudiant["_id"]),
        "nom_complet": etudiant["nom_complet"],
        "email": etudiant["email"],
        "telephone": etudiant.get("telephone"),
        "matricule": etudiant["matricule"],
        "promotions": [str(p) for p in etudiant.get("promotions", [])]
    }

def espace_helper(espace) -> dict:
    return {
        "id": str(espace["_id"]),
        "nom_matiere": espace["nom_matiere"],
        "code_matiere": espace.get("code_matiere"),
        "description": espace.get("description"),
        "coefficient": espace.get("coefficient"),
        "formateurs": [str(f) for f in espace.get("formateurs", [])],
        "promotions": [str(p) for p in espace.get("promotions", [])],
        "etudiants": [str(e) for e in espace.get("etudiants", [])]
    }

@app.post("/api/formateurs", response_model=FormateurResponse, status_code=status.HTTP_201_CREATED)
async def create_formateur(formateur: FormateurCreate):
    formateur_dict = formateur.model_dump()
    result = await formateurs_collection.insert_one(formateur_dict)
    new_formateur = await formateurs_collection.find_one({"_id": result.inserted_id})
    return formateur_helper(new_formateur)

@app.get("/api/formateurs", response_model=List[FormateurResponse])
async def get_formateurs():
    formateurs = []
    async for formateur in formateurs_collection.find():
        formateurs.append(formateur_helper(formateur))
    return formateurs

@app.get("/api/formateurs/{id}", response_model=FormateurResponse)
async def get_formateur(id: str):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    formateur = await formateurs_collection.find_one({"_id": ObjectId(id)})
    if not formateur:
        raise HTTPException(status_code=404, detail="Formateur not found")
    return formateur_helper(formateur)

@app.put("/api/formateurs/{id}", response_model=FormateurResponse)
async def update_formateur(id: str, formateur: FormateurUpdate):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    
    update_data = {k: v for k, v in formateur.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    result = await formateurs_collection.update_one(
        {"_id": ObjectId(id)},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Formateur not found")
    
    updated_formateur = await formateurs_collection.find_one({"_id": ObjectId(id)})
    return formateur_helper(updated_formateur)

@app.delete("/api/formateurs/{id}")
async def delete_formateur(id: str):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    
    result = await formateurs_collection.delete_one({"_id": ObjectId(id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Formateur not found")
    
    await espaces_collection.update_many(
        {"formateurs": ObjectId(id)},
        {"$pull": {"formateurs": ObjectId(id)}}
    )
    
    return {"message": "Formateur deleted successfully", "removed_from_espaces": True}

@app.post("/api/promotions", response_model=PromotionResponse, status_code=status.HTTP_201_CREATED)
async def create_promotion(promotion: PromotionCreate):
    promotion_dict = promotion.model_dump()
    result = await promotions_collection.insert_one(promotion_dict)
    new_promotion = await promotions_collection.find_one({"_id": result.inserted_id})
    return promotion_helper(new_promotion)

@app.get("/api/promotions", response_model=List[PromotionResponse])
async def get_promotions():
    promotions = []
    async for promotion in promotions_collection.find():
        promotions.append(promotion_helper(promotion))
    return promotions

@app.get("/api/promotions/{id}", response_model=PromotionResponse)
async def get_promotion(id: str):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    promotion = await promotions_collection.find_one({"_id": ObjectId(id)})
    if not promotion:
        raise HTTPException(status_code=404, detail="Promotion not found")
    return promotion_helper(promotion)

@app.put("/api/promotions/{id}", response_model=PromotionResponse)
async def update_promotion(id: str, promotion: PromotionUpdate):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    
    update_data = {k: v for k, v in promotion.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    result = await promotions_collection.update_one(
        {"_id": ObjectId(id)},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Promotion not found")
    
    updated_promotion = await promotions_collection.find_one({"_id": ObjectId(id)})
    return promotion_helper(updated_promotion)

@app.delete("/api/promotions/{id}")
async def delete_promotion(id: str):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    
    result = await promotions_collection.delete_one({"_id": ObjectId(id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Promotion not found")
    
    await espaces_collection.update_many(
        {"promotions": ObjectId(id)},
        {"$pull": {"promotions": ObjectId(id)}}
    )
    
    await etudiants_collection.update_many(
        {"promotions": ObjectId(id)},
        {"$pull": {"promotions": ObjectId(id)}}
    )
    
    return {"message": "Promotion deleted successfully", "removed_from_espaces_and_etudiants": True}

@app.post("/api/etudiants", response_model=EtudiantResponse, status_code=status.HTTP_201_CREATED)
async def create_etudiant(etudiant: EtudiantCreate):
    if not validate_password(etudiant.mot_de_passe):
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    
    existing_email = await etudiants_collection.find_one({"email": etudiant.email})
    if existing_email:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    existing_matricule = await etudiants_collection.find_one({"matricule": etudiant.matricule})
    if existing_matricule:
        raise HTTPException(status_code=400, detail="Matricule already exists")
    
    etudiant_dict = etudiant.model_dump()
    etudiant_dict["mot_de_passe"] = hash_password(etudiant.mot_de_passe)
    etudiant_dict["promotions"] = [ObjectId(p) for p in etudiant.promotions if ObjectId.is_valid(p)]
    
    result = await etudiants_collection.insert_one(etudiant_dict)
    new_etudiant = await etudiants_collection.find_one({"_id": result.inserted_id})
    return etudiant_helper(new_etudiant)

@app.get("/api/etudiants", response_model=List[EtudiantResponse])
async def get_etudiants():
    etudiants = []
    async for etudiant in etudiants_collection.find():
        etudiants.append(etudiant_helper(etudiant))
    return etudiants

@app.get("/api/etudiants/{id}", response_model=EtudiantResponse)
async def get_etudiant(id: str):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    etudiant = await etudiants_collection.find_one({"_id": ObjectId(id)})
    if not etudiant:
        raise HTTPException(status_code=404, detail="Etudiant not found")
    return etudiant_helper(etudiant)

@app.put("/api/etudiants/{id}", response_model=EtudiantResponse)
async def update_etudiant(id: str, etudiant: EtudiantUpdate):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    
    update_data = {}
    for key, value in etudiant.model_dump().items():
        if value is not None:
            if key == "mot_de_passe":
                if value:
                    if not validate_password(value):
                        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
                    update_data[key] = hash_password(value)
            elif key == "promotions":
                update_data[key] = [ObjectId(p) for p in value if ObjectId.is_valid(p)]
            else:
                update_data[key] = value
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    if "email" in update_data:
        existing = await etudiants_collection.find_one({"email": update_data["email"], "_id": {"$ne": ObjectId(id)}})
        if existing:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    if "matricule" in update_data:
        existing = await etudiants_collection.find_one({"matricule": update_data["matricule"], "_id": {"$ne": ObjectId(id)}})
        if existing:
            raise HTTPException(status_code=400, detail="Matricule already exists")
    
    result = await etudiants_collection.update_one(
        {"_id": ObjectId(id)},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Etudiant not found")
    
    updated_etudiant = await etudiants_collection.find_one({"_id": ObjectId(id)})
    return etudiant_helper(updated_etudiant)

@app.delete("/api/etudiants/{id}")
async def delete_etudiant(id: str):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    
    result = await etudiants_collection.delete_one({"_id": ObjectId(id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Etudiant not found")
    
    await espaces_collection.update_many(
        {"etudiants": ObjectId(id)},
        {"$pull": {"etudiants": ObjectId(id)}}
    )
    
    return {"message": "Etudiant deleted successfully", "removed_from_espaces": True}

@app.get("/api/etudiants/promotion/{promo_id}", response_model=List[EtudiantResponse])
async def get_etudiants_by_promotion(promo_id: str):
    if not ObjectId.is_valid(promo_id):
        raise HTTPException(status_code=400, detail="Invalid promotion ID format")
    
    etudiants = []
    async for etudiant in etudiants_collection.find({"promotions": ObjectId(promo_id)}):
        etudiants.append(etudiant_helper(etudiant))
    return etudiants

@app.post("/api/espaces", response_model=EspaceResponse, status_code=status.HTTP_201_CREATED)
async def create_espace(espace: EspaceCreate):
    espace_dict = espace.model_dump()
    espace_dict["formateurs"] = []
    espace_dict["promotions"] = []
    espace_dict["etudiants"] = []
    
    result = await espaces_collection.insert_one(espace_dict)
    new_espace = await espaces_collection.find_one({"_id": result.inserted_id})
    return espace_helper(new_espace)

@app.get("/api/espaces", response_model=List[EspaceResponse])
async def get_espaces():
    espaces = []
    async for espace in espaces_collection.find():
        espaces.append(espace_helper(espace))
    return espaces

@app.get("/api/espaces/{id}", response_model=EspaceResponse)
async def get_espace(id: str):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    espace = await espaces_collection.find_one({"_id": ObjectId(id)})
    if not espace:
        raise HTTPException(status_code=404, detail="Espace not found")
    return espace_helper(espace)

@app.put("/api/espaces/{id}", response_model=EspaceResponse)
async def update_espace(id: str, espace: EspaceUpdate):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    
    update_data = {k: v for k, v in espace.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    result = await espaces_collection.update_one(
        {"_id": ObjectId(id)},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Espace not found")
    
    updated_espace = await espaces_collection.find_one({"_id": ObjectId(id)})
    return espace_helper(updated_espace)

@app.delete("/api/espaces/{id}")
async def delete_espace(id: str):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    
    result = await espaces_collection.delete_one({"_id": ObjectId(id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Espace not found")
    
    return {"message": "Espace deleted successfully"}

@app.post("/api/espaces/{id}/formateur")
async def add_formateur_to_espace(id: str, request: AddFormateurRequest):
    if not ObjectId.is_valid(id) or not ObjectId.is_valid(request.formateur_id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    
    formateur = await formateurs_collection.find_one({"_id": ObjectId(request.formateur_id)})
    if not formateur:
        raise HTTPException(status_code=404, detail="Formateur not found")
    
    espace = await espaces_collection.find_one({"_id": ObjectId(id)})
    if not espace:
        raise HTTPException(status_code=404, detail="Espace not found")
    
    if ObjectId(request.formateur_id) in espace.get("formateurs", []):
        raise HTTPException(status_code=400, detail="Formateur already in this espace")
    
    await espaces_collection.update_one(
        {"_id": ObjectId(id)},
        {"$addToSet": {"formateurs": ObjectId(request.formateur_id)}}
    )
    
    return {"message": "Formateur added successfully"}

@app.delete("/api/espaces/{id}/formateur/{f_id}")
async def remove_formateur_from_espace(id: str, f_id: str):
    if not ObjectId.is_valid(id) or not ObjectId.is_valid(f_id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    
    result = await espaces_collection.update_one(
        {"_id": ObjectId(id)},
        {"$pull": {"formateurs": ObjectId(f_id)}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Espace not found")
    
    return {"message": "Formateur removed successfully"}

@app.post("/api/espaces/{id}/promotion")
async def add_promotion_to_espace(id: str, request: AddPromotionRequest):
    if not ObjectId.is_valid(id) or not ObjectId.is_valid(request.promotion_id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    
    promotion = await promotions_collection.find_one({"_id": ObjectId(request.promotion_id)})
    if not promotion:
        raise HTTPException(status_code=404, detail="Promotion not found")
    
    espace = await espaces_collection.find_one({"_id": ObjectId(id)})
    if not espace:
        raise HTTPException(status_code=404, detail="Espace not found")
    
    if ObjectId(request.promotion_id) in espace.get("promotions", []):
        raise HTTPException(status_code=400, detail="Promotion already in this espace")
    
    await espaces_collection.update_one(
        {"_id": ObjectId(id)},
        {"$addToSet": {"promotions": ObjectId(request.promotion_id)}}
    )
    
    etudiants = []
    async for etudiant in etudiants_collection.find({"promotions": ObjectId(request.promotion_id)}):
        etudiants.append(ObjectId(etudiant["_id"]))
    
    if etudiants:
        await espaces_collection.update_one(
            {"_id": ObjectId(id)},
            {"$addToSet": {"etudiants": {"$each": etudiants}}}
        )
    
    return {"message": "Promotion added successfully", "etudiants_added": len(etudiants)}

@app.delete("/api/espaces/{id}/promotion/{p_id}")
async def remove_promotion_from_espace(id: str, p_id: str):
    if not ObjectId.is_valid(id) or not ObjectId.is_valid(p_id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    
    result = await espaces_collection.update_one(
        {"_id": ObjectId(id)},
        {"$pull": {"promotions": ObjectId(p_id)}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Espace not found")
    
    etudiants = []
    async for etudiant in etudiants_collection.find({"promotions": ObjectId(p_id)}):
        etudiants.append(ObjectId(etudiant["_id"]))
    
    if etudiants:
        await espaces_collection.update_one(
            {"_id": ObjectId(id)},
            {"$pull": {"etudiants": {"$in": etudiants}}}
        )
    
    return {"message": "Promotion removed successfully", "etudiants_removed": len(etudiants)}

@app.post("/api/espaces/{id}/etudiants")
async def add_etudiants_to_espace(id: str, request: AddEtudiantsRequest):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="Invalid espace ID format")
    
    espace = await espaces_collection.find_one({"_id": ObjectId(id)})
    if not espace:
        raise HTTPException(status_code=404, detail="Espace not found")
    
    etudiant_oids = []
    for e_id in request.etudiant_ids:
        if not ObjectId.is_valid(e_id):
            continue
        etudiant = await etudiants_collection.find_one({"_id": ObjectId(e_id)})
        if etudiant:
            etudiant_oids.append(ObjectId(e_id))
    
    if not etudiant_oids:
        raise HTTPException(status_code=400, detail="No valid etudiants found")
    
    await espaces_collection.update_one(
        {"_id": ObjectId(id)},
        {"$addToSet": {"etudiants": {"$each": etudiant_oids}}}
    )
    
    return {"message": "Etudiants added successfully", "count": len(etudiant_oids)}

@app.delete("/api/espaces/{id}/etudiant/{e_id}")
async def remove_etudiant_from_espace(id: str, e_id: str):
    if not ObjectId.is_valid(id) or not ObjectId.is_valid(e_id):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    
    result = await espaces_collection.update_one(
        {"_id": ObjectId(id)},
        {"$pull": {"etudiants": ObjectId(e_id)}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Espace not found")
    
    return {"message": "Etudiant removed successfully"}

@app.get("/")
async def root():
    return {"message": "Gestion Pédagogique API", "status": "running"}
