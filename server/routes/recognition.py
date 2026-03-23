from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models, auth
from routes.dashboard import compute_leaderboard

router = APIRouter(prefix="/recognition", tags=["recognition"])

@router.post("")
def award_recognition(db: Session = Depends(get_db),
                      current_user: models.User = Depends(auth.require_role(models.Role.ADMIN))):
    # Clear existing
    db.query(models.Recognition).delete()
    db.commit()
    leaderboard = compute_leaderboard(db)
    top3 = [x for x in leaderboard if x["score_count"] > 0][:3]
    if not top3:
        raise HTTPException(400, "No scored ideas to recognize")
    for rank, entry in enumerate(top3, start=1):
        db.add(models.Recognition(idea_id=entry["id"], rank=rank))
    db.commit()
    return {"message": f"Recognized top {len(top3)} ideas", "winners": top3}

@router.get("")
def get_recognition(db: Session = Depends(get_db),
                    current_user: models.User = Depends(auth.get_current_user)):
    recs = db.query(models.Recognition).order_by(models.Recognition.rank).all()
    return [{"rank": r.rank, "idea_id": r.idea_id, "title": r.idea.title,
             "author": r.idea.author.name, "awarded_at": r.awarded_at.isoformat()} for r in recs]
