from datetime import datetime

from pydantic import BaseModel, EmailStr


class UserCreate(BaseModel):
    """Data required to register a new user."""
    name: str
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    """Data required to log in."""
    email: EmailStr
    password: str


class UserOut(BaseModel):
    """Data returned to the client (never includes password)."""
    id: int
    name: str
    email: str
    is_admin: bool
    created_at: datetime

    class Config:
        from_attributes = True  # Allows converting SQLAlchemy model → Pydantic


class Token(BaseModel):
    """JWT token response after login."""
    access_token: str
    token_type: str
    user: UserOut
