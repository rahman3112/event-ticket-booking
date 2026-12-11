"""Request and response models (the API contract)."""
from datetime import datetime, timezone
from decimal import Decimal
from enum import Enum

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    StrictInt,
    field_serializer,
    field_validator,
)


class _EmailNormalised(BaseModel):
    email: EmailStr

    @field_validator("email")
    @classmethod
    def normalise_email(cls, value: str) -> str:
        return value.strip().lower()


class UserCreate(_EmailNormalised):
    name: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=6, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    is_admin: bool


class LoginRequest(_EmailNormalised):
    password: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class Category(str, Enum):
    concert = "concert"
    conference = "conference"
    sports = "sports"
    theatre = "theatre"


def to_naive_utc(value: datetime) -> datetime:
    """Stores every timestamp as naive UTC; naive input is assumed to already be UTC."""
    if value.tzinfo is not None:
        value = value.astimezone(timezone.utc).replace(tzinfo=None)
    return value


class EventCreate(BaseModel):
    code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: Category
    starts_at: datetime
    ticket_price: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    seats_available: int = Field(ge=0)

    @field_validator("code")
    @classmethod
    def normalise_code(cls, value: str) -> str:
        return value.strip().upper()

    @field_validator("starts_at")
    @classmethod
    def normalise_time(cls, value: datetime) -> datetime:
        return to_naive_utc(value)


class EventUpdate(BaseModel):
    """Partial update: only the fields sent are changed."""

    code: str | None = Field(default=None, min_length=1, max_length=50)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    venue: str | None = Field(default=None, min_length=1, max_length=200)
    category: Category | None = None
    starts_at: datetime | None = None
    ticket_price: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=2)
    seats_available: int | None = Field(default=None, ge=0)

    @field_validator("code")
    @classmethod
    def normalise_code(cls, value: str | None) -> str | None:
        return value.strip().upper() if value else value

    @field_validator("starts_at")
    @classmethod
    def normalise_time(cls, value: datetime | None) -> datetime | None:
        return to_naive_utc(value) if value else value


class EventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    venue: str
    category: Category
    starts_at: datetime
    ticket_price: Decimal
    seats_available: int

    @field_serializer("starts_at")
    def serialise_time(self, value: datetime) -> str:
        return value.replace(tzinfo=timezone.utc).isoformat()

    @field_serializer("ticket_price")
    def serialise_price(self, value: Decimal) -> str:
        return f"{value:.2f}"


class EventSearch(BaseModel):
    name: str | None = None
    venue: str | None = None
    category: Category | None = None
    date_from: datetime | None = None
    date_to: datetime | None = None
    min_price: Decimal | None = Field(default=None, ge=0)
    max_price: Decimal | None = Field(default=None, ge=0)

    @field_validator("date_from", "date_to")
    @classmethod
    def normalise_dates(cls, value: datetime | None) -> datetime | None:
        return to_naive_utc(value) if value else None


class BookingRequest(BaseModel):
    # StrictInt: 1.5, "2" or "two" are rejected rather than silently converted.
    tickets: StrictInt


class AddSeatsRequest(BaseModel):
    seats: StrictInt


class BookingStatus(str, Enum):
    confirmed = "confirmed"
    cancelled = "cancelled"


class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    tickets: int
    total_price: Decimal
    status: BookingStatus
    booked_at: datetime
    cancelled_at: datetime | None = None
    event: EventOut

    @field_serializer("booked_at", "cancelled_at")
    def serialise_time(self, value: datetime | None) -> str | None:
        return value.replace(tzinfo=timezone.utc).isoformat() if value else None

    @field_serializer("total_price")
    def serialise_price(self, value: Decimal) -> str:
        return f"{value:.2f}"
