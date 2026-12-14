// A smallest possible function, in the classic Node (request, response)
// shape. It tells us whether the runtime runs any function at all.
export default function handler(request, response) {
  response.statusCode = 200;
  response.setHeader("content-type", "text/plain; charset=utf-8");
  response.end("pong");
}
