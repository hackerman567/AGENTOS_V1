from pydantic import BaseModel
from typing import Dict, List, Optional
from datetime import datetime

class EmotionalMemoryEntry(BaseModel):
    timestamp: datetime
    session_id: str
    emotion: str
    intent: str
    pipeline_id: Optional[str] = None
    agent_that_caused_friction: Optional[str] = None
    was_resolved: bool
    resolution_time_seconds: Optional[int] = None

class FrictionPattern(BaseModel):
    trigger: str
    frustration_count: int
    avg_resolution_time: float
    recommendation: str

class ConversationDNA(BaseModel):
    dominant_emotion: str
    risk_tolerance: str
    preferred_verbosity: float
    decision_speed: str
    trust_pattern: str
    dna_summary: str

class EmotionalMemoryService:
    def __init__(self):
        self._store: Dict[str, List[EmotionalMemoryEntry]] = {}

    def _ensure_user(self, user_id: str) -> None:
        if user_id not in self._store:
            self._store[user_id] = []

    def record_interaction(self, user_id: str, emotion: str, intent: str, 
                           pipeline_id: Optional[str], agent_id: Optional[str], 
                           resolved: bool, resolution_time: Optional[int]) -> None:
        """Saves a new interaction to the emotional memory store."""
        self._ensure_user(user_id)
        entry = EmotionalMemoryEntry(
            timestamp=datetime.utcnow(),
            session_id="mem_sys",
            emotion=emotion,
            intent=intent,
            pipeline_id=pipeline_id,
            agent_that_caused_friction=agent_id,
            was_resolved=resolved,
            resolution_time_seconds=resolution_time
        )
        self._store[user_id].append(entry)

    def get_friction_patterns(self, user_id: str) -> List[FrictionPattern]:
        """Analyzes memories to find repeated causes of frustration."""
        self._ensure_user(user_id)
        triggers = {}
        for entry in self._store[user_id]:
            if entry.emotion == "frustrated" and entry.agent_that_caused_friction:
                ag = entry.agent_that_caused_friction
                if ag not in triggers:
                    triggers[ag] = []
                if entry.resolution_time_seconds is not None:
                    triggers[ag].append(entry.resolution_time_seconds)
                    
        patterns = []
        for agent, times in triggers.items():
            if len(times) > 0:
                avg = sum(times) / len(times)
                patterns.append(FrictionPattern(
                    trigger=agent,
                    frustration_count=len(times),
                    avg_resolution_time=avg,
                    recommendation=f"Pre-validate {agent} aggressively to prevent repeated frustration."
                ))
        return patterns

    def get_proactive_warning(self, user_id: str, pipeline_about_to_run: List[str]) -> Optional[str]:
        """Identifies historical dangers in agents before they run."""
        patterns = self.get_friction_patterns(user_id)
        for p in patterns:
            if p.trigger in pipeline_about_to_run:
                return f"Last time {p.trigger} ran, you needed {p.frustration_count} retries. Want me to pre-validate it in sandbox first?"
        return None

    def build_conversation_dna(self, user_id: str) -> ConversationDNA:
        """Builds a holistic model of user behavioral habits."""
        self._ensure_user(user_id)
        entries = self._store[user_id]
        if not entries:
            return ConversationDNA(
                dominant_emotion="neutral", risk_tolerance="medium",
                preferred_verbosity=0.5, decision_speed="medium",
                trust_pattern="balanced", dna_summary="New user with default profiles."
            )
            
        emotions = [e.emotion for e in entries]
        dom_emo = max(set(emotions), key=emotions.count)
        
        sandbox_skip_rate = 0.0 # Mock hook for future implementation
        
        if dom_emo == "frustrated":
            risk_tolerance = "low"
        elif sandbox_skip_rate > 0.5 and dom_emo == "confident":
            risk_tolerance = "high"
        elif 0.2 <= sandbox_skip_rate <= 0.5:
            risk_tolerance = "medium"
        else:
            risk_tolerance = "medium"
        
        return ConversationDNA(
            dominant_emotion=dom_emo,
            risk_tolerance=risk_tolerance,
            preferred_verbosity=0.5,
            decision_speed="fast",
            trust_pattern="aggressive",
            dna_summary=f"User skews {dom_emo} with fast execution patterns."
        )

memory_hub = EmotionalMemoryService()
