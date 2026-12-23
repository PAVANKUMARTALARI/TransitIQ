"""
TransitIQ — Controlled Admin Bootstrap CLI
------------------------------------------------------------
Creates or promotes an ADMIN user using explicit environment variables:
  TRANSITIQ_ADMIN_NAME
  TRANSITIQ_ADMIN_EMAIL
  TRANSITIQ_ADMIN_PASSWORD (min 8 chars)

Never hardcodes default admin credentials.
"""

import os
import sys

from app.database import SessionLocal, init_db
from app.models.user import User
from app.services.auth_service import hash_password


def main() -> int:
    name = os.getenv("TRANSITIQ_ADMIN_NAME", "").strip()
    email = os.getenv("TRANSITIQ_ADMIN_EMAIL", "").strip().lower()
    password = os.getenv("TRANSITIQ_ADMIN_PASSWORD", "")

    if not name or not email or len(password) < 8:
        print(
            "Error: Set TRANSITIQ_ADMIN_NAME, TRANSITIQ_ADMIN_EMAIL, and "
            "TRANSITIQ_ADMIN_PASSWORD (min 8 chars) before running create_admin.py.",
            file=sys.stderr,
        )
        return 1

    init_db()
    with SessionLocal() as db:
        user = db.query(User).filter(User.email == email).first()
        if user:
            user.role = "ADMIN"
            user.full_name = name
            user.hashed_password = hash_password(password)
            db.commit()
            print(f"Updated existing user '{email}' to role ADMIN.")
        else:
            db.add(
                User(
                    full_name=name,
                    email=email,
                    hashed_password=hash_password(password),
                    role="ADMIN",
                )
            )
            db.commit()
            print(f"Created ADMIN user '{email}'.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
