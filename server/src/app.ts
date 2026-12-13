import express from "express";
import { authenticate } from "./middleware/authenticate";
import { errorHandler } from "./middleware/errorHandler";
import { requireRole } from "./middleware/requireRole";
import authRouter from "./routes/auth";
import employeeRouter from "./routes/employee";
import healthRouter from "./routes/health";
import hrRouter from "./routes/hr";
import managerRouter from "./routes/manager";
import referenceRouter from "./routes/reference";

const app = express();

app.disable("x-powered-by"); // don't advertise that this is Express
app.use(express.json({ limit: "100kb" }));

// Public
app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter); // register + login are public; logout + me check the token inside

// Any logged-in user (dropdown lists)
app.use("/api", referenceRouter);

// Role-protected areas. The guards are applied here, once per area, so no route inside
// these files can accidentally be left unprotected.
app.use("/api/employee", authenticate, requireRole("EMPLOYEE"), employeeRouter);
app.use("/api/manager", authenticate, requireRole("MANAGER"), managerRouter);
app.use("/api/hr", authenticate, requireRole("HR_ADMIN"), hrRouter);

// Any route that does not exist
app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Must be last
app.use(errorHandler);

export default app;
