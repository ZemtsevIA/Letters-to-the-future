from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class UserOut(BaseModel):
    id: str
    email: str
    created_at: datetime = Field(serialization_alias="createdAt")

    model_config = {"from_attributes": True, "populate_by_name": True}


class AuthResponse(BaseModel):
    token: str
    user: UserOut


class CreateLetterRequest(BaseModel):
    title: str
    body: str
    deliver_at: str = Field(alias="deliverAt")


class LetterOut(BaseModel):
    id: str
    title: str
    deliver_at: datetime = Field(serialization_alias="deliverAt")
    created_at: datetime = Field(serialization_alias="createdAt")
    is_delivered: bool = Field(serialization_alias="isDelivered")

    model_config = {"from_attributes": True, "populate_by_name": True}


class LetterDetailOut(LetterOut):
    body: str
