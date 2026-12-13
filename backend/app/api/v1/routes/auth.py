from fastapi import APIRouter, Depends
from core import run

from app.access import allow
from app.scenarios.accounts import LoginDTO, RegisterDTO, SessionResponse

router = APIRouter(tags=['auth'])
prefix = '/auth'


@router.post('/register', status_code=201, response_model=SessionResponse,
             dependencies=[Depends(allow('auth.register'))])
async def register(dto: RegisterDTO):
    return await run('accounts.register', dto)


@router.post('/login', response_model=SessionResponse, dependencies=[Depends(allow('auth.login'))])
async def login(dto: LoginDTO):
    return await run('accounts.login', dto)
