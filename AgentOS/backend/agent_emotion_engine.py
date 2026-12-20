from typing import Dict, List, Optional, Any
from datetime import datetime
from pydantic import BaseModel

class AgentEmotionalState(BaseModel):
    agent_id: str
    current_emotion: str = "NEUTRAL"
    success_count: int = 0
    failure_count: int = 0
    request_count: int = 0
    error_rate: float = 0.0
    last_updated: datetime
    emotion_history: List[str] = []
    behavioral_modifiers: Dict[str, Any] = {
        "requires_sandbox_before_run": False,
        "skip_validation": False,
        "request_human_approval": False,
        "confidence_multiplier": 1.0
    }

class AgentEmotionEngine:
    def __init__(self):
        self._store: Dict[str, AgentEmotionalState] = {}

    def _ensure_agent(self, agent_id: str) -> None:
        if agent_id not in self._store:
            self._store[agent_id] = AgentEmotionalState(agent_id=agent_id, last_updated=datetime.utcnow())

    def record_success(self, agent_id: str) -> AgentEmotionalState:
        """Records a successful agent execution."""
        self._ensure_agent(agent_id)
        self._store[agent_id].success_count += 1
        return self.calculate_emotion(agent_id)

    def record_failure(self, agent_id: str, error_type: Optional[str] = None) -> AgentEmotionalState:
        """Records an agent failure."""
        self._ensure_agent(agent_id)
        self._store[agent_id].failure_count += 1
        return self.calculate_emotion(agent_id)

    def record_request(self, agent_id: str) -> None:
        """Increments agent request counter."""
        self._ensure_agent(agent_id)
        self._store[agent_id].request_count += 1

    def get_agent_emotion(self, agent_id: str) -> AgentEmotionalState:
        """Returns the current state of an agent."""
        self._ensure_agent(agent_id)
        return self._store[agent_id]

    def get_behavioral_modifiers(self, agent_id: str) -> dict:
        """Returns the dynamic behavioral modifiers for an agent."""
        self._ensure_agent(agent_id)
        return self._store[agent_id].behavioral_modifiers

    def calculate_emotion(self, agent_id: str) -> AgentEmotionalState:
        """Re-evaluates the active emotion based on statistical rules."""
        state = self._store[agent_id]
        total = state.success_count + state.failure_count
        if total > 0:
            state.error_rate = state.failure_count / total
            success_rate = state.success_count / total
        else:
            success_rate = 1.0
            
        previous_emotion = state.current_emotion
        new_emotion = "NEUTRAL"
        
        if state.error_rate > 0.2 and state.request_count > 1000:
            new_emotion = "BURNT_OUT"
        elif state.failure_count >= 2: # simplifies 'recent failures'
            new_emotion = "ANXIOUS"
        elif success_rate > 0.85 and total > 5:
            new_emotion = "CONFIDENT"
        elif previous_emotion == "BURNT_OUT" and state.error_rate < 0.1:
            new_emotion = "RECOVERING"
            
        if new_emotion != previous_emotion:
            state.emotion_history.append(new_emotion)
            if len(state.emotion_history) > 10:
                state.emotion_history.pop(0)
                
        state.current_emotion = new_emotion
        state.last_updated = datetime.utcnow()
        
        # Update Modifiers
        state.behavioral_modifiers = {
            "requires_sandbox_before_run": new_emotion in ["ANXIOUS", "BURNT_OUT"],
            "skip_validation": new_emotion == "CONFIDENT",
            "request_human_approval": new_emotion == "BURNT_OUT",
            "confidence_multiplier": 0.6 if new_emotion == "ANXIOUS" else 1.2 if new_emotion == "CONFIDENT" else 0.3 if new_emotion == "BURNT_OUT" else 1.0
        }
        
        self._store[agent_id] = state
        return state

    def get_swarm_mood(self, agent_ids: List[str]) -> dict:
        """Aggregates all passed agent emotions into one swarm state."""
        anxious_count = 0
        burnt_out_count = 0
        confident_count = 0
        burnt_out_list = []
        
        for aid in agent_ids:
            state = self.get_agent_emotion(aid)
            if state.current_emotion == "ANXIOUS":
                anxious_count += 1
            elif state.current_emotion == "BURNT_OUT":
                burnt_out_count += 1
                burnt_out_list.append(aid)
            elif state.current_emotion == "CONFIDENT":
                confident_count += 1
                
        total_agents = len(agent_ids) if agent_ids else 1
        anxiety_index = (anxious_count + (burnt_out_count * 2)) / total_agents
        
        # Mood Logic
        if burnt_out_count >= 1:
            mood = "Critical"
            rec = "Critical swarm state. Block deployment and page on-call."
        elif anxious_count >= 2:
            mood = "Stressed"
            rec = "Swarm stress detected. Sandbox retest recommended."
        elif anxious_count == 1:
            # Assuming rest are neutral for this simple condition check as requested
            mood = "Mild Tension"
            rec = "One or more agents under stress. Monitor before next deploy."
        elif confident_count == len(agent_ids) and total_agents > 0:
            mood = "Optimal"
            rec = "Swarm at peak performance. Fast-track deployment approved."
        else:
            mood = "Neutral"
            rec = "Swarm operating normally. All clear."
            
        return {
            "overall_mood": mood,
            "anxiety_index": anxiety_index,
            "confidence_index": confident_count / total_agents,
            "burnt_out_agents": burnt_out_list,
            "recommendation": rec
        }

engine = AgentEmotionEngine()
