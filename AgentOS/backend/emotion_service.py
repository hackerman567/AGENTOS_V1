import time
from schemas import EmotionContext, RawTextSignals

def detect_emotion(user_message: str) -> EmotionContext:
    # REPLACE WITH HUGGINGFACE ENDPOINT when ready
    start_time = time.perf_counter()
    text = user_message.lower()
    
    frustrated_kw = ["broken", "failing", "not working", "error", "crash", "stuck", "wrong", "hate", "useless"]
    curious_kw = ["how", "why", "what if", "explain", "tell me", "interesting", "learn", "understand"]
    confident_kw = ["deploy", "run", "execute", "start", "do it", "go ahead", "confirm", "yes", "proceed"]
    confused_kw = ["confused", "lost", "dont understand", "what does", "unclear", "help", "huh", "what is"]
    
    detected = "neutral"
    sentiment = 0.5
    tone = "neutral"
    rhythm = "normal"
    confidence = 0.85
    
    if any(k in text for k in frustrated_kw):
        detected = "frustrated"
        sentiment = -0.8
        tone = "aggressive"
        rhythm = "erratic"
        confidence = 0.92
    elif any(k in text for k in confused_kw):
        detected = "confused"
        sentiment = -0.2
        tone = "uncertain"
        rhythm = "slow"
        confidence = 0.88
    elif any(k in text for k in curious_kw):
        detected = "curious"
        sentiment = 0.5
        tone = "inquisitive"
        rhythm = "normal"
        confidence = 0.90
    elif any(k in text for k in confident_kw):
        detected = "confident"
        sentiment = 0.8
        tone = "assertive"
        rhythm = "fast"
        confidence = 0.95
        
    latency = int((time.perf_counter() - start_time) * 1000)
    
    return EmotionContext(
        detected_emotion=detected,
        emotion_confidence=confidence,
        sentiment_score=sentiment,
        classifier_latency_ms=latency,
        raw_text_signals=RawTextSignals(tone=tone, typing_rhythm=rhythm)
    )
