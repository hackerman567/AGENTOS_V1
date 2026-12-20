from pydantic import BaseModel, ConfigDict, Field
from typing import List, Optional, Literal, Dict, Any

class RawTextSignals(BaseModel):
    tone: str
    typing_rhythm: str

class EmotionContext(BaseModel):
    detected_emotion: Literal["frustrated", "curious", "confident", "confused", "neutral"]
    emotion_confidence: float
    sentiment_score: float
    classifier_latency_ms: int
    raw_text_signals: RawTextSignals

class PreferenceVector(BaseModel):
    verbosity: float
    technicality: float
    empathy_weight: float

class InteractionHistoryItem(BaseModel):
    intent: str
    emotion: str
    timestamp: str

class UserProfile(BaseModel):
    user_id: str
    user_role: Literal["developer", "admin", "enterprise_user", "guest"]
    preference_vector: PreferenceVector
    interaction_history: List[InteractionHistoryItem] = []
    adaptive_mode: bool = True

class AgentInfo(BaseModel):
    agent_id: str
    name: str
    capability_tags: List[str]
    trust_status: Literal["verified", "trusted", "unverified", "untrusted"]
    avg_latency_ms: int
    description: str

class PipelineContext(BaseModel):
    active_pipeline_id: Optional[str] = None
    dag_state: Optional[Dict[str, Any]] = None
    last_executed_node: Optional[str] = None
    error_context: Optional[str] = None

class Intent(BaseModel):
    primary: str
    secondary: Optional[str] = None
    confidence: float

class AgentOSRequest(BaseModel):
    session_id: str
    user_profile: UserProfile
    emotion_context: EmotionContext
    user_message: str
    intent: Intent
    pipeline_context: PipelineContext
    available_agents: List[AgentInfo] = []
    response_schema: Literal["emotion_response", "pipeline_recommendation", "agent_discovery", "error_recovery", "sandbox_report"]
    max_tokens: int = 1024
    
class AgentOSResponse(BaseModel):
    session_id: str
    schema_type: str
    payload: Dict[str, Any]
    processing_time_ms: int
    emotion_applied: str
    confidence: str
