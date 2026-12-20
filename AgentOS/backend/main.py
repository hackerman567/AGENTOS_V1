from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import JSONResponse, FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import uvicorn
import time
import os
from dotenv import load_dotenv

from schemas import AgentOSRequest, AgentOSResponse, AgentInfo
from emotion_service import detect_emotion
from memory_service import get_history, save_turn, clear_session, update_preference_vector
from groq_service import call_groq_with_history
from pipeline_store import (
    create_pipeline, get_pipeline, list_pipelines, update_pipeline_status,
    save_sandbox_report, get_sandbox_report, rollback_pipeline, update_pipeline
)
from pydantic import BaseModel
import random
import datetime
import agent_registry

from agent_emotion_engine import engine as agent_emotion_engine, AgentEmotionalState
from emotional_memory_service import memory_hub, EmotionalMemoryEntry
from synchrony_engine import synchrony

load_dotenv()

app = FastAPI(
    title=os.getenv("APP_NAME", "AgentOS Intelligence Layer"), 
    version=os.getenv("APP_VERSION", "1.0.0")
)

START_TIME = time.time()

# Serve the Workflow Composer static files at /static
_static_dir = os.path.join(os.path.dirname(__file__), "static")
if os.path.isdir(_static_dir):
    app.mount("/static", StaticFiles(directory=_static_dir), name="static")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    process_time = (time.perf_counter() - start) * 1000
    print(f"[{request.method}] {request.url.path} - {response.status_code} - {process_time:.2f}ms")
    return response

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    if isinstance(exc, HTTPException):
        return JSONResponse(status_code=exc.status_code, content={"error": exc.detail})
    return JSONResponse(status_code=500, content={"error": "Internal Server Error", "details": str(exc)})

@app.get("/")
def root():
    return {
        "name": "AgentOS",
        "status": "running",
        "docs": "/docs",
        "composer": "/composer"
    }

@app.get("/composer", include_in_schema=False)
def workflow_composer():
    """Serve the Workflow Composer UI."""
    html_path = os.path.join(os.path.dirname(__file__), "static", "workflow_composer.html")
    return FileResponse(html_path, media_type="text/html")
    
@app.get("/health")
def health_check():
    uptime = time.time() - START_TIME
    return {
        "status": "online",
        "uptime_seconds": round(uptime, 2),
        "model": os.getenv("GROQ_MODEL", "llama3-70b-8192"),
        "version": os.getenv("APP_VERSION", "1.0.0")
    }

@app.post("/api/v1/intelligence/query", response_model=AgentOSResponse)
def handle_intelligence_query(req: AgentOSRequest):
    start_time = time.perf_counter()
    
    # 1. Override Emotion if low confidence using the Mock HuggingFace classifier
    if req.emotion_context.emotion_confidence < 0.5:
        req.emotion_context = detect_emotion(req.user_message)
        
    # 2. Layer 2 Safety Check
    if req.user_profile.user_role == "guest":
        if req.intent.primary in ["compose_pipeline", "run_sandbox"]:
            raise HTTPException(status_code=403, detail=f"Guest users cannot perform {req.intent.primary}")
            
    # Check untrusted agents dynamically flagging
    if req.intent.primary == "deploy" or req.intent.secondary == "deploy":
        for agent in req.available_agents:
            if agent.trust_status in ["untrusted", "unverified"]:
                req.intent.secondary = "sandbox_required_flag"

    # 3. Memory extraction & update
    history = get_history(req.session_id)
    update_preference_vector(req.user_profile.user_id, req.emotion_context.detected_emotion, req.intent.primary)
    
    # 4. Groq Service Call
    payload_dict = req.model_dump(mode='json')
    try:
        raw_response = call_groq_with_history(payload_dict, history)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Groq API Error: {str(e)}")
        
    # 5. Save loop memory securely
    assistant_msg_digest = raw_response.get("message", raw_response.get("rationale", raw_response.get("suggestion", "System Response")))
    save_turn(req.session_id, req.user_message, assistant_msg_digest)
    
    process_time = int((time.perf_counter() - start_time) * 1000)
    
    # Extract applied emotion mapping 
    applied_emotion = raw_response.get("emotion_applied", req.emotion_context.detected_emotion)
    confidence = str(raw_response.get("confidence", "high"))

    return AgentOSResponse(
        session_id=req.session_id,
        schema_type=req.response_schema,
        payload=raw_response,
        processing_time_ms=process_time,
        emotion_applied=applied_emotion,
        confidence=confidence
    )

