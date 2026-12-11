"""Fill the database with sample events and a demo user, for trying the app locally.

    python -m scripts.seed_demo
"""
from datetime import timedelta
from decimal import Decimal

from app.main import init_db
from app.database import SessionLocal
from app.models import Event, User, utc_now
from app.security import hash_password
from app.services.user_service import ensure_admin

SAMPLE_EVENTS = [
    ("CONC-ARIJIT-26", "Arijit Singh Live", "GMC Balayogi Stadium, Hyderabad", "concert", 9, "2499.00", 400),
    ("CONF-PYCON-26", "PyCon India", "Hyderabad International Convention Centre", "conference", 21, "1800.00", 250),
    ("SPRT-IPL-OPEN", "IPL Season Opener", "Rajiv Gandhi International Stadium, Hyderabad", "sports", 35, "1200.00", 1000),
    ("THTR-HAMLET", "Hamlet: A Modern Retelling", "Ravindra Bharathi, Hyderabad", "theatre", 6, "650.00", 120),
    ("CONC-PRATEEK", "Prateek Kuhad: Acoustic Night", "Phoenix Arena, Hyderabad", "concert", 14, "1599.00", 3),
    ("CONF-REACTBLR", "React Bangalore Meetup", "Microsoft Office, Bengaluru", "conference", 4, "0.00", 0),
    ("SPRT-HALFMAR", "Hyderabad Half Marathon", "Gachibowli Stadium, Hyderabad", "sports", 48, "999.00", 2000),
    ("THTR-STANDUP", "Stand-up Comedy Evening", "Shilpakala Vedika, Hyderabad", "theatre", 11, "799.00", 180),
]


def main() -> None:
    init_db()
    with SessionLocal() as db:
        ensure_admin(db, "admin@example.com", "admin123")
        if not db.query(User).filter_by(email="demo@example.com").first():
            db.add(User(name="Demo User", email="demo@example.com", hashed_password=hash_password("demo123")))
        for code, name, venue, category, days, price, seats in SAMPLE_EVENTS:
            if db.query(Event).filter_by(code=code).first():
                continue
            starts_at = (utc_now() + timedelta(days=days)).replace(hour=13, minute=30, second=0, microsecond=0)
            db.add(Event(code=code, name=name, venue=venue, category=category, starts_at=starts_at,
                         ticket_price=Decimal(price), seats_available=seats))
        db.commit()
    print("Seeded demo data. Admin: admin@example.com / admin123   User: demo@example.com / demo123")


if __name__ == "__main__":
    main()
