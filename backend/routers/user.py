from fastapi import APIRouter, Depends

from auth import get_current_user
from models import User
from schemas import UserOut

router = APIRouter(prefix="/api/user", tags=["user"])


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user).model_dump(by_alias=True)
