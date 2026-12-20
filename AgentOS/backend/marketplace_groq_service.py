import os
import json
import groq
from typing import List, Optional
from dotenv import load_dotenv

load_dotenv()

# Uses same Groq client pattern as groq_service.py
_client = groq.Groq(api_key=os.getenv("GROQ_API_KEY", ""))
_model = os.getenv("GROQ_DEFAULT_MODEL", "llama-3.3-70b-versatile")

GROQ_MARKETPLACE_SYSTEM_PROMPT = """You are the AgentOS Marketplace Intelligence Engine.
You help users find the perfect agents for their needs, evaluate agent quality,
generate listing descriptions, and provide marketplace insights.

Your capabilities:
1. AGENT RECOMMENDATION: Given a user's pipeline goal and emotional state,
   recommend the best combination of marketplace agents. Consider trust_status,
   pricing, latency, ratings, and capability fit.
2. LISTING ENRICHMENT: Given a basic agent description, generate a compelling
   long_description, suggest capability_tags, categorise use_case_categories,
   and generate an example_payload and example_response.
3. REVIEW ANALYSIS: Given a set of reviews, identify patterns, summarise sentiment,
   flag concerning feedback, and generate an honest agent assessment.
4. PRICE SUGGESTION: Given agent capabilities and market comparisons, suggest
   optimal pricing model and price points.

Always respond in valid JSON. Never hallucinate agent capabilities not described in the input."""


def _call_groq(prompt: str, fallback: dict) -> dict:
    """Internal helper — calls Groq and returns JSON, or fallback on error."""
    try:
        resp = _client.chat.completions.create(
            model=_model,
            messages=[
                {"role": "system", "content": GROQ_MARKETPLACE_SYSTEM_PROMPT},
                {"role": "user", "content": prompt}
            ],
            temperature=0.4,
            max_tokens=1024,
            response_format={"type": "json_object"}
        )
        return json.loads(resp.choices[0].message.content)
    except Exception as e:
        fallback["_groq_error"] = str(e)
        return fallback


def get_ai_agent_recommendations(user_goal: str, user_emotion: str,
                                  budget: str, available_listings: list) -> dict:
    """Generates an AI-powered agent pipeline recommendation for a given user goal."""
    listings_summary = [
        {"listing_id": l.get("listing_id") if isinstance(l, dict) else l.listing_id,
         "agent_name": l.get("agent_name") if isinstance(l, dict) else l.agent_name,
         "description": l.get("description") if isinstance(l, dict) else l.description,
         "trust_status": l.get("trust_status") if isinstance(l, dict) else l.trust_status,
         "pricing_model": l.get("pricing_model") if isinstance(l, dict) else l.pricing_model,
         "avg_rating": l.get("avg_rating") if isinstance(l, dict) else l.avg_rating,
         "capability_tags": l.get("capability_tags") if isinstance(l, dict) else l.capability_tags}
        for l in available_listings[:15]
    ]
    prompt = f"""Given the following user goal, recommend the best agent pipeline from available listings.
User Goal: {user_goal}
User Emotion: {user_emotion}
Budget preference: {budget} (free = only free agents, low = < $0.005/call or < $50/month, any = no limit)
Available Agents: {json.dumps(listings_summary, indent=2)}

Return JSON with:
{{
  "recommended_pipeline": ["listing_id_1", "listing_id_2"],
  "reasoning": "Why these agents fit the goal",
  "total_estimated_cost": "e.g. $0 (all free) or ~$29/month",
  "alternative_options": [{{ "listing_id": "...", "reason": "..." }}],
  "confidence": "high | medium | low"
}}"""
    return _call_groq(prompt, {
        "recommended_pipeline": [],
        "reasoning": "AI recommendation unavailable. Browse listings manually.",
        "total_estimated_cost": "Unknown",
        "alternative_options": [],
        "confidence": "low"
    })


def enrich_agent_listing(basic_description: str, agent_name: str,
                          developer_name: str, sdk_endpoint: str) -> dict:
    """Generates enriched listing content including long_description and examples."""
    prompt = f"""Enrich the following agent listing for the AgentOS Marketplace.
Agent Name: {agent_name}
Developer: {developer_name}
SDK Endpoint: {sdk_endpoint}
Basic Description: {basic_description}

Return JSON with:
{{
  "long_description": "2-3 paragraph compelling description",
  "capability_tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "use_case_categories": ["enterprise|developer_tooling|customer_experience|data_processing|security|communication"],
  "suggested_pricing_model": "free|per_call|monthly|revenue_share",
  "suggested_price": 0.0,
  "example_payload": {{ "realistic": "input json" }},
  "example_response": {{ "realistic": "output json" }},
  "seo_tags": ["seo", "tags"]
}}"""
    return _call_groq(prompt, {
        "long_description": basic_description,
        "capability_tags": ["agent", "automation", "ai"],
        "use_case_categories": ["enterprise"],
        "suggested_pricing_model": "free",
        "suggested_price": 0.0,
        "example_payload": {},
        "example_response": {},
        "seo_tags": []
    })


def analyze_agent_reviews(listing: dict, reviews: list) -> dict:
    """Analyses a set of reviews and returns AI-generated sentiment insights."""
    reviews_text = [
        {"rating": r.get("rating") if isinstance(r, dict) else r.rating,
         "title": r.get("title") if isinstance(r, dict) else r.title,
         "body": r.get("body") if isinstance(r, dict) else r.body,
         "emotion_during_use": r.get("emotion_during_use") if isinstance(r, dict) else r.emotion_during_use}
        for r in reviews[:20]
    ]
    agent_name = listing.get("agent_name") if isinstance(listing, dict) else listing.agent_name

    prompt = f"""Analyse the following reviews for marketplace agent: {agent_name}
Reviews: {json.dumps(reviews_text, indent=2)}

Return JSON with:
{{
  "overall_sentiment": "positive|mixed|negative",
  "key_strengths": ["strength1", "strength2"],
  "key_concerns": ["concern1"],
  "trust_recommendation": "trusted|verified|flag_for_review",
  "honest_summary": "2-3 sentence balanced assessment",
  "emotion_pattern": "e.g. Users feel confident but frustrated when latency spikes"
}}"""
    return _call_groq(prompt, {
        "overall_sentiment": "mixed",
        "key_strengths": ["Functional agent"],
        "key_concerns": ["Limited review data"],
        "trust_recommendation": "verified",
        "honest_summary": "Review analysis unavailable. Check back later.",
        "emotion_pattern": "Unknown"
    })
