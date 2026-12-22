# Todo App – Full-Stack & Kubernetes Project

A full-stack Todo application built with React, Node.js, Express, and PostgreSQL. The project demonstrates application development, authentication, Docker containerization, and Kubernetes deployment with network security.

# 1. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js, Express |
| Database | PostgreSQL |
| ORM | Prisma 7 |
| Authentication | JWT, bcrypt |
| Web Server | Nginx |
| Containerization | Docker |
| Container Management | Docker Compose |
| Orchestration | Kubernetes |
| Local Cluster | Minikube |
| CNI | Calico |
| Ingress | NGINX Ingress Controller |
| Networking Security | Kubernetes NetworkPolicies |

# 2. How the Application Works

The application follows a three-tier architecture:

```text
                  Browser
                     |
                     v
                  NGINX
                     |
              +------+------+
              |             |
              v             v
           Frontend       Backend
            React        Express API
                             |
                             v
                         PostgreSQL
```

**Frontend:** Provides the user interface, authentication pages, and Todo management.

**Backend:** Handles API requests, authentication, validation, business logic, and database operations.

**Database:** Stores users, Todos, and refresh tokens.

**Nginx:** Serves the frontend and acts as the entry point for HTTP requests.

The frontend communicates with the backend through REST API endpoints. The backend uses Prisma to communicate with PostgreSQL.

Controllers handle business logic, while database queries are separated into the `models/` directory.

# 3. Main Features

- User registration, login, and logout.
- JWT authentication with access and refresh tokens.
- Automatic access-token renewal.
- Refresh-token rotation and reuse detection.
- Create, read, update, and delete Todos.
- Pagination, filtering, and title search.
- User-specific Todo ownership.
- Centralized error handling.
- Docker-based deployment.
- Kubernetes deployment with network isolation.

# 4. Authentication and Security

Authentication uses two tokens:

- **Access token:** Valid for 15 minutes and stored in frontend memory.
- **Refresh token:** Valid for 7 days and stored in an HTTP-only cookie.

When an access token expires, the frontend automatically requests a new token using the refresh cookie.

Refresh tokens rotate after every successful refresh. Reusing an already revoked token triggers session revocation.

Additional security measures:

- Passwords are hashed using bcrypt.
- JWT secrets are provided through environment variables.
- Cookies use HTTP-only protection.
- CORS allows configured frontend origins only.
- Users can only access their own Todos.
- Another user's Todo returns 404.

# 5. Project Structure

```text
k8s-project/
│
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── src/
│   │   ├── config/
│   │   ├── models/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middlewares/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── Dockerfile
│   
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── context/
│   │   ├── pages/
│   │   └── components/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── vite.config.js
│
├── k8s/base
│   ├── namespace.yaml
│   ├── postgres/
│   ├── backend/
│   ├── frontend/
│   ├── ingress.yaml
│   ├── network-policies.yaml
│   └── migration/
│
├── docker-compose.yml
├── .env.example
└── README.md
```

The Kubernetes filenames above describe the intended organization; adapt them to the actual manifest filenames in the repository.

# 6. Prerequisites

Install the following software before starting.

### General tools

- Git
- Docker Desktop
- Node.js 22.18 or newer
- npm

### Kubernetes tools

- Minikube
- kubectl
- Calico CNI
- NGINX Ingress Controller (installed through the Minikube addon)

### Verify installations

```bash
git --version
node --version
npm --version
docker --version
docker compose version
kubectl version --client
minikube version
```

# 7. Clone the Repository

```bash
git clone <REPOSITORY_URL>
cd k8s-project
```

# 8. Environment Configuration

Create your environment files using the provided examples.

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure the required values:

| Variable | Purpose |
|---|---|
| POSTGRES_USER | Database username |
| POSTGRES_PASSWORD | Database password |
| POSTGRES_DB | Database name |
| DATABASE_URL | PostgreSQL connection string |
| JWT_ACCESS_SECRET | Access token signing secret |
| JWT_REFRESH_SECRET | Refresh token signing secret |
| CLIENT_URL | Allowed frontend origin |

