from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
import models, auth

router = APIRouter(tags=["dashboard"])

def compute_leaderboard(db):
    ideas = db.query(models.Idea).filter(models.Idea.status != models.IdeaStatus.DRAFT).all()
    result = []
    for idea in ideas:
        scores = idea.scores
        if not scores:
            result.append({"id": idea.id, "title": idea.title, "category": idea.category,
                           "author": idea.author.name, "score_count": 0,
                           "avg_feasibility": 0, "avg_impact": 0, "avg_innovation": 0, "avg_total": 0,
                           "recognition": None})
            continue
        n = len(scores)
        f = round(sum(s.feasibility for s in scores) / n, 2)
        i = round(sum(s.impact for s in scores) / n, 2)
        v = round(sum(s.innovation for s in scores) / n, 2)
        result.append({"id": idea.id, "title": idea.title, "category": idea.category,
                       "author": idea.author.name, "score_count": n,
                       "avg_feasibility": f, "avg_impact": i, "avg_innovation": v,
                       "avg_total": round(f + i + v, 2),
                       "recognition": {"rank": idea.recognition.rank} if idea.recognition else None})
    return sorted(result, key=lambda x: x["avg_total"], reverse=True)

@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db),
              current_user: models.User = Depends(auth.get_current_user)):
    leaderboard = compute_leaderboard(db)
    total_ideas = db.query(models.Idea).count()
    total_submitted = db.query(models.Idea).filter(models.Idea.status != models.IdeaStatus.DRAFT).count()
    categories = db.query(models.Idea.category, func.count(models.Idea.id)).group_by(models.Idea.category).all()
    return {
        "stats": {"total_ideas": total_ideas, "submitted": total_submitted,
                  "drafts": total_ideas - total_submitted},
        "leaderboard": leaderboard,
        "by_category": [{"category": c, "count": n} for c, n in categories],
    }

@router.get("/analytics")
def analytics(db: Session = Depends(get_db),
              current_user: models.User = Depends(auth.get_current_user)):
    leaderboard = compute_leaderboard(db)
    top5 = leaderboard[:5]
    scored = [x for x in leaderboard if x["score_count"] > 0]
    avg_f = round(sum(x["avg_feasibility"] for x in scored) / len(scored), 2) if scored else 0
    avg_i = round(sum(x["avg_impact"] for x in scored) / len(scored), 2) if scored else 0
    avg_v = round(sum(x["avg_innovation"] for x in scored) / len(scored), 2) if scored else 0
    return {
        "top_ideas": top5,
        "dimension_averages": {"feasibility": avg_f, "impact": avg_i, "innovation": avg_v},
        "total_scored": len(scored),
    }
