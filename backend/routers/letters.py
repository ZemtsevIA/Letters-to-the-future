from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import Letter, User
from schemas import CreateLetterRequest, LetterDetailOut, LetterOut

router = APIRouter(prefix="/api/letters", tags=["letters"])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_letter(body: CreateLetterRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        deliver_at = datetime.fromisoformat(body.deliver_at)
        if deliver_at.tzinfo is None:
            deliver_at = deliver_at.replace(tzinfo=timezone.utc)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid date format")

    letter = Letter(
        title=body.title,
        body=body.body,
        deliver_at=deliver_at,
        user_id=current_user.id,
    )
    db.add(letter)
    db.commit()
    db.refresh(letter)
    return LetterOut.model_validate(letter).model_dump(by_alias=True)


@router.get("")
def list_letters(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    letters = db.query(Letter).filter(Letter.user_id == current_user.id).order_by(Letter.created_at.desc()).all()
    for letter in letters:
        if not letter.is_delivered and letter.deliver_at <= now:
            letter.is_delivered = True
    db.commit()
    return [LetterOut.model_validate(l).model_dump(by_alias=True) for l in letters]


@router.get("/read/{token}")
def read_letter_by_token(token: str, db: Session = Depends(get_db)):
    letter = db.query(Letter).filter(Letter.read_token == token).first()
    if not letter:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Letter not found")

    now = datetime.now(timezone.utc)
    if letter.deliver_at > now:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Delivery date has not arrived yet")

    if not letter.is_delivered:
        letter.is_delivered = True
        db.commit()

    return LetterDetailOut.model_validate(letter).model_dump(by_alias=True)
