from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from database import get_db
import models, auth

router = APIRouter(prefix="/ideas", tags=["ideas"])

class IdeaIn(BaseModel):
    title: str
    description: str
    category: str
    tags: Optional[str] = ""

def idea_out(idea):
    avg = lambda scores, field: round(sum(getattr(s, field) for s in scores) / len(scores), 2) if scores else None
    scores = idea.scores
    return {
        "id": idea.id, "title": idea.title, "description": idea.description,
        "category": idea.category, "tags": idea.tags, "status": idea.status,
        "author": {"id": idea.author.id, "name": idea.author.name},
        "created_at": idea.created_at.isoformat(),
        "score_count": len(scores),
        "avg_feasibility": avg(scores, "feasibility"),
        "avg_impact": avg(scores, "impact"),
        "avg_innovation": avg(scores, "innovation"),
        "avg_total": round((avg(scores, "feasibility") or 0) + (avg(scores, "impact") or 0) + (avg(scores, "innovation") or 0), 2) if scores else None,
        "recognition": {"rank": idea.recognition.rank} if idea.recognition else None,
    }

@router.get("")
def list_ideas(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    ideas = db.query(models.Idea).all()
    # Employees only see submitted/evaluated; panel/admin see all
    if current_user.role == models.Role.EMPLOYEE:
        ideas = [i for i in ideas if i.status != models.IdeaStatus.DRAFT or i.author_id == current_user.id]
    return [idea_out(i) for i in ideas]

@router.post("", status_code=201)
def create_idea(body: IdeaIn, db: Session = Depends(get_db),
                current_user: models.User = Depends(auth.get_current_user)):
    idea = models.Idea(**body.model_dump(), author_id=current_user.id)
    db.add(idea); db.commit(); db.refresh(idea)
    return idea_out(idea)

@router.get("/{idea_id}")
def get_idea(idea_id: int, db: Session = Depends(get_db),
             current_user: models.User = Depends(auth.get_current_user)):
    idea = db.query(models.Idea).filter(models.Idea.id == idea_id).first()
    if not idea: raise HTTPException(404, "Idea not found")
    return idea_out(idea)

@router.put("/{idea_id}")
def update_idea(idea_id: int, body: IdeaIn, db: Session = Depends(get_db),
                current_user: models.User = Depends(auth.get_current_user)):
    idea = db.query(models.Idea).filter(models.Idea.id == idea_id).first()
    if not idea: raise HTTPException(404, "Idea not found")
    if idea.author_id != current_user.id: raise HTTPException(403, "Not your idea")
    if idea.status != models.IdeaStatus.DRAFT: raise HTTPException(400, "Can only edit drafts")
    for k, v in body.model_dump().items(): setattr(idea, k, v)
    db.commit(); db.refresh(idea)
    return idea_out(idea)

@router.post("/{idea_id}/submit")
def submit_idea(idea_id: int, db: Session = Depends(get_db),
                current_user: models.User = Depends(auth.get_current_user)):
    idea = db.query(models.Idea).filter(models.Idea.id == idea_id).first()
    if not idea: raise HTTPException(404, "Idea not found")
    if idea.author_id != current_user.id: raise HTTPException(403, "Not your idea")
    if idea.status != models.IdeaStatus.DRAFT: raise HTTPException(400, "Already submitted")
    idea.status = models.IdeaStatus.SUBMITTED
    db.commit(); db.refresh(idea)
    return idea_out(idea)
