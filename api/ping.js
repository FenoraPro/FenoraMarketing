// A smallest possible function. It tells us if the Node runtime runs the
// Web Handler shape at all, with no app code involved.
export default {
  fetch() {
    return new Response("pong", {
      status: 200,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};
