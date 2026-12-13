from fastapi import APIRouter, Depends, Path, Response
from core import run

from app.access import Principal, allow
from app.scenarios.projects import (CreateProjectDTO, OwnerDTO, ProjectFields, ProjectListResponse,
                                    ProjectRefDTO, ProjectResponse, UpdateProjectDTO)

router = APIRouter(tags=['projects'])
prefix = '/projects'


@router.get('', response_model=ProjectListResponse)
async def list_projects(principal: Principal = Depends(allow('projects.list'))):
    return await run('projects.list', OwnerDTO(user_id=principal.user_id))


@router.post('', status_code=201, response_model=ProjectResponse)
async def create_project(fields: ProjectFields, principal: Principal = Depends(allow('projects.create'))):
    return await run('projects.create', CreateProjectDTO(user_id=principal.user_id, **fields.model_dump()))


@router.get('/{project_id}', response_model=ProjectResponse)
async def get_project(project_id: int = Path(gt=0), principal: Principal = Depends(allow('projects.get'))):
    return await run('projects.get', ProjectRefDTO(user_id=principal.user_id, project_id=project_id))


@router.put('/{project_id}', response_model=ProjectResponse)
async def update_project(fields: ProjectFields, project_id: int = Path(gt=0),
                         principal: Principal = Depends(allow('projects.update'))):
    return await run('projects.update', UpdateProjectDTO(user_id=principal.user_id, project_id=project_id,
                                                         **fields.model_dump()))


@router.delete('/{project_id}', status_code=204)
async def delete_project(project_id: int = Path(gt=0), principal: Principal = Depends(allow('projects.delete'))):
    await run('projects.delete', ProjectRefDTO(user_id=principal.user_id, project_id=project_id))
    return Response(status_code=204)
