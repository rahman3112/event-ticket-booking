"""User registration and authentication logic."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import ConflictError
from app.models import User
from app.schemas import UserCreate
from app.security import hash_password


def register_user(db: Session, data: UserCreate, *, is_admin: bool = False) -> User:
    if db.scalar(select(User).where(User.email == data.email)):
        raise ConflictError("Email is already registered")
    user = User(
        name=data.name.strip(),
        email=data.email,
        hashed_password=hash_password(data.password),
        is_admin=is_admin,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
