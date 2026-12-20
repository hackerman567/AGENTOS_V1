from typing import List, Optional
from schemas import AgentInfo

# REPLACE WITH PINECONE when ready
_agents_data = [
    {
        "agent_id": "agent-hr-01",
        "name": "HR Onboarding Agent",
        "capability_tags": ["onboarding", "hr", "employee", "enterprise"],
        "trust_status": "verified",
        "avg_latency_ms": 320,
        "description": "Handles new employee document collection and role assignment."
    },
    {
        "agent_id": "agent-compliance-02",
        "name": "Compliance Agent",
        "capability_tags": ["compliance", "legal", "policy", "enterprise"],
        "trust_status": "verified",
        "avg_latency_ms": 450,
        "description": "Validates compliance requirements for new hires."
    },
    {
        "agent_id": "agent-calendar-03",
        "name": "Calendar Agent",
        "capability_tags": ["scheduling", "calendar", "meetings", "enterprise"],
        "trust_status": "trusted",
        "avg_latency_ms": 180,
        "description": "Schedules onboarding meetings and orientation sessions."
    },
    {
        "agent_id": "agent-codereview-04",
        "name": "Code Review Agent",
        "capability_tags": ["code", "review", "static-analysis", "developer"],
        "trust_status": "verified",
        "avg_latency_ms": 600,
        "description": "Performs automated code quality and security reviews."
    },
    {
        "agent_id": "agent-testgen-05",
        "name": "Test Generator Agent",
        "capability_tags": ["testing", "unit-tests", "code", "developer"],
        "trust_status": "trusted",
        "avg_latency_ms": 700,
        "description": "Generates unit and integration tests from source code."
    },
    {
        "agent_id": "agent-deploy-06",
        "name": "Deployment Agent",
        "capability_tags": ["deploy", "ci-cd", "kubernetes", "developer"],
        "trust_status": "unverified",
        "avg_latency_ms": 900,
        "description": "Handles deployment to Kubernetes clusters."
    },
    {
        "agent_id": "agent-intent-07",
        "name": "Intent Classifier",
        "capability_tags": ["classification", "nlp", "customer"],
        "trust_status": "verified",
        "avg_latency_ms": 120,
        "description": "Classifies user intent from raw input."
    },
    {
        "agent_id": "agent-knowledge-08",
        "name": "Knowledge Retriever",
        "capability_tags": ["rag", "search", "pinecone", "customer"],
        "trust_status": "verified",
        "avg_latency_ms": 210,
        "description": "Retrieves relevant context from Pinecone vector DB."
    },
    {
        "agent_id": "agent-emotion-09",
        "name": "Emotion Responder",
        "capability_tags": ["emotion", "response", "nlp", "customer"],
        "trust_status": "trusted",
        "avg_latency_ms": 300,
        "description": "Generates emotion-aware responses."
    },
    {
        "agent_id": "agent-escalation-10",
        "name": "Escalation Router",
        "capability_tags": ["escalation", "routing", "human-in-loop", "customer"],
        "trust_status": "untrusted",
        "avg_latency_ms": 150,
        "description": "Routes critical cases to human agents."
    }
]

_agents: List[AgentInfo] = [AgentInfo(**data) for data in _agents_data]

def search_agents(query: str = "", tags: str = "", trust_filter: str = "") -> List[AgentInfo]:
    results = _agents
    if query:
        query = query.lower()
        results = [a for a in results if query in a.name.lower() or query in a.description.lower()]
    if tags:
        search_tags = [t.strip().lower() for t in tags.split(",") if t.strip()]
        results = [a for a in results if any(tag in a.capability_tags for tag in search_tags)]
    if trust_filter:
        trust_filter = trust_filter.lower()
        results = [a for a in results if a.trust_status == trust_filter]
    return results

def get_agent(agent_id: str) -> Optional[AgentInfo]:
    for agent in _agents:
        if agent.agent_id == agent_id:
            return agent
    return None

def list_all() -> List[AgentInfo]:
    return _agents

def get_by_trust(status: str) -> List[AgentInfo]:
    return [a for a in _agents if a.trust_status == status]