Generate strong JWT secrets using:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Use different secrets for access and refresh tokens.

Never commit real environment files or credentials to GitHub.

# 9. Run Locally

For development, you can run the backend and frontend separately.

### Backend

```bash
cd backend
npm install
```

Configure `backend/.env`, then:

```bash
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

Backend health check:

```text
http://localhost:3000/api/health
```

### Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open:

```text
http://localhost:5173
```

Vite forwards API requests to the backend.

# 10. Run with Docker Compose

Docker Compose starts the entire application using containers.

### Start

From the project root:

```bash
docker compose up -d --build
```

### Check containers

```bash
docker compose ps
```

### View logs

```bash
docker compose logs -f backend
```

### Access the application

- Frontend: http://localhost:8080
- Backend: http://localhost:3000/api/health

### Stop

```bash
docker compose down
```

To delete the database volume as well:

```bash
docker compose down -v
```

### How Docker Compose works

1. PostgreSQL starts with persistent storage.
2. The migration service applies Prisma migrations.
3. The backend starts after migrations succeed.
4. Nginx serves the frontend and proxies API requests to the backend.

# 11. Kubernetes Deployment

The application can also run inside a Kubernetes cluster.

Unlike Docker Compose, Kubernetes manages individual workloads, networking, storage, and application configuration through Kubernetes resources.

## 11.1 Create the Kubernetes Cluster

Start Minikube using Calico as the CNI:

```bash
minikube start --driver=docker --cni=calico
```

**Why Calico?**

Kubernetes NetworkPolicies define which traffic is allowed or denied, but they require a network plugin that supports policy enforcement.

Calico implements this enforcement at the network level.

Without a supporting CNI, applying NetworkPolicy YAML does not guarantee that traffic will actually be restricted.

Verify Calico:

```bash
kubectl get pods -n kube-system
kubectl get pods -n kube-system -l k8s-app=calico-node
```

## 11.2 Install NGINX Ingress Controller

Enable the Minikube Ingress addon:

```bash
minikube addons enable ingress
```

Verify:

```bash
kubectl get pods -n ingress-nginx
kubectl get services -n ingress-nginx
```

The Ingress Controller is the external entry point to the application.

It routes requests based on their paths:

| Request | Destination |
|---|---|
| `/` | Frontend Service |
| `/api` | Backend Service |

The frontend and backend Services remain internal to the cluster.

## 11.3 Build Application Images

Build the backend and frontend images:

```bash
docker build -t todo-backend:latest ./backend
docker build -t todo-frontend:latest ./frontend
```

Load them into Minikube:

```bash
minikube image load todo-backend:latest
minikube image load todo-frontend:latest
```

Make sure the image names and tags match the `image` fields in your Kubernetes Deployment and migration Job manifests.

Use an appropriate local image pull policy, such as `IfNotPresent`.

## 11.4 Deploy Kubernetes Resources

Apply the Kubernetes manifests:

```bash
kubectl apply -f k8s/
```

The manifests configure:

| Resource | Responsibility |
|---|---|
| Namespace | Isolates application resources |
| ConfigMap | Holds non-sensitive configuration |
| Secret | Supplies sensitive configuration |
| PostgreSQL StatefulSet | Runs the database |
| PersistentVolumeClaim | Stores database data persistently |
| Services | Enable internal Pod communication |
| Migration Job | Applies database migrations |
| Backend Deployment | Runs the API |
| Frontend Deployment | Runs the React application |
| Ingress | Routes external HTTP requests |
| NetworkPolicies | Restrict network traffic |

Check the resources:

```bash
kubectl get all -n todo-app
kubectl get pvc -n todo-app
kubectl get ingress -n todo-app
kubectl get networkpolicies -n todo-app
```

Check migration status:

```bash
kubectl get jobs -n todo-app
kubectl logs job/<MIGRATION_JOB_NAME> -n todo-app
```

The migration Job must complete successfully before the application is considered ready.

## 11.5 Kubernetes Networking

The intended traffic flow is:

```text
              External User
                    |
                    v
              NGINX Ingress
                    |
             +------+------+
             |             |
             v             v
          Frontend       Backend
             |             |
             |             v
             |          PostgreSQL
             |
          Browser API requests
          are routed through
          NGINX Ingress
