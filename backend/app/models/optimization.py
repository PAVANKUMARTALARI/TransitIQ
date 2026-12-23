from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Integer, String, Text
from app.database import Base


class OptimizationResult(Base):
    __tablename__ = "optimization_results"

    id = Column(Integer, primary_key=True, index=True)
    status = Column(String(32), nullable=False)
    target_date = Column(String(32), nullable=False)
    time_window = Column(String(32), nullable=False)
    fleet_size = Column(Integer, nullable=False)
    bus_capacity = Column(Integer, nullable=False)
    result_json = Column(Text, nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