@app.get("/api/v1/session/{session_id}/history")
def get_session_history(session_id: str):
    return {"session_id": session_id, "history": get_history(session_id)}

@app.delete("/api/v1/session/{session_id}")
def delete_session(session_id: str):
    clear_session(session_id)
    return {"status": "cleared", "session_id": session_id}

class PipelineCreateRequest(BaseModel):
    user_id: str
    pipeline_name: str
    dag_nodes: list
    edges: list = []

@app.post("/api/v1/pipeline/create")
def handle_pipeline_create(req: PipelineCreateRequest):
    pipeline_id = create_pipeline(req.user_id, req.pipeline_name, req.dag_nodes, req.edges)
    return {"pipeline_id": pipeline_id, "status": "draft"}

@app.get("/api/v1/pipeline/{pipeline_id}")
def handle_get_pipeline(pipeline_id: str):
    pipeline = get_pipeline(pipeline_id)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    report = get_sandbox_report(pipeline_id)
    return {"pipeline": pipeline, "sandbox_report": report}

@app.post("/api/v1/pipeline/{pipeline_id}/sandbox")
def handle_pipeline_sandbox(pipeline_id: str):
    pipeline = get_pipeline(pipeline_id)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")
        
    update_pipeline_status(pipeline_id, "sandbox_pending")
    
    defects = []
    passed = 0
    failed = 0
    warnings = 0
    
    for idx, node in enumerate(pipeline.get("dag_nodes", [])):
        agent_id = node.get("agent_id")
        agent = agent_registry.get_agent(agent_id)
        if not agent:
            failed += 1
            defects.append({"defect_id": f"D-{idx}", "severity": "critical", "affected_node": str(node), "description": f"Agent {agent_id} not found."})
            continue
            
        if agent.trust_status in ["untrusted", "unverified"]:
            failed += 1
            defects.append({"defect_id": f"D-{idx}", "severity": "high", "affected_node": agent.name, "description": "Untrusted/unverified agent execution."})
        else:
            outcome = random.choice(["pass", "pass", "pass", "warn"])
            if outcome == "pass":
                passed += 1
            else:
                warnings += 1
                defects.append({"defect_id": f"D-{idx}", "severity": "low", "affected_node": agent.name, "description": "Minor latency warning on execution test."})

    safe_to_deploy = failed == 0
    new_status = "sandbox_passed" if safe_to_deploy else "sandbox_failed"
    update_pipeline_status(pipeline_id, new_status)
    
    report = {
        "sandbox_environment": "gVisor (mock)",
        "test_summary": {"total_tests": len(pipeline.get("dag_nodes", [])), "passed": passed, "failed": failed, "warnings": warnings},
        "defects_found": defects,
        "safe_to_deploy": safe_to_deploy,
        "auto_deploy_blocked_reason": "Failed nodes detected" if not safe_to_deploy else None,
        "timestamp": datetime.datetime.utcnow().isoformat()
    }
    save_sandbox_report(pipeline_id, report)
    return report

@app.post("/api/v1/pipeline/{pipeline_id}/deploy")
def handle_pipeline_deploy(pipeline_id: str):
    pipeline = get_pipeline(pipeline_id)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if pipeline.get("status") != "sandbox_passed":
        raise HTTPException(status_code=403, detail="Pipeline must pass sandbox before deployment")
        
    update_pipeline_status(pipeline_id, "deployed")
    return {"status": "deployed", "pipeline_id": pipeline_id, "deployment_time": datetime.datetime.utcnow().isoformat()}

