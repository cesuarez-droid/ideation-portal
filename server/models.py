import enum
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, ForeignKey, Enum, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from database import Base

class Role(str, enum.Enum):
    EMPLOYEE = "EMPLOYEE"
    PANEL = "PANEL"
    ADMIN = "ADMIN"

class IdeaStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    SUBMITTED = "SUBMITTED"
    EVALUATED = "EVALUATED"

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password = Column(String, nullable=False)
    role = Column(Enum(Role), default=Role.EMPLOYEE)
    ideas = relationship("Idea", back_populates="author")
    scores = relationship("Score", back_populates="panel_member")

class Idea(Base):
    __tablename__ = "ideas"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String, nullable=False)
    tags = Column(String, default="")
    status = Column(Enum(IdeaStatus), default=IdeaStatus.DRAFT)
    author_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    author = relationship("User", back_populates="ideas")
    scores = relationship("Score", back_populates="idea")
    recognition = relationship("Recognition", back_populates="idea", uselist=False)

class Score(Base):
    __tablename__ = "scores"
    __table_args__ = (UniqueConstraint("idea_id", "panel_member_id"),)
    id = Column(Integer, primary_key=True, index=True)
    idea_id = Column(Integer, ForeignKey("ideas.id"))
    panel_member_id = Column(Integer, ForeignKey("users.id"))
    feasibility = Column(Float, nullable=False)
    impact = Column(Float, nullable=False)
    innovation = Column(Float, nullable=False)
    comment = Column(Text, default="")
    scored_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    idea = relationship("Idea", back_populates="scores")
    panel_member = relationship("User", back_populates="scores")

class Recognition(Base):
    __tablename__ = "recognitions"
    id = Column(Integer, primary_key=True, index=True)
    idea_id = Column(Integer, ForeignKey("ideas.id"), unique=True)
    rank = Column(Integer, nullable=False)
    awarded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    idea = relationship("Idea", back_populates="recognition")
