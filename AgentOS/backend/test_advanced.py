import httpx
import json

BASE_URL = "http://localhost:8000"

def print_header(title):
    print(f"\n{'=' * 75}")
    print(f"🌟 {title}")
    print(f"{'-' * 75}")

def run_advanced_tests():
    with httpx.Client(base_url=BASE_URL, timeout=10.0) as client:
        
        # -------------------------------------------------------------
        # PHASE 1: AGENT EMOTION SYSTEM
        # -------------------------------------------------------------
        print_header("PHASE 1: Agent Emotional State Degradation & Swarm Mood")
        
        # 1a. Record failures to make an agent ANXIOUS
        agent_id = "agent-deploy-06"
        print(f"Triggering consecutive failures for {agent_id}...")
        client.post(f"/api/v1/agents/{agent_id}/emotion/record", json={"event": "failure", "error_type": "timeout"})
        client.post(f"/api/v1/agents/{agent_id}/emotion/record", json={"event": "failure", "error_type": "memory_limit"})
        
        # Check specific agent state
        res = client.get(f"/api/v1/agents/{agent_id}/emotion")
        emotion_state = res.json()
        print(f"\nAGENT STATE [{agent_id}]:")
        print(f" - Active Emotion: {emotion_state['current_emotion']}")
        print(f" - Modifiers: {json.dumps(emotion_state['behavioral_modifiers'], indent=2)}")

        # Check overarching Swarm Mood
        res = client.post("/api/v1/swarm/mood", json={"agent_ids": ["agent-deploy-06", "agent-hr-01"]})
        swarm = res.json()
        print(f"\nSWARM INTELLIGENCE AGGREGATION:")
        print(f" - Overall Mood: {swarm['overall_mood']}")
        print(f" - Recommendation: {swarm['recommendation']}")

        # -------------------------------------------------------------
        # PHASE 2: CROSS-SESSION EMOTIONAL MEMORY
        # -------------------------------------------------------------
        print_header("PHASE 2: Proactive Cross-Session Memory & User DNA")
        user_id = "hackathon_judge_1"
        
        print("Injecting historical frustration memories into the vector store...")
        client.post("/api/v1/memory/record", json={
            "user_id": user_id, "emotion": "frustrated", "intent": "deploy", 
            "pipeline_id": "pipe-1", "agent_that_caused_friction": "agent-compliance-02", 
            "was_resolved": True, "resolution_time_seconds": 300
        })
        client.post("/api/v1/memory/record", json={
            "user_id": user_id, "emotion": "frustrated", "intent": "deploy", 
            "pipeline_id": "pipe-2", "agent_that_caused_friction": "agent-compliance-02", 
            "was_resolved": False, "resolution_time_seconds": 1200
        })

        # Test DNA Profiling
        res = client.get(f"/api/v1/memory/{user_id}/dna")
        print(f"\nUSER BEHAVIORAL DNA ({user_id}):")
        print(json.dumps(res.json(), indent=2))

        # Test Proactive Friction Warnings
        # Creating a silent draft pipeline first just to bind
        pipe_payload = {
            "user_id": user_id, 
            "pipeline_name": "Test Pipeline", 
            "dag_nodes": [
                {"agent_id": "agent-compliance-02"},
                {"agent_id": "agent-deploy-06"}  # We insert our highly ANXIOUS agent here!
            ]
        }
        pipeline_id = client.post("/api/v1/pipeline/create", json=pipe_payload).json()["pipeline_id"]
        
        warn_res = client.get(f"/api/v1/memory/{user_id}/warning?pipeline_id={pipeline_id}")
        warning = warn_res.json()["warning"]
        print(f"\nPROACTIVE WARNING GENERATED (Intercepting before deploy):")
        print(f" 🔔 {warning}")


        # -------------------------------------------------------------
        # PHASE 3: THE SYNCHRONY ENGINE (Human-Agent Fusion)
        # -------------------------------------------------------------
        print_header("PHASE 3: Live Synchrony Engine (Human-Agent Interventions)")
        
        print("Calculating alignment between agitated user and our anxious pipeline swarm...")
        sync_payload = {
            "session_id": "demo-1",
            "user_id": user_id,
            "pipeline_id": pipeline_id
        }
        res = client.post("/api/v1/synchrony/score", json=sync_payload)
        sync_report = res.json()
        
        print(f"\nSYNCHRONY SCORE: {sync_report['score']} / 100")
        print(f"LABEL: {sync_report['label']}")
        print(f"\nDETECTED RISK FLAGS:")
        for flag in sync_report['risk_flags']:
            print(f" ⚠️ {flag}")
            
        print(f"\nAUTONOMOUS INTERVENTION EXECUTED:")
        print(json.dumps(sync_report['intervention'], indent=2))

if __name__ == "__main__":
    run_advanced_tests()