@app.post("/api/v1/pipeline/{pipeline_id}/rollback")
def handle_pipeline_rollback(pipeline_id: str):
    rollback_pipeline(pipeline_id)
    pipeline = get_pipeline(pipeline_id)
    return {"status": "rolled_back", "timestamp": pipeline.get("rollback_timestamp", datetime.datetime.utcnow().isoformat())}

@app.get("/api/v1/agents/search")
def handle_agents_search(query: str = "", tags: str = "", trust: str = ""):
    return agent_registry.search_agents(query, tags, trust)

@app.get("/api/v1/agents/all")
def handle_agents_all():
    return agent_registry.list_all()

# ─── Workflow Composer Endpoints ──────────────────────────────────────────────

class DAGValidateRequest(BaseModel):
    dag_nodes: list
    edges: list = []

def _detect_cycle(nodes: list, edges: list) -> bool:
    """Returns True if the graph contains a cycle (DFS-based)."""
    adj = {n.get("node_id", n.get("id", "")): [] for n in nodes}
    for e in edges:
        src = e.get("source", "")
        if src in adj:
            adj[src].append(e.get("target", ""))
    visited, rec_stack = set(), set()
    def dfs(v):
        visited.add(v)
        rec_stack.add(v)
        for nb in adj.get(v, []):
            if nb not in visited:
                if dfs(nb): return True
            elif nb in rec_stack:
                return True
        rec_stack.discard(v)
        return False
    return any(dfs(n) for n in adj if n not in visited)

def _topological_sort(nodes: list, edges: list) -> list:
    """Returns nodes in topological order (Kahn's algorithm). Returns [] on cycle."""
    node_ids = [n.get("node_id", n.get("id", "")) for n in nodes]
    in_degree = {nid: 0 for nid in node_ids}
    adj = {nid: [] for nid in node_ids}
    for e in edges:
        src, tgt = e.get("source", ""), e.get("target", "")
        if src in adj and tgt in in_degree:
            adj[src].append(tgt)
            in_degree[tgt] += 1
    queue = [nid for nid, deg in in_degree.items() if deg == 0]
    order = []
    while queue:
        # group parallel nodes (same in-degree wave)
        node = queue.pop(0)
        order.append(node)
        for nb in adj.get(node, []):
            in_degree[nb] -= 1
            if in_degree[nb] == 0:
                queue.append(nb)
    return order if len(order) == len(node_ids) else []

@app.post("/api/v1/pipeline/validate")
def handle_pipeline_validate(req: DAGValidateRequest):
    """Validate a DAG: no cycles, root nodes, no isolated nodes, trust check."""
    errors = []
    warnings = []
    nodes = req.dag_nodes
    edges = req.edges

    if not nodes:
        return {"valid": False, "errors": ["Pipeline must have at least one node."], "warnings": []}

    node_ids = [n.get("node_id", n.get("id", "")) for n in nodes]
    sources  = {e.get("source", "") for e in edges}
    targets  = {e.get("target", "") for e in edges}
    connected = sources | targets

    # Rule 1 — No Cycles
    if _detect_cycle(nodes, edges):
        errors.append("Cycle detected: the graph is not acyclic (DAG). Remove the circular dependency.")

    # Rule 2 — At least one root node (no incoming edges)
    roots = [nid for nid in node_ids if nid not in targets]
    if not roots:
        errors.append("No root node found. At least one node must have no incoming edges.")

    # Rule 3 — No isolated nodes (every node participates in at least one edge)
    if len(nodes) > 1:
        isolated = [nid for nid in node_ids if nid not in connected]
        if isolated:
            errors.append(f"Isolated node(s) detected: {', '.join(isolated)}. Every node must be connected.")

    # Rule 4 — Agent trust validation
    unsafe_agents = []
    for n in nodes:
        trust = n.get("trust_status", "")
        if trust in ["untrusted", "unverified"]:
            unsafe_agents.append(n.get("label", n.get("agent_id", "unknown")))
    if unsafe_agents:
        warnings.append(f"Untrusted/unverified agents present: {', '.join(unsafe_agents)}. Deployment will be blocked; sandbox only.")

    valid = len(errors) == 0
    return {"valid": valid, "errors": errors, "warnings": warnings}


