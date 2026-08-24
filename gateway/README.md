## API Gateway

The Gateway is the single public entry point on port `5000`. It forwards requests to the hospital microservices while providing security headers, CORS, request IDs, rate limiting, logging, and aggregated health checks.

### Public routes

`/api/auth`, `/api/patients`, `/api/doctors`, `/api/appointments`, `/api/medical-records`, `/api/notifications`, `/api/bills`, and `/api/ai` are forwarded without changing their paths. Auth login, registration, and token refresh remain public; other service routes require a JWT at the Gateway and retain service-level authentication.

### Setup

```powershell
cd D:\Ddata\projects\Hospital-Management-System-new\gateway
Copy-Item .env.example .env
npm install
```

Set service URLs in `.env` if they differ from the local defaults. The gateway does not contain JWT or database credentials.

`CORS_ORIGINS` is a comma-separated frontend allowlist. `PROXY_TIMEOUT_MS`, `HEALTH_TIMEOUT_MS`, and `SHUTDOWN_TIMEOUT_MS` default to 10 seconds, 2 seconds, and 10 seconds. The Gateway does not retry requests automatically because safely replaying streamed requests adds complexity; clients may retry safe operations when appropriate.

### Start

```powershell
npm run dev
```

### Test

Check the gateway first:

```powershell
curl.exe http://localhost:5000/health
```

Test authentication through the gateway:

```powershell
curl.exe -X POST http://localhost:5000/api/auth/login `
	-H "Content-Type: application/json" `
	-d '{"email":"user@example.com","password":"your-password"}'
```

Use the returned access token on a protected service endpoint:

```powershell
curl.exe "http://localhost:5000/api/patients?page=1&limit=10" `
	-H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

Health aggregation is available at `/health`; Swagger UI is available at `/api-docs`. Every response includes `X-Request-ID`, which is forwarded to downstream services. General API traffic is limited to 200 requests per IP per 15 minutes, and Auth traffic to 20 requests per IP per 15 minutes. Unavailable services return a JSON `503` response instead of an HTML error page.

### Docker

```powershell
docker build -t hospital-api-gateway .
docker run --env-file .env -p 5000:5000 hospital-api-gateway
```

For Docker Compose, set service URLs to container names such as `http://auth-service:5001` instead of `localhost`.
