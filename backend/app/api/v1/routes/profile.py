from fastapi import APIRouter, Depends
from core import run

from app.access import Principal, allow
from app.scenarios.accounts import ProfileChanges, ProfileResponse, UpdateProfileDTO, UserIdDTO

router = APIRouter(tags=['profile'])


@router.get('/me', response_model=ProfileResponse)
async def get_profile(principal: Principal = Depends(allow('profile.get'))):
    return await run('accounts.get_profile', UserIdDTO(user_id=principal.user_id))


@router.put('/me', response_model=ProfileResponse)
async def update_profile(changes: ProfileChanges, principal: Principal = Depends(allow('profile.update'))):
    return await run('accounts.update_profile', UpdateProfileDTO(user_id=principal.user_id, **changes.model_dump()))
