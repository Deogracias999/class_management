from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from bson import ObjectId

class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid ObjectId")
        return ObjectId(v)

    @classmethod
    def __get_pydantic_json_schema__(cls, field_schema):
        field_schema.update(type="string")

class FormateurCreate(BaseModel):
    nom_complet: str
    email: EmailStr
    telephone: Optional[str] = None
    specialite: Optional[str] = None

class FormateurUpdate(BaseModel):
    nom_complet: Optional[str] = None
    email: Optional[EmailStr] = None
    telephone: Optional[str] = None
    specialite: Optional[str] = None

class FormateurResponse(BaseModel):
    id: str
    nom_complet: str
    email: str
    telephone: Optional[str] = None
    specialite: Optional[str] = None

class PromotionCreate(BaseModel):
    nom: str
    annee_debut: int
    filiere: str

class PromotionUpdate(BaseModel):
    nom: Optional[str] = None
    annee_debut: Optional[int] = None
    filiere: Optional[str] = None

class PromotionResponse(BaseModel):
    id: str
    nom: str
    annee_debut: int
    filiere: str

class EtudiantCreate(BaseModel):
    nom_complet: str
    email: EmailStr
    telephone: Optional[str] = None
    matricule: str
    mot_de_passe: str
    promotions: List[str] = []

class EtudiantUpdate(BaseModel):
    nom_complet: Optional[str] = None
    email: Optional[EmailStr] = None
    telephone: Optional[str] = None
    matricule: Optional[str] = None
    mot_de_passe: Optional[str] = None
    promotions: Optional[List[str]] = None

class EtudiantResponse(BaseModel):
    id: str
    nom_complet: str
    email: str
    telephone: Optional[str] = None
    matricule: str
    promotions: List[str] = []

class EspaceCreate(BaseModel):
    nom_matiere: str
    code_matiere: Optional[str] = None
    description: Optional[str] = None
    coefficient: Optional[float] = None

class EspaceUpdate(BaseModel):
    nom_matiere: Optional[str] = None
    code_matiere: Optional[str] = None
    description: Optional[str] = None
    coefficient: Optional[float] = None

class EspaceResponse(BaseModel):
    id: str
    nom_matiere: str
    code_matiere: Optional[str] = None
    description: Optional[str] = None
    coefficient: Optional[float] = None
    formateurs: List[str] = []
    promotions: List[str] = []
    etudiants: List[str] = []

class AddFormateurRequest(BaseModel):
    formateur_id: str

class AddPromotionRequest(BaseModel):
    promotion_id: str

class AddEtudiantsRequest(BaseModel):
    etudiant_ids: List[str]
