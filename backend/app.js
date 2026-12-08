// Configures Express middleware and mounts all routes. Server startup is in server.js.
const express = require("express");
// Configure security-related HTTP response headers
const helmet = require("helmet");

// CORS is needed so the React frontend can call the backend API
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const projectRoutes = require("./routes/projectRoutes");
const adminAuditRoutes = require("./routes/adminAuditRoutes");
const userRoutes = require("./routes/userRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();

// Allow the frontend to call our backend API (configurable via CORS_ORIGIN)
const allowedOrigin = process.env.CORS_ORIGIN || "http://localhost:5173";
app.use(cors({
    origin: allowedOrigin
}));

// Apply security headers to all API responses
app.use(helmet());

app.use(express.json({ limit: "5mb" })); // Parse JSON request bodies (supports base64 profile pictures up to 5MB)
app.use(express.urlencoded({ extended: true, limit: "5mb" }));

// Public routes — no authentication required
app.use("/api/auth", authRoutes);

// Project routes — authentication is enforced inside the router
app.use("/api/projects", projectRoutes);

// Administrative access to project and task audit history
app.use("/api/admin/audit-logs", adminAuditRoutes);

app.use("/api/users", userRoutes);

// In-app notifications
app.use("/api/notifications", notificationRoutes);

// Health check
app.get("/", (req, res) => {
    res.json({ message: "VertexArc API is running" });
});

// Trust the single Nginx reverse proxy in Docker
if (process.env.TRUST_PROXY === "1") {
    app.set("trust proxy", 1);
}

module.exports = app;
