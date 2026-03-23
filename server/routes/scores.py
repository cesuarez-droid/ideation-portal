from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from typing import Optional
from database import get_db
import models, auth

router = APIRouter(prefix="/ideas", tags=["scores"])

class ScoreIn(BaseModel):
    feasibility: float = Field(..., ge=1, le=10)
    impact: float = Field(..., ge=1, le=10)
    innovation: float = Field(..., ge=1, le=10)
    comment: Optional[str] = ""

@router.post("/{idea_id}/score")
def score_idea(idea_id: int, body: ScoreIn, db: Session = Depends(get_db),
               current_user: models.User = Depends(auth.require_role(models.Role.PANEL, models.Role.ADMIN))):
    idea = db.query(models.Idea).filter(models.Idea.id == idea_id).first()
    if not idea: raise HTTPException(404, "Idea not found")
    if idea.status == models.IdeaStatus.DRAFT: raise HTTPException(400, "Idea not yet submitted")
    existing = db.query(models.Score).filter(
        models.Score.idea_id == idea_id,
        models.Score.panel_member_id == current_user.id
    ).first()
    if existing:
        for k, v in body.model_dump().items(): setattr(existing, k, v)
        db.commit(); db.refresh(existing); score = existing
    else:
        score = models.Score(idea_id=idea_id, panel_member_id=current_user.id, **body.model_dump())
        db.add(score); db.commit(); db.refresh(score)
    if idea.status == models.IdeaStatus.SUBMITTED:
        idea.status = models.IdeaStatus.EVALUATED
        db.commit()
    return {"id": score.id, "feasibility": score.feasibility, "impact": score.impact,
            "innovation": score.innovation, "comment": score.comment,
            "panel_member": current_user.name}

@router.get("/{idea_id}/scores")
def get_scores(idea_id: int, db: Session = Depends(get_db),
               current_user: models.User = Depends(auth.require_role(models.Role.PANEL, models.Role.ADMIN))):
    scores = db.query(models.Score).filter(models.Score.idea_id == idea_id).all()
    return [{"id": s.id, "feasibility": s.feasibility, "impact": s.impact,
             "innovation": s.innovation, "comment": s.comment,
             "panel_member": s.panel_member.name, "scored_at": s.scored_at.isoformat()} for s in scores]