class DAGPreviewRequest(BaseModel):
    dag_nodes: list
    edges: list = []

@app.post("/api/v1/pipeline/preview")
def handle_pipeline_preview(req: DAGPreviewRequest):
    """Return the topological execution order of the pipeline."""
    nodes = req.dag_nodes
    edges = req.edges

    if not nodes:
        return {"execution_order": [], "warnings": []}

    order_ids = _topological_sort(nodes, edges)
    if not order_ids:
        raise HTTPException(status_code=400, detail="Cycle detected — cannot compute execution order.")

    node_map = {n.get("node_id", n.get("id", "")): n for n in nodes}

    # Detect parallel groups: nodes at the same topological depth
    node_ids = [n.get("node_id", n.get("id", "")) for n in nodes]
    in_degree = {nid: 0 for nid in node_ids}
    adj = {nid: [] for nid in node_ids}
    for e in edges:
        src, tgt = e.get("source", ""), e.get("target", "")
        if src in adj and tgt in in_degree:
            adj[src].append(tgt)
            in_degree[tgt] += 1

    depth = {nid: 0 for nid in node_ids}
    for nid in order_ids:
        for nb in adj.get(nid, []):
            depth[nb] = max(depth[nb], depth[nid] + 1)

    depth_groups: dict = {}
    for nid, d in depth.items():
        depth_groups.setdefault(d, []).append(nid)

    execution_order = []
    for nid in order_ids:
        n = node_map.get(nid, {})
        siblings = depth_groups.get(depth[nid], [])
        execution_order.append({
            "node_id": nid,
            "label": n.get("label", nid),
            "agent_id": n.get("agent_id", ""),
            "depth": depth[nid],
            "parallel": len(siblings) > 1
        })

    warnings = []
    max_parallel = max(len(g) for g in depth_groups.values()) if depth_groups else 1
    if max_parallel > 1:
        warnings.append(f"{max_parallel} agents run in parallel at the same execution depth.")

    return {"execution_order": execution_order, "warnings": warnings}

# --- NEW: Agent Emotion Engine Endpoints ---
class EmotionRecord(BaseModel):
    event: str
    error_type: str = None

@app.post("/api/v1/agents/{agent_id}/emotion/record")
def record_agent_emotion(agent_id: str, rec: EmotionRecord):
    if rec.event == "success":
        state = agent_emotion_engine.record_success(agent_id)
    else:
        state = agent_emotion_engine.record_failure(agent_id, rec.error_type)
    return state

@app.get("/api/v1/agents/{agent_id}/emotion")
def get_agent_emotion(agent_id: str):
    return agent_emotion_engine.get_agent_emotion(agent_id)

class SwarmReq(BaseModel):
    agent_ids: list

@app.post("/api/v1/swarm/mood")
def get_swarm_mood(req: SwarmReq):
    return agent_emotion_engine.get_swarm_mood(req.agent_ids)

# --- NEW: Emotional Memory Endpoints ---
@app.post("/api/v1/memory/record")
def record_emotional_memory(entry: dict):
    memory_hub.record_interaction(
        user_id=entry.get("user_id", "default"),
        emotion=entry.get("emotion"),
        intent=entry.get("intent"),
        pipeline_id=entry.get("pipeline_id"),
        agent_id=entry.get("agent_that_caused_friction"),
        resolved=entry.get("was_resolved", True),
        resolution_time=entry.get("resolution_time_seconds")
    )
    return {"status": "recorded"}

