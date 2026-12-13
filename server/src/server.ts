import "dotenv/config"; // must stay first so .env is loaded before anything else
import app from "./app";
import { getJwtSecret } from "./config/jwt";

const PORT = Number(process.env.PORT) || 4000;

// Stop immediately if the JWT secret is missing (better than failing on the first login).
try {
  getJwtSecret();
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`TalentOrbit server running on http://localhost:${PORT}`);
});
