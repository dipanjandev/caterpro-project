import app from "./app";

const PORT: number = Number(process.env.PORT) || 5000;

/**
 * Bootstraps and starts the Express HTTP server on the configured port.
 */
function startServer(): void {
  app.listen(PORT, () => {
    console.log(`CaterPro server listening on http://localhost:${PORT}`);
  });
}

startServer();
