# Shipping AgentOS on AWS

AgentOS is containerized and ready for deployment on **AWS App Runner**, **Amazon ECS (Fargate)**, or **Amazon EC2**.

## Architecture
- **Frontend (`frontend/`)**: React + Vite + Express proxy on port `3000`
- **Backend (`backend/`)**: FastAPI cognitive orchestrator & Swarm Synchrony engine on port `8000`
- **Telemetry & AI**: Integrates with Amazon Bedrock / Groq for LLM routing and Amazon CloudWatch for swarm telemetry.

## Quick Container Verification
```bash
docker-compose up --build -d
```

## Deploy to AWS App Runner (via Amazon ECR)
1. Authenticate Docker to Amazon ECR:
   ```bash
   aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com
   ```
2. Build & push the backend image:
   ```bash
   docker build -t agentos-backend ./backend
   docker tag agentos-backend:latest <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/agentos-backend:latest
   docker push <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/agentos-backend:latest
   ```
3. Create the App Runner service:
   ```bash
   aws apprunner create-service --service-name agentos-prod --source-configuration '{"ImageRepository":{"ImageIdentifier":"<ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/agentos-backend:latest","ImageRepositoryType":"ECR","ImageConfiguration":{"Port":"8000"}}}'
   ```
