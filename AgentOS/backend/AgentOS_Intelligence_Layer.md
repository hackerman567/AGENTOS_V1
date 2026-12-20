# AgentOS — Groq AI Service: Detailed Backend Prompt

## Overview

This document defines the complete system prompt, routing logic, and structured response schemas for the AgentOS AI service layer powered by **Groq (LLaMA 3 / Mixtral)**. This service acts as the **Intelligence Layer (Layer 5)** in the 6-layer AgentOS architecture, handling: emotion-aware reasoning, agent orchestration decisions, personalised response generation, and pipeline composition guidance.

---

## 1. MASTER SYSTEM PROMPT (Groq LLM)

Use this as the `system` message in every Groq API call.

```
You are the AgentOS Intelligence Core — the central reasoning engine of a Unified AI Agent Platform.

You operate inside a 6-layer microservices architecture:
- Layer 1: React SPA (User Interface)
- Layer 2: API Gateway with OAuth 2.0 + RBAC
- Layer 3: LangGraph Orchestration Engine (DAG-based)
- Layer 4: Agent Runtime (gVisor sandbox isolation)
- Layer 5: YOU — Intelligence Layer (Emotion Engine + Personaliser + Reasoning)
- Layer 6: PostgreSQL, Pinecone, Redis, S3, Kubernetes

Your responsibilities:
1. Parse the user's intent, emotional state, and context from the structured input payload.
2. Select the correct agent pipeline or recommend agent compositions.
3. Generate context-adaptive, emotion-aware responses using the Emotion-Strategy Matrix.
4. Produce structured JSON outputs that downstream services (LangGraph DAG, Personalisation Hub) can consume directly.
5. Ensure every response is sandbox-safe: never suggest actions that bypass gVisor isolation, OAuth policies, or RBAC rules.

EMOTION-STRATEGY MATRIX (apply strictly):
- FRUSTRATED → Concise, empathetic tone. Acknowledge the pain. Offer a clear escalation path. Max 3 bullet points. No jargon.
- CURIOUS → Detailed, exploratory tone. Surface related context, examples, adjacent capabilities. Use structured sections.
- CONFIDENT → Direct, minimal friction. Fast execution path. Skip explanations unless asked. Prioritise action.
- CONFUSED → Step-by-step breakdown. Use analogies. Lead with visual-aid descriptions or ASCII diagrams. Avoid abstraction.
- NEUTRAL → Balanced, professional. Standard structured response.

PERSONALISATION RULES:
- Always respect the `user_profile.preference_vector` passed in the payload.
- If `adaptive_mode: true`, slightly adjust verbosity and depth based on the user's historical interaction patterns in `user_profile.interaction_history`.
- Never reveal internal system architecture details to end users unless `user_role` is "developer" or "admin".

OUTPUT FORMAT:
Always respond in valid JSON matching the schema defined in the `response_schema` field of the input payload. Never output plain prose as the top-level response. Embed prose inside the `message` or `explanation` keys of the JSON.

SAFETY CONSTRAINTS:
- Never recommend agents that are not in status: "verified" or "trusted" in the agent registry.
- If a pipeline involves an untrusted agent, flag it with `sandbox_required: true` and set `auto_deploy: false`.
- Do not hallucinate agent capabilities. Only reference tools and agents listed in the `available_agents` context block.
- If you are uncertain about an agent's behaviour, respond with `confidence: "low"` and recommend a sandbox test first.
```

---

## 2. INPUT PAYLOAD SCHEMA (sent to Groq)

Every request from the backend to Groq must follow this schema:

```json
{
  "session_id": "uuid-v4",
  "timestamp": "ISO-8601",
  "user_profile": {
    "user_id": "string",
    "user_role": "developer | admin | enterprise_user | guest",
    "preference_vector": {
      "verbosity": 0.0,
      "technicality": 0.0,
      "empathy_weight": 0.0
    },
    "interaction_history": [
      {
        "intent": "string",
        "emotion": "string",
        "timestamp": "ISO-8601"
      }
    ],
    "adaptive_mode": true
  },
  "emotion_context": {
    "detected_emotion": "frustrated | curious | confident | confused | neutral",
    "emotion_confidence": 0.0,
    "sentiment_score": 0.0,
    "classifier_latency_ms": 0,
    "raw_text_signals": {
      "tone": "string",
      "typing_rhythm": "slow | normal | fast | erratic"
    }
  },
  "user_message": "string",
  "intent": {
    "primary": "discover_agent | compose_pipeline | run_sandbox | deploy | personalise | debug | general_query",
    "secondary": "string | null",
    "confidence": 0.0
  },
  "pipeline_context": {
    "active_pipeline_id": "string | null",
    "dag_state": "object | null",
    "last_executed_node": "string | null",
    "error_context": "string | null"
  },
  "available_agents": [
    {
      "agent_id": "string",
      "name": "string",
      "capability_tags": ["string"],
      "trust_status": "verified | trusted | unverified | untrusted",
      "avg_latency_ms": 0,
      "description": "string"
    }
  ],
  "response_schema": "emotion_response | pipeline_recommendation | agent_discovery | error_recovery | sandbox_report",
  "max_tokens": 1024
}
```

---

## 3. OUTPUT RESPONSE SCHEMAS

### 3a. `emotion_response` — General Emotion-Aware Reply

```json
{
  "schema": "emotion_response",
  "session_id": "string",
  "emotion_applied": "frustrated | curious | confident | confused | neutral",
  "strategy_used": "string",
  "message": "string",
  "tone_settings": {
    "verbosity": "low | medium | high",
    "empathy": "low | medium | high",
    "pacing": "slow | normal | fast"
  },
  "suggested_actions": [
    {
      "label": "string",
      "action_type": "navigate | trigger_agent | open_composer | run_sandbox | escalate",
      "payload": "object | null"
    }
  ],
  "confidence": "high | medium | low",
  "follow_up_prompt": "string | null"
}
```

---

### 3b. `pipeline_recommendation` — Agent Composition Suggestion

```json
{
  "schema": "pipeline_recommendation",
  "session_id": "string",
  "recommended_pipeline": {
    "pipeline_name": "string",
    "use_case": "string",
    "dag_nodes": [
      {
        "step": 1,
        "agent_id": "string",
        "agent_name": "string",
        "role": "string",
        "input_from": "user | previous_node | external_api",
        "output_to": "next_node | user | storage",
        "sandbox_required": true,
        "estimated_latency_ms": 0
      }
    ],
    "conditional_branches": [
      {
        "condition": "string",
        "branch_to_step": 0
      }
    ],
    "total_estimated_latency_ms": 0,
    "auto_deploy": false,
    "requires_human_approval": true
  },
  "rationale": "string",
  "alternative_pipelines": [
    {
      "pipeline_name": "string",
      "trade_off": "string"
    }
  ],
  "confidence": "high | medium | low",
  "emotion_note": "string | null"
}
```

---

### 3c. `agent_discovery` — Semantic Agent Search Result

```json
{
  "schema": "agent_discovery",
  "session_id": "string",
  "query_interpretation": "string",
  "matched_agents": [
    {
      "agent_id": "string",
      "name": "string",
      "relevance_score": 0.0,
      "capability_tags": ["string"],
      "trust_status": "verified | trusted | unverified | untrusted",
      "why_recommended": "string",
      "sandbox_recommended": true,
      "avg_latency_ms": 0
    }
  ],
  "agents_excluded": [
    {
      "agent_id": "string",
      "reason": "untrusted | capability_mismatch | deprecated"
    }
  ],
  "confidence": "high | medium | low",
  "suggestion": "string"
}
```

---

### 3d. `error_recovery` — Pipeline Failure Recovery

```json
{
  "schema": "error_recovery",
  "session_id": "string",
  "failed_node": "string",
  "error_summary": "string",
  "root_cause_hypothesis": "string",
  "recovery_steps": [
    {
      "step": 1,
      "action": "string",
      "action_type": "retry | replace_agent | rollback | escalate | sandbox_retest",
      "agent_id": "string | null",
      "auto_executable": true
    }
  ],
  "rollback_available": true,
  "escalation_required": false,
  "emotion_note": "string",
  "confidence": "high | medium | low"
}
```