@app.get("/api/v1/memory/{user_id}/patterns")
def memory_patterns(user_id: str):
    return memory_hub.get_friction_patterns(user_id)

@app.get("/api/v1/memory/{user_id}/dna")
def memory_dna(user_id: str):
    return memory_hub.build_conversation_dna(user_id)

@app.get("/api/v1/memory/{user_id}/warning")
def memory_warning(user_id: str, pipeline_id: str = None):
    # In a real setup, we'd fetch the pipeline nodes. We'll mock it for the hackathon endpoint
    pipe = get_pipeline(pipeline_id) if pipeline_id else None
    agents_in_pipe = [n.get("agent_id") for n in pipe.get("dag_nodes", [])] if pipe else []
    warn = memory_hub.get_proactive_warning(user_id, agents_in_pipe)
    return {"warning": warn}

# --- NEW: Synchrony Engine Endpoint ---
class SyncReq(BaseModel):
    session_id: str
    user_id: str
    pipeline_id: str

@app.post("/api/v1/synchrony/score")
def get_synchrony_score(req: SyncReq):
    pipe = get_pipeline(req.pipeline_id)
    if not pipe:
        raise HTTPException(status_code=404, detail="Pipeline not found")
        
    agents_in_pipe = [n.get("agent_id") for n in pipe.get("dag_nodes", [])]
    swarm = agent_emotion_engine.get_swarm_mood(agents_in_pipe)
    
    act_emotions = []
    for a in agents_in_pipe:
        act_emotions.append(agent_emotion_engine.get_agent_emotion(a).model_dump())
        
    # Get last emotion from memory or fallback
    entries = memory_hub._store.get(req.user_id, [])
    if entries:
        user_emo = entries[-1].emotion
        user_conf = 0.9 # High confidence since pulled from memory
    else:
        user_emo = "neutral"
        user_conf = 0.5
    
    report = synchrony.calculate_synchrony(
        user_emotion=user_emo,
        user_confidence=user_conf,
        pipeline_swarm_mood=swarm,
        active_agent_emotions=act_emotions
    )
    
    if report.score < 25:
        update_pipeline_status(req.pipeline_id, "deploy_blocked")
        
    return report
    
from marketplace_store import store as marketplace, AgentListing
from marketplace_groq_service import get_ai_agent_recommendations, enrich_agent_listing, analyze_agent_reviews

# ─── Developer Routes ─────────────────────────────────────────────────────────

class DevRegisterReq(BaseModel):
    name: str
    email: str
    organisation: str
    bio: str
    website: str = None

@app.post("/api/v1/marketplace/developers/register")
def market_register_dev(req: DevRegisterReq):
    return marketplace.register_developer(req.name, req.email, req.organisation, req.bio, req.website)

@app.get("/api/v1/marketplace/developers/{developer_id}")
def market_get_dev(developer_id: str):
    dev = marketplace.get_developer(developer_id)
    if not dev:
        raise HTTPException(status_code=404, detail="Developer not found")
    return dev

@app.get("/api/v1/marketplace/developers")
def market_list_devs(trust_tier: str = None):
    return marketplace.list_developers(trust_tier)

# ─── Listing Routes ───────────────────────────────────────────────────────────

class ListingSubmitReq(BaseModel):
    developer_id: str
    agent_name: str
    description: str
    capability_tags: list = []
    use_case_categories: list = []
    pricing_model: str = "free"
    price_per_call: float = 0.0
    monthly_price: float = 0.0
    revenue_share_percent: float = 0.0
    avg_latency_ms: int = 200
    version: str = "1.0.0"
    sdk_endpoint: str = ""
    health_check_url: str = ""
    documentation_url: str = ""
    tags: list = []

