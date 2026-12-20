import uuid
import random
from datetime import datetime
from typing import Dict, List, Optional, Any
from pydantic import BaseModel, Field, field_validator

# REPLACE WITH POSTGRESQL when ready

# ─── Models ───────────────────────────────────────────────────────────────────

class AgentListing(BaseModel):
    listing_id: str
    agent_id: str
    developer_id: str
    developer_name: str
    agent_name: str
    description: str
    long_description: str = ""
    capability_tags: List[str] = []
    use_case_categories: List[str] = []
    trust_status: str = "pending"
    pricing_model: str = "free"
    price_per_call: float = 0.0
    monthly_price: float = 0.0
    revenue_share_percent: float = 0.0
    avg_latency_ms: int = 200
    version: str = "1.0.0"
    sdk_endpoint: str = ""
    health_check_url: str = ""
    documentation_url: str = ""
    total_installs: int = 0
    total_calls_lifetime: int = 0
    avg_rating: float = 0.0
    rating_count: int = 0
    monthly_revenue: float = 0.0
    status: str = "under_review"
    submitted_at: datetime = Field(default_factory=datetime.utcnow)
    approved_at: Optional[datetime] = None
    tags: List[str] = []
    example_payload: Optional[dict] = None
    example_response: Optional[dict] = None


class AgentReview(BaseModel):
    review_id: str
    listing_id: str
    user_id: str
    user_role: str
    rating: int
    title: str
    body: str
    pipeline_id: Optional[str] = None
    emotion_during_use: Optional[str] = None
    was_sandboxed: bool = False
    verified_purchase: bool = False
    helpful_votes: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)

    @field_validator("rating")
    @classmethod
    def rating_range(cls, v):
        if not 1 <= v <= 5:
            raise ValueError("Rating must be between 1 and 5")
        return v


class DeveloperProfile(BaseModel):
    developer_id: str
    name: str
    email: str
    organisation: str
    bio: str
    website: Optional[str] = None
    total_agents_published: int = 0
    total_installs_across_agents: int = 0
    total_lifetime_revenue: float = 0.0
    avg_rating_across_agents: float = 0.0
    trust_tier: str = "new"
    joined_at: datetime = Field(default_factory=datetime.utcnow)
    is_verified_developer: bool = False
    payout_wallet: Optional[str] = None


class AgentInstall(BaseModel):
    install_id: str
    listing_id: str
    user_id: str
    organisation_id: Optional[str] = None
    installed_at: datetime = Field(default_factory=datetime.utcnow)
    pricing_model_at_install: str
    last_used_at: Optional[datetime] = None
    total_calls_made: int = 0
    total_spent: float = 0.0


class SearchResult(BaseModel):
    listings: List[AgentListing]
    total_count: int
    page: int
    page_size: int
    has_next: bool


# ─── Store ────────────────────────────────────────────────────────────────────

