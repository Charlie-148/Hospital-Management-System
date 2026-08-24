import swaggerUi from "swagger-ui-express";

const protectedRoute = (tag, summary, method = "get") => ({
  [method]: {
    tags: [tag],
    summary,
    security: [{ bearerAuth: [] }],
    responses: {
      200: { description: "Success" },
      401: { description: "Authentication required" },
      503: { description: "Service temporarily unavailable" },
    },
  },
});

const collection = (tag, name) => ({
  get: protectedRoute(tag, `List ${name}`).get,
  post: protectedRoute(tag, `Create ${name.slice(0, -1)}`, "post").post,
});

const item = (tag, name) => ({
  get: protectedRoute(tag, `Get ${name}`).get,
  put: protectedRoute(tag, `Update ${name}`, "put").put,
  delete: protectedRoute(tag, `Delete ${name}`, "delete").delete,
});

const swaggerSpec = {
  openapi: "3.0.0",
  info: { title: "Hospital Management System Gateway", version: "1.0.0" },
  servers: [{ url: "http://localhost:5000" }],
  components: {
    securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
  },
  paths: {
    "/health": { get: { summary: "Gateway health", responses: { 200: { description: "Healthy" }, 503: { description: "Dependency unavailable" } } } },
    "/api/auth/login": { post: { tags: ["Auth"], summary: "Log in", responses: { 200: { description: "Authenticated" } } } },
    "/api/auth/register": { post: { tags: ["Auth"], summary: "Register", responses: { 201: { description: "Registered" } } } },
    "/api/auth/refresh-token": { post: { tags: ["Auth"], summary: "Refresh token", responses: { 200: { description: "Token refreshed" } } } },
    "/api/patients": collection("Patients", "patients"),
    "/api/patients/{id}": item("Patients", "patient"),
    "/api/doctors": collection("Doctors", "doctors"),
    "/api/doctors/{id}": item("Doctors", "doctor"),
    "/api/appointments": collection("Appointments", "appointments"),
    "/api/appointments/{id}": item("Appointments", "appointment"),
    "/api/medical-records": collection("Medical Records", "records"),
    "/api/medical-records/{id}": item("Medical Records", "record"),
    "/api/notifications": collection("Notifications", "notifications"),
    "/api/notifications/{id}": item("Notifications", "notification"),
    "/api/bills": collection("Billing", "bills"),
    "/api/bills/{id}": item("Billing", "bill"),
    "/api/ai/health": protectedRoute("AI", "AI service health"),
    "/api/ai/summarize-record": protectedRoute("AI", "Summarize medical record", "post"),
    "/api/ai/analyze-symptoms": protectedRoute("AI", "Analyze symptoms", "post"),
    "/api/ai/prescription-summary": protectedRoute("AI", "Summarize prescription", "post"),
  },
};

export { swaggerUi, swaggerSpec };