@app.post("/api/v1/marketplace/listings/submit")
def market_submit_listing(req: ListingSubmitReq):
    dev = marketplace.get_developer(req.developer_id)
    if not dev:
        raise HTTPException(status_code=404, detail="Developer not found")
    enriched = enrich_agent_listing(req.description, req.agent_name, dev.name, req.sdk_endpoint)
    agent_data = req.model_dump()
    agent_data.pop("developer_id")
    agent_data["long_description"] = enriched.get("long_description", req.description)
    if not agent_data["capability_tags"]:
        agent_data["capability_tags"] = enriched.get("capability_tags", [])
    if not agent_data["use_case_categories"]:
        agent_data["use_case_categories"] = enriched.get("use_case_categories", [])
    agent_data["example_payload"] = enriched.get("example_payload")
    agent_data["example_response"] = enriched.get("example_response")
    listing = marketplace.submit_agent(req.developer_id, agent_data)
    return listing

class ApproveReq(BaseModel):
    reviewer_id: str

class RejectReq(BaseModel):
    reviewer_id: str
    reason: str

@app.post("/api/v1/marketplace/listings/{listing_id}/approve")
def market_approve(listing_id: str, req: ApproveReq, x_user_role: str = "admin"):
    if x_user_role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    listing = marketplace.approve_agent(listing_id, req.reviewer_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    return listing

@app.post("/api/v1/marketplace/listings/{listing_id}/reject")
def market_reject(listing_id: str, req: RejectReq, x_user_role: str = "admin"):
    if x_user_role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    listing = marketplace.reject_agent(listing_id, req.reason)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    return listing

@app.get("/api/v1/marketplace/listings/{listing_id}")
def market_get_listing(listing_id: str):
    listing = marketplace.get_listing(listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    summary = marketplace.get_review_summary(listing_id)
    return {"listing": listing, "review_summary": summary}

@app.get("/api/v1/marketplace/listings/developer/{developer_id}")
def market_dev_listings(developer_id: str):
    return marketplace.get_listings_by_developer(developer_id)

@app.patch("/api/v1/marketplace/listings/{listing_id}")
def market_update_listing(listing_id: str, fields: dict):
    listing = marketplace.update_listing(listing_id, fields)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    return listing

# ─── Search & Discovery Routes ────────────────────────────────────────────────

@app.get("/api/v1/marketplace/search")
def market_search(q: str = None, category: str = None, trust: str = None,
                  pricing: str = None, max_price: float = None,
                  min_rating: float = None, sort: str = "relevance",
                  page: int = 1, page_size: int = 10):
    cats = [category] if category else None
    trusts = trust.split(",") if trust else None
    return marketplace.search_listings(q, cats, trusts, pricing, max_price, min_rating, sort, page, page_size)

@app.get("/api/v1/marketplace/featured")
def market_featured():
    result = marketplace.search_listings(sort_by="rating", page_size=3)
    by_rating = result.listings
    result2 = marketplace.search_listings(sort_by="installs", page_size=3)
    by_installs = result2.listings
    return {"top_rated": by_rating, "most_installed": by_installs}

@app.get("/api/v1/marketplace/categories")
def market_categories():
    stats = marketplace.get_marketplace_stats()
    return stats["category_breakdown"]

class RecommendReq(BaseModel):
    user_goal: str
    user_emotion: str = "neutral"
    budget: str = "any"
    user_id: str = "anonymous"

@app.post("/api/v1/marketplace/recommend")
def market_recommend(req: RecommendReq):
    result = marketplace.search_listings(page_size=15)
    listings = [l.model_dump() for l in result.listings]
    return get_ai_agent_recommendations(req.user_goal, req.user_emotion, req.budget, listings)

# ─── Review Routes ────────────────────────────────────────────────────────────

class ReviewReq(BaseModel):
    user_id: str
    user_role: str = "developer"
    rating: int
    title: str
    body: str
    pipeline_id: str = None
    emotion_during_use: str = None
    was_sandboxed: bool = False

@app.post("/api/v1/marketplace/listings/{listing_id}/reviews")
def market_add_review(listing_id: str, req: ReviewReq):
    review = marketplace.add_review(listing_id, req.user_id, req.user_role, req.rating,
                                    req.title, req.body, req.pipeline_id, req.emotion_during_use, req.was_sandboxed)
    if not review:
        raise HTTPException(status_code=404, detail="Listing not found")
    return review

@app.get("/api/v1/marketplace/listings/{listing_id}/reviews")
def market_get_reviews(listing_id: str, sort: str = "helpful"):
    reviews = marketplace.get_reviews(listing_id, sort)
    summary = marketplace.get_review_summary(listing_id)
    return {"reviews": reviews, "summary": summary}

@app.post("/api/v1/marketplace/reviews/{review_id}/helpful")
def market_vote_helpful(review_id: str):
    review = marketplace.vote_helpful(review_id)
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    return {"review_id": review_id, "helpful_votes": review.helpful_votes}

@app.get("/api/v1/marketplace/listings/{listing_id}/analysis")
def market_analysis(listing_id: str):
    listing = marketplace.get_listing(listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    reviews = marketplace.get_reviews(listing_id)
    return analyze_agent_reviews(listing.model_dump(), [r.model_dump() for r in reviews])

# ─── Install Routes ───────────────────────────────────────────────────────────

class InstallReq(BaseModel):
    user_id: str
    organisation_id: str = None

class CallReq(BaseModel):
    user_id: str

class UninstallReq(BaseModel):
    user_id: str

@app.post("/api/v1/marketplace/listings/{listing_id}/install")
def market_install(listing_id: str, req: InstallReq):
    install = marketplace.install_agent(listing_id, req.user_id, req.organisation_id)
    if not install:
        raise HTTPException(status_code=404, detail="Listing not found")
    listing = marketplace.get_listing(listing_id)
    return {"install": install, "listing_name": listing.agent_name if listing else ""}

@app.post("/api/v1/marketplace/listings/{listing_id}/call")
def market_call(listing_id: str, req: CallReq):
    result = marketplace.record_agent_call(listing_id, req.user_id)
    if not result:
        raise HTTPException(status_code=404, detail="Install not found — install agent first")
    return result

@app.delete("/api/v1/marketplace/listings/{listing_id}/install")
def market_uninstall(listing_id: str, req: UninstallReq):
    ok = marketplace.uninstall_agent(listing_id, req.user_id)
    return {"uninstalled": ok, "listing_id": listing_id}

@app.get("/api/v1/marketplace/users/{user_id}/installs")
def market_user_installs(user_id: str):
    installs = marketplace.get_user_installs(user_id)
    enriched = []
    for i in installs:
        listing = marketplace.get_listing(i.listing_id)
        enriched.append({"install": i, "agent_name": listing.agent_name if listing else "Unknown"})
    return enriched

# ─── Analytics Routes ─────────────────────────────────────────────────────────

@app.get("/api/v1/marketplace/stats")
def market_stats():
    return marketplace.get_marketplace_stats()

@app.get("/api/v1/marketplace/developers/{developer_id}/revenue")
def market_dev_revenue(developer_id: str):
    dev = marketplace.get_developer(developer_id)
    if not dev:
        raise HTTPException(status_code=404, detail="Developer not found")
    listings = marketplace.get_listings_by_developer(developer_id)
    breakdown = [{"agent": l.agent_name, "revenue": l.monthly_revenue} for l in listings]
    projected = round(dev.total_lifetime_revenue * 1.1, 2)
    return {
        "monthly_revenue": dev.total_lifetime_revenue,
        "total_revenue": dev.total_lifetime_revenue,
        "per_agent_breakdown": breakdown,
        "trust_tier": dev.trust_tier,
        "projected_next_month": projected
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
