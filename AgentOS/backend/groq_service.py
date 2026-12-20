import os
import groq
import json
from typing import Any, List, Dict
from dotenv import load_dotenv

load_dotenv()

# Fetch API key and configurations from environment variables
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "your_groq_api_key")
GROQ_MODEL = os.getenv("GROQ_DEFAULT_MODEL", "llama-3.3-70b-versatile")

client = groq.Groq(api_key=GROQ_API_KEY)

SYSTEM_PROMPT = """You are the AgentOS Intelligence Core — the central reasoning engine of a Unified AI Agent Platform.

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
- If you are uncertain about an agent's behaviour, respond with `confidence: "low"` and recommend a sandbox test first."""

def build_user_message(payload: Dict[str, Any]) -> str:
    """
    Serialise the full structured payload into the user turn.
    """
    return f"""Process the following AgentOS request and return a valid JSON response 
matching the `{payload.get('response_schema', 'emotion_response')}` schema.

CONTEXT PAYLOAD:
{json.dumps(payload, indent=2)}

USER MESSAGE: "{payload.get('user_message', '')}"

DETECTED EMOTION: {payload.get('emotion_context', {}).get('detected_emotion', 'neutral')} 
(confidence: {payload.get('emotion_context', {}).get('emotion_confidence', 0.0)})

INTENT: {payload.get('intent', {}).get('primary', 'general_query')}

Respond ONLY with valid JSON. No markdown. No prose outside JSON."""

def call_groq_intelligence(payload: Dict[str, Any]) -> Dict[str, Any]:
    """
    Core Groq AI service call for AgentOS Intelligence Layer.
    """
    user_message = build_user_message(payload)

    response = client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_message}
        ],
        temperature=float(os.getenv("GROQ_TEMPERATURE", 0.3)),         # Low temp for consistent structured output
        max_tokens=int(os.getenv("GROQ_MAX_TOKENS", 1024)),
        top_p=0.9,
        stream=False,
        response_format={"type": "json_object"}  # Force JSON output
    )

    raw = response.choices[0].message.content
    return json.loads(raw)


def call_groq_with_history(payload: Dict[str, Any], history: List[Dict[str, str]]) -> Dict[str, Any]:
    """
    For stateful sessions, append conversation history to maintain context.
    History items should be dicts like {"user": "msg", "assistant": "msg"}
    """
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    
    # Inject prior turns (max last 6 for token efficiency)
    for turn in history[-6:]:
        if "user" in turn:
            messages.append({"role": "user", "content": turn["user"]})
        if "assistant" in turn:
            messages.append({"role": "assistant", "content": turn["assistant"]})
    
    # Add current turn
    messages.append({"role": "user", "content": build_user_message(payload)})
    
    response = client.chat.completions.create(
        model=GROQ_MODEL,
        messages=messages,
        temperature=float(os.getenv("GROQ_TEMPERATURE", 0.3)),
        max_tokens=int(os.getenv("GROQ_MAX_TOKENS", 1024)),
        response_format={"type": "json_object"}
    )
    return json.loads(response.choices[0].message.content)
