import requests
import json

BASE_URL = "http://localhost:8000"

def run_test(name, payload, expected_schema=None):
    print(f"\n{'='*50}\n▶ RUNNING {name}...\n{'-'*50}")
    try:
        response = requests.post(
            f"{BASE_URL}/api/v1/intelligence/query",
            json=payload,
            headers={"Content-Type": "application/json"}
        )
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(json.dumps(data, indent=2))
        else:
            print(f"Error Response: {response.text}")
    except Exception as e:
        print(f"Failed to connect: {e}")


# TEST 1: Frustrated User
payload_1 = {
  "session_id": "test-session-001",
  "user_profile": {"user_id": "user-101", "user_role": "enterprise_user", "preference_vector": {"verbosity": 0.2, "technicality": 0.4, "empathy_weight": 0.9}},
  "emotion_context": {"detected_emotion": "frustrated", "emotion_confidence": 0.91, "sentiment_score": -0.75, "classifier_latency_ms": 42, "raw_text_signals": {"tone": "aggressive", "typing_rhythm": "erratic"}},
  "user_message": "Nothing is working. My pipeline keeps failing and I dont know why.",
  "intent": {"primary": "debug", "confidence": 0.88},
  "pipeline_context": {"active_pipeline_id": "pipeline-xyz-99", "error_context": "TimeoutError"},
  "response_schema": "emotion_response", "max_tokens": 150
}

# TEST 6: Guest Role Rejection
payload_invalid_guest = {
  "session_id": "test-session-006",
  "user_profile": {"user_id": "guest-999", "user_role": "guest", "preference_vector": {"verbosity": 0.5, "technicality": 0.5, "empathy_weight": 0.5}},
  "emotion_context": {"detected_emotion": "neutral", "emotion_confidence": 0.70, "sentiment_score": 0.0, "classifier_latency_ms": 40, "raw_text_signals": {"tone": "neutral", "typing_rhythm": "normal"}},
  "user_message": "Build me a pipeline for customer support automation.",
  "intent": {"primary": "compose_pipeline", "confidence": 0.85},
  "pipeline_context": {},
  "response_schema": "pipeline_recommendation"
}

if __name__ == "__main__":
    print("Checking Health...")
    try:
        h = requests.get(f"{BASE_URL}/health")
        print("Health:", h.json())
    except:
        print("Server not running.")
        exit(1)
        
    run_test("TEST 1: emotion_response (Frustrated)", payload_1)
    run_test("TEST 6: Guest Layer 2 Verification", payload_invalid_guest)
