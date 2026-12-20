import uuid
import datetime
from typing import Dict, List, Any, Optional

# REPLACE WITH POSTGRESQL when ready
_pipelines: Dict[str, Dict[str, Any]] = {}
_sandbox_reports: Dict[str, Dict[str, Any]] = {}

def create_pipeline(user_id: str, pipeline_name: str, dag_nodes: List[Dict[str, Any]], edges: Optional[List[Dict[str, Any]]] = None) -> str:
    pipeline_id = str(uuid.uuid4())
    _pipelines[pipeline_id] = {
        "pipeline_id": pipeline_id,
        "user_id": user_id,
        "pipeline_name": pipeline_name,
        "dag_nodes": dag_nodes,
        "edges": edges or [],
        "status": "draft",
        "created_at": datetime.datetime.utcnow().isoformat()
    }
    return pipeline_id

def get_pipeline(pipeline_id: str) -> Dict[str, Any]:
    return _pipelines.get(pipeline_id)

def list_pipelines(user_id: str) -> List[Dict[str, Any]]:
    return [p for p in _pipelines.values() if p["user_id"] == user_id]

def list_all_pipelines() -> List[Dict[str, Any]]:
    return list(_pipelines.values())

def update_pipeline(pipeline_id: str, pipeline_name: str, dag_nodes: List[Dict[str, Any]], edges: Optional[List[Dict[str, Any]]] = None) -> bool:
    if pipeline_id not in _pipelines:
        return False
    _pipelines[pipeline_id]["pipeline_name"] = pipeline_name
    _pipelines[pipeline_id]["dag_nodes"] = dag_nodes
    _pipelines[pipeline_id]["edges"] = edges or []
    _pipelines[pipeline_id]["updated_at"] = datetime.datetime.utcnow().isoformat()
    return True

def update_pipeline_status(pipeline_id: str, status: str) -> None:
    if pipeline_id in _pipelines:
        _pipelines[pipeline_id]["status"] = status

def save_sandbox_report(pipeline_id: str, report_dict: Dict[str, Any]) -> None:
    _sandbox_reports[pipeline_id] = report_dict

def get_sandbox_report(pipeline_id: str) -> Dict[str, Any]:
    return _sandbox_reports.get(pipeline_id)

def rollback_pipeline(pipeline_id: str) -> None:
    if pipeline_id in _pipelines:
        _pipelines[pipeline_id]["status"] = "rolled_back"
        _pipelines[pipeline_id]["rollback_timestamp"] = datetime.datetime.utcnow().isoformat()
