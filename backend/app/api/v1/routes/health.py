from fastapi import APIRouter, Depends

from app.access import allow

router = APIRouter(tags=['system'])


@router.get('/health', dependencies=[Depends(allow('system.health'))])
def health():
    return {'status': 'ok'}