```

The browser sends API requests to the same application hostname.

The Ingress Controller routes `/api` directly to the backend Service. Therefore, the frontend Pod does not need direct network access to the backend Pod.

### NetworkPolicies

The project uses a default-deny approach.

The policies restrict communication and allow only the required traffic:

| Source | Destination | Allowed traffic |
|---|---|---|
| Ingress Controller | Frontend | TCP 80 |
| Ingress Controller | Backend | TCP 3000 |
| Backend | PostgreSQL | TCP 5432 |
| Migration Job | PostgreSQL | TCP 5432 |
| Application Pods | DNS | DNS queries |

Other unnecessary connections are denied.

This limits communication between workloads and reduces the attack surface.

## 11.6 Kubernetes Secrets

Sensitive configuration is supplied through Kubernetes Secrets rather than hardcoding credentials inside application manifests.

The application receives its database credentials and JWT secrets through environment variables.

Important: Kubernetes Secret values are Base64-encoded, not automatically encrypted. Base64 is encoding, not encryption.

For production environments, configure encryption at rest and use an appropriate external secret-management solution.

## 11.7 Access the Application

The Ingress resource uses:

```text
todo.local
```

Add the Minikube IP to your Windows hosts file:

```text
C:\Windows\System32\drivers\etc\hosts
```

Example:

```text
192.168.58.2 todo.local
```

Replace the IP with the actual output of:

```bash
minikube ip
```

If the Ingress Service exposes HTTP through NodePort, check the actual port:

```bash
kubectl get svc ingress-nginx-controller -n ingress-nginx
```

Access the application using the corresponding port:

```text
http://todo.local:<HTTP_NODE_PORT>
```

If your environment exposes Ingress directly on port 80, use:

```text
http://todo.local
```

# 12. Useful Kubernetes Commands

Check Pods:

```bash
kubectl get pods -n todo-app
```

Check Services:

```bash
kubectl get svc -n todo-app
```

Check NetworkPolicies:

```bash
kubectl get networkpolicies -n todo-app
```

Inspect a Pod:

```bash
kubectl describe pod <POD_NAME> -n todo-app
```

View application logs:

```bash
kubectl logs <POD_NAME> -n todo-app
```

Restart a Deployment:

```bash
kubectl rollout restart deployment/<DEPLOYMENT_NAME> -n todo-app
```

Check Ingress:

```bash
kubectl describe ingress -n todo-app
```

Delete application resources:

```bash
kubectl delete -f k8s/
```

# 13. API Overview

Base URL:

```text
/api
```

### Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Register |
| POST | `/auth/login` | Login |
| POST | `/auth/refresh` | Refresh tokens |
| POST | `/auth/logout` | Logout |
| GET | `/auth/me` | Current user |

### Todos

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/todos` | Create Todo |
| GET | `/todos` | List Todos |
| GET | `/todos/:id` | Get Todo |
| PATCH | `/todos/:id` | Update Todo |
| DELETE | `/todos/:id` | Delete Todo |

Protected Todo endpoints require a Bearer access token.

# 14. Important Notes

- Keep `.env` files out of Git.
- Never use real production credentials in example files.
- Ensure database migrations exist before deploying.
- Ensure Kubernetes image names match the manifests.
- Persistent database storage should not be deleted when restarting the application.
- NetworkPolicies require a compatible CNI such as Calico.
- The NGINX Ingress Controller is the external entry point; backend and database Services should remain private.
- The Minikube configuration is intended for local development and learning, not production deployment.

# 15. Project Objectives

This project demonstrates practical experience with:

- Full-stack application development.
- REST API design and JWT authentication.
- PostgreSQL and Prisma database management.
- Docker image creation and containerization.
- Multi-container orchestration using Docker Compose.
- Kubernetes Deployments, StatefulSets, Services, and Jobs.
- Kubernetes configuration and Secrets.
- CNI networking with Calico.
- Ingress-based application exposure.
- Network isolation and traffic control using NetworkPolicies.