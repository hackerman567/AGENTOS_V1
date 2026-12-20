from typing import Dict, List

# REPLACE WITH REDIS when ready
_session_store: Dict[str, List[Dict[str, str]]] = {}
_preference_store: Dict[str, Dict[str, float]] = {}

def get_history(session_id: str) -> List[Dict[str, str]]:
    """Returns the last 6 turns for a session."""
    return _session_store.get(session_id, [])[-6:]

def save_turn(session_id: str, user_msg: str, assistant_response: str) -> None:
    if session_id not in _session_store:
        _session_store[session_id] = []
    _session_store[session_id].append({
        "user": user_msg,
        "assistant": assistant_response
    })

def clear_session(session_id: str) -> None:
    if session_id in _session_store:
        del _session_store[session_id]

def get_preference_vector(user_id: str) -> Dict[str, float]:
    return _preference_store.get(user_id, {
        "verbosity": 0.5,
        "technicality": 0.5,
        "empathy_weight": 0.5
    })

def update_preference_vector(user_id: str, emotion: str, intent: str) -> None:
    prefs = get_preference_vector(user_id)
    if emotion == "frustrated":
        prefs["empathy_weight"] = min(1.0, prefs["empathy_weight"] + 0.1)
        prefs["verbosity"] = max(0.0, prefs["verbosity"] - 0.1)
    elif emotion == "curious":
        prefs["verbosity"] = min(1.0, prefs["verbosity"] + 0.1)
        prefs["technicality"] = min(1.0, prefs["technicality"] + 0.1)
    _preference_store[user_id] = prefs
