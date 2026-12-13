"""Projects artifact: the user's editor projects (scene, actors, timeline) stored as a JSON document."""
import json
from datetime import datetime, timezone
from typing import Any

from core import BaseScenario, NotFoundError, ValidationError, register_scenario
from pydantic import BaseModel, Field, field_validator

MAX_DOCUMENT_BYTES = 2 * 1024 * 1024
MAX_PROJECTS_PER_USER = 200


class ProjectFields(BaseModel):
    """Editable project content; validated at the HTTP boundary."""
    name: str = Field(min_length=1, max_length=120)
    data: dict[str, Any]

    @field_validator('name')
    @classmethod
    def normalize_name(cls, value):
        value = ' '.join(value.split())
        if not value:
            raise ValueError('Укажите название проекта')
        return value

    @field_validator('data')
    @classmethod
    def limit_size(cls, value):
        if len(json.dumps(value, ensure_ascii=False).encode('utf-8')) > MAX_DOCUMENT_BYTES:
            raise ValueError('Проект слишком большой (больше 2 МБ)')
        return value


class CreateProjectDTO(ProjectFields):
    user_id: int = Field(gt=0)


class UpdateProjectDTO(ProjectFields):
    user_id: int = Field(gt=0)
    project_id: int = Field(gt=0)


class ProjectRefDTO(BaseModel):
    user_id: int = Field(gt=0)
    project_id: int = Field(gt=0)


class OwnerDTO(BaseModel):
    user_id: int = Field(gt=0)


class ProjectResponse(BaseModel):
    id: int
    name: str
    data: dict[str, Any]
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    items: list[ProjectResponse]


COLUMNS = 'id, name, data, created_at, updated_at'


def to_response(row) -> ProjectResponse:
    row = dict(row)
    if isinstance(row['data'], str):
        row['data'] = json.loads(row['data'])
    return ProjectResponse(**row)


def project_not_found():
    return NotFoundError('Проект не найден', code=2201)


@register_scenario('projects.list', dto=OwnerDTO, response=ProjectListResponse)
class ListProjects(BaseScenario):
    async def execute(self, dto):
        rows = await self._db.query(
            f'SELECT {COLUMNS} FROM projects WHERE user_id = :user_id ORDER BY updated_at DESC, id DESC',
            {'user_id': dto.user_id})
        return ProjectListResponse(items=[to_response(row) for row in rows])


@register_scenario('projects.create', dto=CreateProjectDTO, response=ProjectResponse)
class CreateProject(BaseScenario):
    async def execute(self, dto):
        now = datetime.now(timezone.utc)
        # Soft per-user limit checked in the same statement as the insert.
        rows = await self._db.query(
            'INSERT INTO projects (user_id, name, data, created_at, updated_at) '
            'SELECT :user_id, :name, CAST(:data AS JSONB), :now, :now '
            'WHERE (SELECT count(*) FROM projects WHERE user_id = :user_id) < :limit '
            f'RETURNING {COLUMNS}',
            {'user_id': dto.user_id, 'name': dto.name, 'data': json.dumps(dto.data, ensure_ascii=False),
             'now': now, 'limit': MAX_PROJECTS_PER_USER},
            channel='write')
        if not rows:
            raise ValidationError(f'Достигнут предел в {MAX_PROJECTS_PER_USER} проектов', code=2202)
        return to_response(rows[0])


@register_scenario('projects.get', dto=ProjectRefDTO, response=ProjectResponse)
class GetProject(BaseScenario):
    async def execute(self, dto):
        rows = await self._db.query(
            f'SELECT {COLUMNS} FROM projects WHERE id = :project_id AND user_id = :user_id',
            dto.model_dump())
        if not rows:
            raise project_not_found()
        return to_response(rows[0])


@register_scenario('projects.update', dto=UpdateProjectDTO, response=ProjectResponse)
class UpdateProject(BaseScenario):
    async def execute(self, dto):
        rows = await self._db.query(
            'UPDATE projects SET name = :name, data = CAST(:data AS JSONB), updated_at = :now '
            f'WHERE id = :project_id AND user_id = :user_id RETURNING {COLUMNS}',
            {'project_id': dto.project_id, 'user_id': dto.user_id, 'name': dto.name,
             'data': json.dumps(dto.data, ensure_ascii=False), 'now': datetime.now(timezone.utc)},
            channel='write')
        if not rows:
            raise project_not_found()
        return to_response(rows[0])


@register_scenario('projects.delete', dto=ProjectRefDTO)
class DeleteProject(BaseScenario):
    async def execute(self, dto):
        rows = await self._db.query(
            'DELETE FROM projects WHERE id = :project_id AND user_id = :user_id RETURNING id',
            dto.model_dump(), channel='write')
        if not rows:
            raise project_not_found()