class MarketplaceStore:
    def __init__(self):
        self._listings: Dict[str, AgentListing] = {}
        self._reviews: Dict[str, List[AgentReview]] = {}  # listing_id -> reviews
        self._developers: Dict[str, DeveloperProfile] = {}
        self._installs: Dict[str, AgentInstall] = {}  # f"{listing_id}:{user_id}" -> install
        self._all_reviews: Dict[str, AgentReview] = {}  # review_id -> review
        self._seed()

    # ─── Developer Methods ────────────────────────────────────────────────────

    def register_developer(self, name: str, email: str, organisation: str,
                           bio: str, website: Optional[str] = None) -> DeveloperProfile:
        """Registers a new developer and returns their profile."""
        dev = DeveloperProfile(
            developer_id=str(uuid.uuid4()),
            name=name, email=email, organisation=organisation,
            bio=bio, website=website
        )
        self._developers[dev.developer_id] = dev
        return dev

    def get_developer(self, developer_id: str) -> Optional[DeveloperProfile]:
        """Returns a developer profile by ID."""
        return self._developers.get(developer_id)

    def update_developer_stats(self, developer_id: str) -> None:
        """Recalculates and updates all stats for a developer."""
        dev = self._developers.get(developer_id)
        if not dev:
            return
        listings = self.get_listings_by_developer(developer_id)
        dev.total_agents_published = len(listings)
        dev.total_installs_across_agents = sum(l.total_installs for l in listings)
        dev.total_lifetime_revenue = sum(l.monthly_revenue for l in listings)
        ratings = [l.avg_rating for l in listings if l.rating_count > 0]
        dev.avg_rating_across_agents = round(sum(ratings) / len(ratings), 2) if ratings else 0.0
        n = dev.total_agents_published
        r = dev.avg_rating_across_agents
        if n >= 10 and r >= 4.5:
            dev.trust_tier = "platinum"
        elif n >= 6 and r >= 4.0:
            dev.trust_tier = "gold"
        elif n >= 3 and r >= 3.5:
            dev.trust_tier = "silver"
        elif n >= 1 and r >= 3.0:
            dev.trust_tier = "bronze"
        else:
            dev.trust_tier = "new"
        self._developers[developer_id] = dev

    def list_developers(self, trust_tier_filter: Optional[str] = None) -> List[DeveloperProfile]:
        """Returns list of all developers, optionally filtered by trust tier."""
        devs = list(self._developers.values())
        if trust_tier_filter:
            devs = [d for d in devs if d.trust_tier == trust_tier_filter]
        return devs

    # ─── Listing Methods ──────────────────────────────────────────────────────

    def submit_agent(self, developer_id: str, agent_data: dict) -> Optional[AgentListing]:
        """Submits a new agent for marketplace review."""
        dev = self._developers.get(developer_id)
        if not dev:
            return None
        listing = AgentListing(
            listing_id=str(uuid.uuid4()),
            agent_id=str(uuid.uuid4()),
            developer_id=developer_id,
            developer_name=dev.name,
            status="under_review",
            trust_status="pending",
            **agent_data
        )
        self._listings[listing.listing_id] = listing
        self._reviews[listing.listing_id] = []
        return listing

    def approve_agent(self, listing_id: str, reviewer_id: str) -> Optional[AgentListing]:
        """Approves an agent listing and marks it as active."""
        listing = self._listings.get(listing_id)
        if not listing:
            return None
        listing.trust_status = "verified"
        listing.status = "active"
        listing.approved_at = datetime.utcnow()
        self._listings[listing_id] = listing
        self.update_developer_stats(listing.developer_id)
        return listing

    def reject_agent(self, listing_id: str, reason: str) -> Optional[AgentListing]:
        """Rejects an agent listing."""
        listing = self._listings.get(listing_id)
        if not listing:
            return None
        listing.trust_status = "rejected"
        listing.status = "under_review"
        self._listings[listing_id] = listing
        return listing

    def get_listing(self, listing_id: str) -> Optional[AgentListing]:
        """Returns a listing by its ID."""
        return self._listings.get(listing_id)

    def get_listings_by_developer(self, developer_id: str) -> List[AgentListing]:
        """Returns all listings belonging to a developer."""
        return [l for l in self._listings.values() if l.developer_id == developer_id]

    def update_listing(self, listing_id: str, fields: dict) -> Optional[AgentListing]:
        """Updates specified fields on a listing."""
        listing = self._listings.get(listing_id)
        if not listing:
            return None
        updated = listing.model_copy(update=fields)
        self._listings[listing_id] = updated
        return updated

    # ─── Search Methods ───────────────────────────────────────────────────────

    def search_listings(self, query: Optional[str] = None,
                        categories: Optional[List[str]] = None,
                        trust_filter: Optional[List[str]] = None,
                        pricing_model: Optional[str] = None,
                        max_price: Optional[float] = None,
                        min_rating: Optional[float] = None,
                        sort_by: str = "relevance",
                        page: int = 1,
                        page_size: int = 10) -> SearchResult:
        """Searches and filters marketplace listings with pagination."""
        results = [l for l in self._listings.values() if l.status == "active"]

        if query:
            q = query.lower()
            results = [l for l in results if
                       q in l.agent_name.lower() or
                       q in l.description.lower() or
                       any(q in t.lower() for t in l.capability_tags) or
                       any(q in c.lower() for c in l.use_case_categories)]

        if categories:
            results = [l for l in results if any(c in l.use_case_categories for c in categories)]

        if trust_filter:
            results = [l for l in results if l.trust_status in trust_filter]

        if pricing_model:
            results = [l for l in results if l.pricing_model == pricing_model]

        if max_price is not None:
            results = [l for l in results if
                       (l.pricing_model == "free") or
                       (l.pricing_model == "per_call" and l.price_per_call <= max_price) or
                       (l.pricing_model == "monthly" and l.monthly_price <= max_price)]

        if min_rating is not None:
            results = [l for l in results if l.avg_rating >= min_rating]

        if sort_by == "rating":
            results.sort(key=lambda l: l.avg_rating, reverse=True)
        elif sort_by == "installs":
            results.sort(key=lambda l: l.total_installs, reverse=True)
        elif sort_by == "price":
            results.sort(key=lambda l: l.monthly_price + l.price_per_call)
        elif sort_by == "newest":
            results.sort(key=lambda l: l.submitted_at, reverse=True)

        total = len(results)
        start = (page - 1) * page_size
        end = start + page_size
        page_results = results[start:end]

        return SearchResult(
            listings=page_results,
            total_count=total,
            page=page,
            page_size=page_size,
            has_next=end < total
        )

    # ─── Review Methods ───────────────────────────────────────────────────────

    def add_review(self, listing_id: str, user_id: str, user_role: str,
                   rating: int, title: str, body: str,
                   pipeline_id: Optional[str] = None,
                   emotion_during_use: Optional[str] = None,
                   was_sandboxed: bool = False) -> Optional[AgentReview]:
        """Adds a review and recalculates listing avg_rating."""
        listing = self._listings.get(listing_id)
        if not listing:
            return None
        install_key = f"{listing_id}:{user_id}"
        verified = install_key in self._installs
        review = AgentReview(
            review_id=str(uuid.uuid4()),
            listing_id=listing_id,
            user_id=user_id,
            user_role=user_role,
            rating=rating,
            title=title,
            body=body,
            pipeline_id=pipeline_id,
            emotion_during_use=emotion_during_use,
            was_sandboxed=was_sandboxed,
            verified_purchase=verified
        )
        self._reviews.setdefault(listing_id, []).append(review)
        self._all_reviews[review.review_id] = review

        reviews = self._reviews[listing_id]
        listing.rating_count = len(reviews)
        listing.avg_rating = round(sum(r.rating for r in reviews) / listing.rating_count, 2)

        if listing.avg_rating >= 4.5 and listing.rating_count >= 10:
            listing.trust_status = "trusted"
        elif listing.avg_rating < 2.0 and listing.rating_count >= 5:
            listing.status = "under_review"

        self._listings[listing_id] = listing
        return review

    def get_reviews(self, listing_id: str, sort_by: str = "helpful") -> List[AgentReview]:
        """Returns sorted reviews for a listing."""
        reviews = self._reviews.get(listing_id, [])
        if sort_by == "helpful":
            return sorted(reviews, key=lambda r: r.helpful_votes, reverse=True)
        elif sort_by == "rating":
            return sorted(reviews, key=lambda r: r.rating, reverse=True)
        else:
            return sorted(reviews, key=lambda r: r.created_at, reverse=True)

    def vote_helpful(self, review_id: str) -> Optional[AgentReview]:
        """Increments the helpful_votes count on a review."""
        review = self._all_reviews.get(review_id)
        if not review:
            return None
        review.helpful_votes += 1
        self._all_reviews[review_id] = review
        return review

    def get_review_summary(self, listing_id: str) -> dict:
        """Returns aggregated statistics for a listing's reviews."""
        reviews = self._reviews.get(listing_id, [])
        if not reviews:
            return {"avg_rating": 0.0, "rating_count": 0, "rating_distribution": {str(i): 0 for i in range(1, 6)}}

        dist = {str(i): 0 for i in range(1, 6)}
        emotions = {}
        for r in reviews:
            dist[str(r.rating)] = dist.get(str(r.rating), 0) + 1
            if r.emotion_during_use:
                emotions[r.emotion_during_use] = emotions.get(r.emotion_during_use, 0) + 1

        sorted_reviews = sorted(reviews, key=lambda r: r.rating)
        top_critical = sorted_reviews[0] if sorted_reviews else None
        top_positive = sorted_reviews[-1] if sorted_reviews else None

        avg = round(sum(r.rating for r in reviews) / len(reviews), 2)
        return {
            "avg_rating": avg,
            "rating_count": len(reviews),
            "rating_distribution": dist,
            "top_positive_review": top_positive,
            "top_critical_review": top_critical,
            "emotion_breakdown": emotions
        }

    # ─── Install Methods ──────────────────────────────────────────────────────

    def install_agent(self, listing_id: str, user_id: str,
                      organisation_id: Optional[str] = None) -> Optional[AgentInstall]:
        """Installs an agent for a user and updates listing stats."""
        listing = self._listings.get(listing_id)
        if not listing:
            return None
        key = f"{listing_id}:{user_id}"
        if key in self._installs:
            return self._installs[key]
        install = AgentInstall(
            install_id=str(uuid.uuid4()),
            listing_id=listing_id,
            user_id=user_id,
            organisation_id=organisation_id,
            pricing_model_at_install=listing.pricing_model,
            total_spent=listing.monthly_price if listing.pricing_model == "monthly" else 0.0
        )
        self._installs[key] = install
        listing.total_installs += 1
        self._listings[listing_id] = listing
        self.update_developer_stats(listing.developer_id)
        return install

    def record_agent_call(self, listing_id: str, user_id: str) -> Optional[dict]:
        """Records an agent API call and calculates any per-call revenue."""
        key = f"{listing_id}:{user_id}"
        install = self._installs.get(key)
        listing = self._listings.get(listing_id)
        if not install or not listing:
            return None
        install.total_calls_made += 1
        install.last_used_at = datetime.utcnow()
        revenue = 0.0
        if listing.pricing_model == "per_call":
            revenue = listing.price_per_call
            install.total_spent += revenue
            listing.monthly_revenue += revenue
            listing.total_calls_lifetime += 1
        self._installs[key] = install
        self._listings[listing_id] = listing
        return {"calls_made": install.total_calls_made, "total_spent": install.total_spent, "agent_name": listing.agent_name}

    def uninstall_agent(self, listing_id: str, user_id: str) -> bool:
        """Removes an agent install for a user."""
        key = f"{listing_id}:{user_id}"
        if key in self._installs:
            del self._installs[key]
            return True
        return False

    def get_user_installs(self, user_id: str) -> List[AgentInstall]:
        """Returns all installs for a given user."""
        return [i for i in self._installs.values() if i.user_id == user_id]

    def get_install(self, listing_id: str, user_id: str) -> Optional[AgentInstall]:
        """Returns a specific install record."""
        return self._installs.get(f"{listing_id}:{user_id}")

    # ─── Analytics Methods ────────────────────────────────────────────────────

    def get_marketplace_stats(self) -> dict:
        """Returns aggregated platform-wide marketplace statistics."""
        all_listings = list(self._listings.values())
        active = [l for l in all_listings if l.status == "active"]
        by_installs = sorted(active, key=lambda l: l.total_installs, reverse=True)[:5]
        by_rating = sorted(active, key=lambda l: l.avg_rating, reverse=True)[:5]
        devs = list(self._developers.values())
        top_devs = sorted(devs, key=lambda d: d.total_lifetime_revenue, reverse=True)[:3]
        cat_count = {}
        pricing_count = {}
        for l in active:
            for c in l.use_case_categories:
                cat_count[c] = cat_count.get(c, 0) + 1
            pricing_count[l.pricing_model] = pricing_count.get(l.pricing_model, 0) + 1
        all_ratings = [l.avg_rating for l in active if l.rating_count > 0]
        platform_avg = round(sum(all_ratings) / len(all_ratings), 2) if all_ratings else 0.0

        return {
            "total_listings": len(all_listings),
            "active_listings": len(active),
            "total_developers": len(self._developers),
            "total_installs": sum(l.total_installs for l in all_listings),
            "total_calls_today": random.randint(1000, 9999),
            "top_agents_by_installs": [l.model_dump() for l in by_installs],
            "top_agents_by_rating": [l.model_dump() for l in by_rating],
            "top_developers": [d.model_dump() for d in top_devs],
            "category_breakdown": cat_count,
            "pricing_breakdown": pricing_count,
            "avg_rating_platform": platform_avg
        }

    # ─── Pre-seed ─────────────────────────────────────────────────────────────

    def _seed(self):
        """Populates the store with realistic pre-seeded data."""
        d1 = DeveloperProfile(developer_id="dev-001", name="Anika Sharma",
                              email="anika@entai.io", organisation="EntAI Solutions",
                              bio="Enterprise AI specialist with 8 years building HR and compliance automation.",
                              website="https://entai.io", total_agents_published=3,
                              trust_tier="silver", is_verified_developer=True,
                              joined_at=datetime(2025, 1, 15))
        d2 = DeveloperProfile(developer_id="dev-002", name="Marcus Chen",
                              email="marcus@devforge.ai", organisation="DevForge AI",
                              bio="Full-stack developer turned AI agent builder. Specialises in CI/CD automation.",
                              website="https://devforge.ai", total_agents_published=3,
                              trust_tier="silver", is_verified_developer=True,
                              joined_at=datetime(2025, 3, 10))
        d3 = DeveloperProfile(developer_id="dev-003", name="Priya Nair",
                              email="priya@cxlab.ai", organisation="CXLab",
                              bio="Customer experience AI researcher. Builds emotion-aware agents.",
                              website="https://cxlab.ai", total_agents_published=2,
                              trust_tier="bronze", is_verified_developer=True,
                              joined_at=datetime(2025, 6, 1))
        self._developers = {"dev-001": d1, "dev-002": d2, "dev-003": d3}

        listings_seed = [
            AgentListing(listing_id="lst-001", agent_id="agent-hr-01", developer_id="dev-001", developer_name="Anika Sharma",
                         agent_name="HR Onboarding Pro", description="Automates end-to-end new hire onboarding workflows.",
                         long_description="HR Onboarding Pro is an enterprise-grade agent that handles document collection, role assignment, access provisioning, and manager notifications — all automatically.",
                         capability_tags=["onboarding", "hr", "employee", "document-collection", "access-provisioning"],
                         use_case_categories=["enterprise"], trust_status="trusted", pricing_model="free",
                         avg_latency_ms=320, version="2.1.0", total_installs=482, avg_rating=4.8, rating_count=54,
                         status="active", approved_at=datetime(2025, 2, 1), monthly_revenue=0.0,
                         sdk_endpoint="https://api.entai.io/hr-onboard/v2", health_check_url="https://api.entai.io/hr-onboard/health",
                         documentation_url="https://docs.entai.io/hr-onboard",
                         tags=["free", "enterprise", "popular"],
                         example_payload={"employee_id": "E001", "role": "engineer", "start_date": "2026-07-01"},
                         example_response={"status": "onboarded", "access_granted": True, "manager_notified": True}),
            AgentListing(listing_id="lst-002", agent_id="agent-compliance-02", developer_id="dev-001", developer_name="Anika Sharma",
                         agent_name="Compliance Guard", description="Real-time compliance checks for HR and legal policies.",
                         long_description="Compliance Guard continuously validates employee actions against your policy set, flagging violations before they escalate.",
                         capability_tags=["compliance", "legal", "policy", "audit", "risk"],
                         use_case_categories=["enterprise", "security"], trust_status="verified", pricing_model="monthly",
                         monthly_price=29.0, avg_latency_ms=450, version="1.5.2", total_installs=211, avg_rating=4.3, rating_count=28,
                         status="active", approved_at=datetime(2025, 3, 5), monthly_revenue=6119.0,
                         sdk_endpoint="https://api.entai.io/compliance/v1", health_check_url="https://api.entai.io/compliance/health",
                         documentation_url="https://docs.entai.io/compliance",
                         tags=["security", "enterprise"],
                         example_payload={"action": "data_export", "user_id": "U001", "policy_set": "GDPR"},
                         example_response={"compliant": True, "flags": [], "audit_id": "AUD-001"}),
            AgentListing(listing_id="lst-003", agent_id="agent-calendar-03", developer_id="dev-001", developer_name="Anika Sharma",
                         agent_name="Smart Calendar Agent", description="Schedules meetings, onboarding sessions, and syncs with Google Calendar.",
                         long_description="Smart Calendar Agent removes the scheduling back-and-forth by intelligently finding open slots, sending invites, and syncing with major calendar systems.",
                         capability_tags=["scheduling", "calendar", "meetings", "integration"],
                         use_case_categories=["enterprise", "communication"], trust_status="verified", pricing_model="free",
                         avg_latency_ms=180, version="1.2.0", total_installs=319, avg_rating=4.1, rating_count=41,
                         status="active", approved_at=datetime(2025, 3, 20), monthly_revenue=0.0,
                         sdk_endpoint="https://api.entai.io/calendar/v1", health_check_url="https://api.entai.io/calendar/health",
                         documentation_url="https://docs.entai.io/calendar",
                         tags=["free", "integration"],
                         example_payload={"attendees": ["a@co.com", "b@co.com"], "duration_mins": 30},
                         example_response={"meeting_id": "MTG-001", "scheduled_at": "2026-07-15T10:00:00Z"}),
            AgentListing(listing_id="lst-004", agent_id="agent-codereview-04", developer_id="dev-002", developer_name="Marcus Chen",
                         agent_name="CodeReview AI", description="Automated code quality, security scanning, and review comments.",
                         long_description="CodeReview AI performs static analysis, detects security vulnerabilities, suggests refactoring, and posts inline comments on your PRs — all in under 60 seconds.",
                         capability_tags=["code", "review", "security", "static-analysis", "pr-automation"],
                         use_case_categories=["developer_tooling", "security"], trust_status="trusted", pricing_model="per_call",
                         price_per_call=0.002, avg_latency_ms=600, version="3.0.1", total_installs=387, avg_rating=4.9, rating_count=72,
                         status="active", approved_at=datetime(2025, 4, 10), monthly_revenue=2240.0,
                         sdk_endpoint="https://api.devforge.ai/codereview/v3", health_check_url="https://api.devforge.ai/codereview/health",
                         documentation_url="https://docs.devforge.ai/codereview",
                         tags=["popular", "developer"],
                         example_payload={"repo": "org/repo", "pr_number": 42, "language": "python"},
                         example_response={"issues": 3, "severity": "medium", "suggestions": ["Remove hardcoded credentials"]}),
            AgentListing(listing_id="lst-005", agent_id="agent-testgen-05", developer_id="dev-002", developer_name="Marcus Chen",
                         agent_name="TestGen Agent", description="Generates unit and integration test suites from source code automatically.",
                         long_description="TestGen Agent reads your source files and generates comprehensive test suites with edge cases, mocks, and coverage reports, integrated directly into your CI pipeline.",
                         capability_tags=["testing", "unit-tests", "integration-tests", "coverage", "ci-cd"],
                         use_case_categories=["developer_tooling"], trust_status="verified", pricing_model="per_call",
                         price_per_call=0.003, avg_latency_ms=700, version="1.8.0", total_installs=174, avg_rating=4.4, rating_count=33,
                         status="active", approved_at=datetime(2025, 5, 15), monthly_revenue=870.0,
                         sdk_endpoint="https://api.devforge.ai/testgen/v1", health_check_url="https://api.devforge.ai/testgen/health",
                         documentation_url="https://docs.devforge.ai/testgen",
                         tags=["developer", "automation"],
                         example_payload={"file_path": "app/service.py", "framework": "pytest"},
                         example_response={"tests_generated": 14, "coverage_estimate": "87%"}),
            AgentListing(listing_id="lst-006", agent_id="agent-deploy-06", developer_id="dev-002", developer_name="Marcus Chen",
                         agent_name="Zero-Downtime Deployer", description="Automated Kubernetes rolling deployments with instant rollback.",
                         long_description="Zero-Downtime Deployer orchestrates your Kubernetes deployments with canary strategy, health-check gates, and one-click rollback — all observable from your dashboard.",
                         capability_tags=["deploy", "kubernetes", "ci-cd", "rollback", "canary"],
                         use_case_categories=["developer_tooling"], trust_status="verified", pricing_model="free",
                         avg_latency_ms=900, version="2.2.0", total_installs=89, avg_rating=3.8, rating_count=18,
                         status="active", approved_at=datetime(2025, 6, 1), monthly_revenue=0.0,
                         sdk_endpoint="https://api.devforge.ai/deploy/v2", health_check_url="https://api.devforge.ai/deploy/health",
                         documentation_url="https://docs.devforge.ai/deploy",
                         tags=["free", "kubernetes"],
                         example_payload={"image": "org/app:v2.0", "cluster": "prod-k8s"},
                         example_response={"deployment_id": "DEP-001", "status": "rolling", "eta_seconds": 90}),
            AgentListing(listing_id="lst-007", agent_id="agent-emotion-09", developer_id="dev-003", developer_name="Priya Nair",
                         agent_name="Emotion Responder", description="Detects user frustration and adapts response tone in real-time.",
                         long_description="Emotion Responder uses a fine-tuned transformer model to classify user sentiment and dynamically adjusts your support agent's tone, pace, and language — reducing escalations by up to 40%.",
                         capability_tags=["emotion", "nlp", "sentiment", "response-adaptation", "customer-support"],
                         use_case_categories=["customer_experience", "communication"], trust_status="verified", pricing_model="revenue_share",
                         revenue_share_percent=15.0, avg_latency_ms=300, version="1.3.0", total_installs=203, avg_rating=4.6, rating_count=49,
                         status="active", approved_at=datetime(2025, 6, 15), monthly_revenue=1840.0,
                         sdk_endpoint="https://api.cxlab.ai/emotion/v1", health_check_url="https://api.cxlab.ai/emotion/health",
                         documentation_url="https://docs.cxlab.ai/emotion",
                         tags=["emotion", "customer"],
                         example_payload={"text": "I'm so frustrated this keeps failing!", "user_id": "U001"},
                         example_response={"emotion": "frustrated", "confidence": 0.92, "adapted_tone": "empathetic"}),
            AgentListing(listing_id="lst-008", agent_id="agent-escalation-10", developer_id="dev-003", developer_name="Priya Nair",
                         agent_name="Smart Escalation Router", description="Routes urgent tickets to the right human agent based on context and emotion.",
                         long_description="Smart Escalation Router analyses ticket content, user emotional state, and agent availability to make real-time routing decisions, ensuring critical issues reach the right person instantly.",
                         capability_tags=["escalation", "routing", "human-in-loop", "ticketing", "triage"],
                         use_case_categories=["customer_experience"], trust_status="verified", pricing_model="monthly",
                         monthly_price=49.0, avg_latency_ms=150, version="1.1.0", total_installs=52, avg_rating=4.0, rating_count=12,
                         status="active", approved_at=datetime(2025, 6, 20), monthly_revenue=2548.0,
                         sdk_endpoint="https://api.cxlab.ai/escalation/v1", health_check_url="https://api.cxlab.ai/escalation/health",
                         documentation_url="https://docs.cxlab.ai/escalation",
                         tags=["routing", "customer"],
                         example_payload={"ticket_id": "T001", "user_emotion": "frustrated", "severity": "high"},
                         example_response={"routed_to": "Agent Jane", "eta_seconds": 45, "priority": "P1"}),
        ]

        seed_reviews = {
            "lst-001": [("user-r01", "enterprise_user", 5, "Transformed our onboarding", "Cut our onboarding time from 3 days to 4 hours.", "confident"),
                        ("user-r02", "admin", 5, "Incredibly reliable", "Zero downtime in 6 months of use.", "confident"),
                        ("user-r03", "developer", 4, "Great but needs webhooks", "Works perfectly, just missing webhook triggers.", "neutral")],
            "lst-004": [("user-r04", "developer", 5, "Best code review tool I've used", "Catches issues our manual reviewers missed every time.", "confident"),
                        ("user-r05", "developer", 5, "Integrates seamlessly with GitHub", "Setup in 10 minutes, perfect Copilot companion.", "confident"),
                        ("user-r06", "developer", 4, "Very accurate", "Occasional false positive on style rules but solid overall.", "neutral")],
            "lst-007": [("user-r07", "enterprise_user", 5, "Reduced escalations by 35%", "Our support CSAT went from 76 to 91 after deployment.", "confident"),
                        ("user-r08", "developer", 4, "Good emotion detection", "Performs well in English, Arabic support could be better.", "neutral"),
                        ("user-r09", "enterprise_user", 5, "Exactly what we needed", "Jaw dropping accuracy on frustrated customer detection.", "confident")],
        }

        for listing in listings_seed:
            self._listings[listing.listing_id] = listing
            self._reviews[listing.listing_id] = []

        for lid, reviews in seed_reviews.items():
            for user_id, role, rating, title, body, emotion in reviews:
                rev = AgentReview(
                    review_id=str(uuid.uuid4()), listing_id=lid,
                    user_id=user_id, user_role=role, rating=rating,
                    title=title, body=body,
                    emotion_during_use=emotion, was_sandboxed=True, verified_purchase=True
                )
                self._reviews[lid].append(rev)
                self._all_reviews[rev.review_id] = rev

        for dev_id in ["dev-001", "dev-002", "dev-003"]:
            self.update_developer_stats(dev_id)


store = MarketplaceStore()
