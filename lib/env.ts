// Loads .env before anything else. This must be the FIRST import in every
// entry script (run.ts, eval.ts, ...) — imports run in order, so putting this
// first guarantees the API key is loaded before any client is constructed.
import { config as loadDotenv } from 'dotenv';
loadDotenv({ quiet: true });
