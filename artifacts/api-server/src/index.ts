import "dotenv/config";
import app from "./app";
import { logger } from "./lib/logger";
import { connectMongo } from "./lib/mongo";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

// Connect to MongoDB before accepting requests
connectMongo()
  .then(() => {
    app.listen(port, (err) => {
      if (err) {
        logger.error({ err }, "Error listening on port");
        process.exit(1);
      }
      logger.info({ port }, "Server listening");
    });
  })
  .catch((err) => {
    logger.error({ err }, "Failed to connect to MongoDB, continuing without Mongo...");
    app.listen(port, (errListening) => {
      if (errListening) {
        logger.error({ err: errListening }, "Error listening on port");
        process.exit(1);
      }
      logger.info({ port }, "Server listening (without Mongo)");
    });
  });
