import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, String, Text
from sqlalchemy.orm import relationship

from database import Base


def utcnow():
    return datetime.now(timezone.utc)


def gen_uuid():
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=gen_uuid)
    email = Column(String, unique=True, nullable=False, index=True)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime, default=utcnow)

    letters = relationship("Letter", back_populates="owner")


class Letter(Base):
    __tablename__ = "letters"

    id = Column(String, primary_key=True, default=gen_uuid)
    title = Column(String, nullable=False)
    body = Column(Text, nullable=False)
    deliver_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=utcnow)
    is_delivered = Column(Boolean, default=False)
    read_token = Column(String, unique=True, index=True, default=gen_uuid)

    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    owner = relationship("User", back_populates="letters")
