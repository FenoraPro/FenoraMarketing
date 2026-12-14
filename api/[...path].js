import { createApp } from "../src/app.js";
import { configProblems, loadConfig } from "../src/config.js";

const config = loadConfig();
const problems = configProblems(config);

const handle = problems.length
  ? (request, response) => {
      response.statusCode = 500;
      response.setHeader("content-type", "application/json; charset=utf-8");
      response.setHeader("cache-control", "no-store");
      response.end(
        JSON.stringify({
          error: "This deployment is not configured.",
          problems,
        }),
      );
    }
  : createApp(config);

export default function handler(request, response) {
  return handle(request, response);
}
