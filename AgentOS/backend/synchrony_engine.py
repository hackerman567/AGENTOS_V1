from pydantic import BaseModel
from typing import Dict, List, Optional
from datetime import datetime

class Intervention(BaseModel):
    required: bool
    type: str # none / friction_increase / human_review / auto_sandbox / block_deploy
    message: str

class SynchronyReport(BaseModel):
    score: int
    label: str
    user_state: str
    pipeline_state: str
    risk_flags: List[str]
    intervention: Intervention

class SynchronyEngine:
    def calculate_synchrony(self, user_emotion: str, user_confidence: float,
                            pipeline_swarm_mood: dict, active_agent_emotions: List[dict]) -> SynchronyReport:
        """Calculates a live alignment score between user state and executing agents."""
        score = 100
        flags = []
        
        swarm_anxiety = pipeline_swarm_mood.get("anxiety_index", 0.0)
        
        has_anxious = any(a.get("current_emotion") == "ANXIOUS" for a in active_agent_emotions)
        has_burnt_out = any(a.get("current_emotion") == "BURNT_OUT" for a in active_agent_emotions)
        
        # Risk Flags Generation
        if has_anxious:
            flags.append("Anxious agent detected in pipeline — silent failure risk is elevated")
        if user_emotion == "confident" and has_anxious:
            flags.append("User expects fast execution but agents are in self-doubt mode — mismatch detected")
        if swarm_anxiety > 0.4:
            flags.append("Pipeline swarm stress above threshold — recommend sandbox retest before deploy")
            
        any_failure_count = sum(a.get("failure_count", 0) for a in active_agent_emotions)
        if user_emotion == "frustrated" and any_failure_count > 1:
            flags.append("Repeated failures with frustrated user — escalation path should be offered immediately")
            
        # Score Deductions
        if has_anxious and user_emotion == "frustrated":
            score -= 30
        if has_burnt_out:
            score -= 40
        if swarm_anxiety > 0.5:
            score -= 20
        if user_emotion == "frustrated":
            score -= 25
        if user_confidence < 0.6:
            score -= 10
            
        all_confident = True if active_agent_emotions else False
        for a in active_agent_emotions:
            if a.get('current_emotion') != 'CONFIDENT':
                all_confident = False
        if all_confident and user_emotion == "confident":
            score += 10
            
        score = max(0, min(100, score))
        
        # Intervention Thresholds
        if score >= 70:
            intervention = Intervention(required=False, type="none", message="No intervention needed.")
            label = "In Sync"
        elif 45 <= score < 70:
            intervention = Intervention(required=True, type="friction_increase", message="Adding confirmation steps quietly.")
            label = "Mild Tension"
        elif 20 <= score < 45:
            intervention = Intervention(required=True, type="human_review", message="Flagging for human-in-the-loop review.")
            label = "High Tension"
        else:
            intervention = Intervention(required=True, type="block_deploy", message="Hard stop. Swarm heavily misaligned with intent.")
            label = "Critical Misalignment"
            
        return SynchronyReport(
            score=score,
            label=label,
            user_state=user_emotion,
            pipeline_state=pipeline_swarm_mood.get("overall_mood", "neutral"),
            risk_flags=flags,
            intervention=intervention
        )

synchrony = SynchronyEngine()
