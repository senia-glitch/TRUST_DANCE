from fastapi import APIRouter, Depends, HTTPException
from core import run

from app.access import allow
from app.scenarios.system import ProbeDTO, ProbeResult

router = APIRouter(tags=['system'])


@router.get('/ready', response_model=ProbeResult, dependencies=[Depends(allow('system.ready'))])
async def ready():
    try:
        return await run('system.ready', ProbeDTO())
    except Exception:
        # Do not expose database URLs, SQL parameters or driver diagnostics.
        raise HTTPException(status_code=503, detail='Service unavailable') from None
