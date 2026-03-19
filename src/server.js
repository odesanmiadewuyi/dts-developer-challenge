const http = require("node:http");
const { createApp } = require("./app");

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";
const app = createApp();

const server = http.createServer(app.handler);

server.listen(port, host, () => {
  const browserHost =
    host === "0.0.0.0" || host === "::" ? "localhost" : host;
  console.log(`Task tracker running at http://${browserHost}:${port}`);
});

function shutdown() {
  server.close(() => {
    app.close();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