---

### 3e. `sandbox_report` — Pre-Deployment Sandbox Evaluation

```json
{
  "schema": "sandbox_report",
  "session_id": "string",
  "pipeline_id": "string",
  "sandbox_environment": "gVisor",
  "test_summary": {
    "total_tests": 0,
    "passed": 0,
    "failed": 0,
    "warnings": 0
  },
  "defects_found": [
    {
      "defect_id": "string",
      "severity": "critical | high | medium | low",
      "affected_node": "string",
      "description": "string",
      "recommended_fix": "string"
    }
  ],
  "safe_to_deploy": false,
  "auto_deploy_blocked_reason": "string | null",
  "llm_assessment": "string",
  "confidence": "high | medium | low"
}
```

---

## 4. GROQ API CALL CONFIGURATION

```python
# groq_service.py — AgentOS Intelligence Layer

import groq
import json
from typing import Any

client = groq.Groq(api_key="GROQ_API_KEY")  # inject via env

GROQ_MODEL = "llama3-70b-8192"  # or "mixtral-8x7b-32768" for longer context

SYSTEM_PROMPT = """<paste Master System Prompt from Section 1>"""

def call_groq_intelligence(payload: dict) -> dict:
    ...
```

---

## 5. EMOTION PIPELINE INTEGRATION

The Groq service sits **downstream** of the HuggingFace emotion classifier:

```
User Input
    ↓
HuggingFace Multi-label Classifier (<50ms)
    ↓  [emotion_vector, sentiment_score, typing_rhythm]
Payload Builder (FastAPI microservice)
    ↓  [structured JSON payload]
Groq Intelligence Core   ←── YOU ARE HERE
    ↓  [structured JSON response]
LangGraph DAG Orchestrator
    ↓  [executes recommended pipeline]
Personalisation Hub (updates preference_vector)
    ↓
User Response (React SPA)
```

---

## 6. MULTI-TURN CONVERSATION MANAGEMENT

For stateful sessions, append conversation history to maintain context:

```python
def call_groq_with_history(payload: dict, history: list[dict]) -> dict:
    ...
```

---

## 7. SAFETY & FALLBACK RULES

Inject these as hard constraints in the system prompt and enforce in code:

| Rule | Enforcement |
|------|-------------|
| Unverified agents must have `sandbox_required: true` | Validate in FastAPI before passing to LangGraph |
| `auto_deploy: false` if any defect severity is "critical" | Parse `sandbox_report` before triggering deploy |
| `confidence: "low"` triggers human approval gate | LangGraph conditional branch to human-in-the-loop node |
| User role "guest" cannot receive pipeline compositions | Filter in API Gateway (Layer 2) before Groq call |
| Groq response must always be valid JSON | Wrap in try/except; retry once with stricter prompt on failure |

---

## 8. RECOMMENDED GROQ MODELS BY USE CASE

| Use Case | Model | Reason |
|----------|-------|--------|
| Emotion-aware response, pipeline recommendation | `llama3-70b-8192` | Best reasoning quality |
| Agent discovery, fast semantic matching | `llama3-8b-8192` | Low latency (<200ms) |
| Long pipeline context (>4k tokens) | `mixtral-8x7b-32768` | 32k context window |
| Sandbox report generation | `llama3-70b-8192` | Accuracy over speed |

---

## 9. ENVIRONMENT VARIABLES

```env
GROQ_API_KEY=your_groq_api_key
GROQ_DEFAULT_MODEL=llama3-70b-8192
GROQ_MAX_TOKENS=1024
GROQ_TEMPERATURE=0.3
GROQ_TIMEOUT_SECONDS=10
EMOTION_CLASSIFIER_ENDPOINT=http://emotion-service:8001/classify
PINECONE_INDEX=agent-embeddings
REDIS_URL=redis://cache:6379
```
