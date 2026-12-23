from sqlalchemy import Column, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from app.database import Base


class Bus(Base):
    __tablename__ = "buses"

    id = Column(Integer, primary_key=True, index=True)
    bus_number = Column(String(32), unique=True, nullable=False, index=True)
    capacity = Column(Integer, nullable=False)
    status = Column(String(32), nullable=False, default="Available")
    assigned_route_id = Column(
        Integer,
        ForeignKey("routes.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    assigned_route = relationship("Route", back_populates="buses")
