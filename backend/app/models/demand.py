from sqlalchemy import Column, Date, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from app.database import Base


class PassengerDemand(Base):
    __tablename__ = "passenger_demand"

    id = Column(Integer, primary_key=True, index=True)
    route_id = Column(
        Integer,
        ForeignKey("routes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    date = Column(Date, nullable=False, index=True)
    time_window = Column(String(32), nullable=False, index=True)
    passenger_count = Column(Integer, nullable=False)

    route = relationship("Route", back_populates="demands")
