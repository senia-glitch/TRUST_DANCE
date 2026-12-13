from pydantic import BaseModel
from core import BaseScenario, register_scenario


class ProbeDTO(BaseModel):
    pass


class ProbeResult(BaseModel):
    status: str


@register_scenario('system.ready', dto=ProbeDTO, response=ProbeResult)
class Readiness(BaseScenario):
    async def execute(self, dto):
        rows = await self._db.query('SELECT 1 AS ready', {})
        if not rows or rows[0]['ready'] != 1:
            raise RuntimeError('Database readiness failed')
        return ProbeResult(status='ready')
