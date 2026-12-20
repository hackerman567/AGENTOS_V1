import httpx
import json

BASE_URL = "http://localhost:8000"

def sep(title):
    print(f"\n{'=' * 70}")
    print(f"🧪 {title}")
    print(f"{'-' * 70}")

def passed_tests():
    pass

phases_passed = 0

with httpx.Client(base_url=BASE_URL, timeout=30.0) as client:

    # ─── PHASE 1: Developer Ecosystem ────────────────────────────────────────
    sep("PHASE 1/5: Developer Ecosystem")
    phase1_ok = True
    try:
        r1 = client.post("/api/v1/marketplace/developers/register", json={
            "name": "Demo Dev A", "email": "devA@demo.ai",
            "organisation": "DemoAI Labs", "bio": "Building cutting-edge workflow agents.",
            "website": "https://demoai.io"
        })
        r2 = client.post("/api/v1/marketplace/developers/register", json={
            "name": "Demo Dev B", "email": "devB@demo.ai",
            "organisation": "NexusBot", "bio": "Specialised in data processing agents.",
            "website": "https://nexusbot.io"
        })
        dev_a = r1.json()
        dev_b = r2.json()
        print(f"✅ Registered: {dev_a['name']} | Trust Tier: {dev_a['trust_tier']}")
        print(f"✅ Registered: {dev_b['name']} | Trust Tier: {dev_b['trust_tier']}")
        print(f"   dev_a ID: {dev_a['developer_id']}")
    except Exception as e:
        print(f"❌ Phase 1 FAILED: {e}")
        dev_a = None
        phase1_ok = False

    if phase1_ok:
        phases_passed += 1
        print("✅ PHASE 1 PASSED")

    # ─── PHASE 2: Agent Publishing Pipeline ──────────────────────────────────
    sep("PHASE 2/5: Agent Publishing Pipeline (AI-Enriched Listing)")
    phase2_ok = True
    new_listing = None
    try:
        submit_r = client.post("/api/v1/marketplace/listings/submit", json={
            "developer_id": dev_a["developer_id"],
            "agent_name": "DataSync Maestro",
            "description": "Synchronises enterprise data across Salesforce, HubSpot, and Postgres in real time.",
            "pricing_model": "monthly",
            "monthly_price": 39.0,
            "version": "1.0.0",
            "sdk_endpoint": "https://api.demoai.io/datasync/v1",
            "health_check_url": "https://api.demoai.io/datasync/health",
            "documentation_url": "https://docs.demoai.io/datasync"
        })
        new_listing = submit_r.json()
        listing_id = new_listing.get("listing_id")
        print(f"✅ Submitted: {new_listing.get('agent_name')} | Status: {new_listing.get('status')}")
        print(f"   AI-Generated Long Description:\n   {new_listing.get('long_description', '')[:200]}...")
        print(f"   AI Tags: {new_listing.get('capability_tags')}")

        # Approve it
        approve_r = client.post(f"/api/v1/marketplace/listings/{listing_id}/approve",
                                json={"reviewer_id": "admin-001"},
                                headers={"x-user-role": "admin"})
        approved = approve_r.json()
        print(f"\n✅ Approved: Trust Status = {approved.get('trust_status')} | Status = {approved.get('status')}")
    except Exception as e:
        print(f"❌ Phase 2 FAILED: {e}")
        phase2_ok = False

    if phase2_ok:
        phases_passed += 1
        print("✅ PHASE 2 PASSED")

    # ─── PHASE 3: Search & Discovery ─────────────────────────────────────────
    sep("PHASE 3/5: Search & Discovery + AI Recommendations")
    phase3_ok = True
    try:
        r = client.get("/api/v1/marketplace/search?q=customer support automation")
        res = r.json()
        print(f"✅ Search 'customer support': {res['total_count']} results found")
        for l in res["listings"]:
            print(f"   - {l['agent_name']} | Rating: {l['avg_rating']} | Installs: {l['total_installs']}")

        r2 = client.get("/api/v1/marketplace/search?pricing=free")
        print(f"\n✅ Free agents only: {r2.json()['total_count']} found")

        r3 = client.get("/api/v1/marketplace/search?min_rating=4.0&sort=installs")
        d3 = r3.json()
        print(f"\n✅ min_rating=4.0 sorted by installs: {d3['total_count']} results")
        for l in d3["listings"][:3]:
            print(f"   - {l['agent_name']}: ⭐ {l['avg_rating']} | 📦 {l['total_installs']} installs")

        rec_r = client.post("/api/v1/marketplace/recommend", json={
            "user_goal": "I need to automate employee onboarding",
            "user_emotion": "curious",
            "budget": "any",
            "user_id": "judge-001"
        })
        rec = rec_r.json()
        print(f"\n✅ AI Recommendation:")
        print(f"   Pipeline: {rec.get('recommended_pipeline')}")
        print(f"   Reasoning: {rec.get('reasoning', '')[:150]}...")
        print(f"   Cost: {rec.get('total_estimated_cost')} | Confidence: {rec.get('confidence')}")
    except Exception as e:
        print(f"❌ Phase 3 FAILED: {e}")
        phase3_ok = False

    if phase3_ok:
        phases_passed += 1
        print("✅ PHASE 3 PASSED")

    # ─── PHASE 4: Install & Revenue Flow ─────────────────────────────────────
    sep("PHASE 4/5: Install & Revenue Flow")
    phase4_ok = True
    try:
        # Install CodeReview AI (per_call) and HR Onboarding Pro (free)
        r1 = client.post("/api/v1/marketplace/listings/lst-004/install", json={"user_id": "revenue-test-user"})
        r2 = client.post("/api/v1/marketplace/listings/lst-001/install", json={"user_id": "revenue-test-user"})
        print(f"✅ Installed: {r1.json().get('listing_name')}")
        print(f"✅ Installed: {r2.json().get('listing_name')}")

        # Record 5 calls on the per_call agent
        for i in range(5):
            client.post("/api/v1/marketplace/listings/lst-004/call", json={"user_id": "revenue-test-user"})
        call_r = client.post("/api/v1/marketplace/listings/lst-004/call", json={"user_id": "revenue-test-user"})
        call_data = call_r.json()
        print(f"\n✅ Recorded 6 calls | Total spent: ${call_data.get('total_spent', 0):.4f}")
        print(f"   Calls made: {call_data.get('calls_made')}")

        # Developer revenue report
        rev_r = client.get("/api/v1/marketplace/developers/dev-002/revenue")
        rev = rev_r.json()
        print(f"\n✅ Developer Revenue (Marcus Chen):")
        print(f"   Monthly Revenue: ${rev.get('monthly_revenue', 0):.2f}")
        print(f"   Projected Next Month: ${rev.get('projected_next_month', 0):.2f}")
        print(f"   Trust Tier: {rev.get('trust_tier')}")
    except Exception as e:
        print(f"❌ Phase 4 FAILED: {e}")
        phase4_ok = False

    if phase4_ok:
        phases_passed += 1
        print("✅ PHASE 4 PASSED")

    # ─── PHASE 5: Review & Trust System ──────────────────────────────────────
    sep("PHASE 5/5: Review System + Trust Auto-Upgrade + AI Analysis")
    phase5_ok = True
    try:
        reviews_to_add = [
            (5, "Exceptional agent", "Saved our team hours every week. Highly reliable.", "confident"),
            (4, "Good with minor issues", "Works well, occasional latency spikes during peak hours.", "neutral"),
            (2, "Needs improvement", "Configuration is confusing and docs are outdated.", "frustrated"),
        ]
        for rating, title, body, emotion in reviews_to_add:
            client.post("/api/v1/marketplace/listings/lst-004/reviews", json={
                "user_id": f"reviewer-{rating}",
                "user_role": "developer",
                "rating": rating,
                "title": title,
                "body": body,
                "emotion_during_use": emotion,
                "was_sandboxed": True
            })

        summary_r = client.get("/api/v1/marketplace/listings/lst-004/reviews")
        summary_data = summary_r.json()["summary"]
        print(f"✅ Review Summary for CodeReview AI:")
        print(f"   Avg Rating: {summary_data.get('avg_rating')} | Count: {summary_data.get('rating_count')}")
        print(f"   Distribution: {summary_data.get('rating_distribution')}")
        print(f"   Emotion Breakdown: {summary_data.get('emotion_breakdown')}")

        listing_data = client.get("/api/v1/marketplace/listings/lst-004").json()
        trust = listing_data["listing"]["trust_status"]
        print(f"\n✅ Updated Trust Status: {trust}")

        print("\n🤖 Running AI Review Analysis (Groq)...")
        analysis_r = client.get("/api/v1/marketplace/listings/lst-004/analysis")
        analysis = analysis_r.json()
        print(f"✅ Overall Sentiment: {analysis.get('overall_sentiment')}")
        print(f"   Key Strengths: {analysis.get('key_strengths')}")
        print(f"   Key Concerns: {analysis.get('key_concerns')}")
        print(f"   Trust Recommendation: {analysis.get('trust_recommendation')}")
        print(f"   Honest Summary: {analysis.get('honest_summary', '')[:200]}")
    except Exception as e:
        print(f"❌ Phase 5 FAILED: {e}")
        phase5_ok = False

    if phase5_ok:
        phases_passed += 1
        print("✅ PHASE 5 PASSED")

print(f"\n{'#' * 70}")
print(f"🏆 MARKETPLACE TEST SUMMARY: {phases_passed}/5 PHASES PASSED")
print(f"{'#' * 70}\n")
