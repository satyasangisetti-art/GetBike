// Local-only compiler fallback. Reuse the route and React page.
const fs = require("node:fs"),
  http = require("node:http"),
  ts = require("typescript");
if (
  process.env.NODE_ENV === "production" ||
  process.env.DATABASE_URL ||
  process.env.SUPABASE_URL
)
  throw Error("Local demo only");
for (const ext of [".ts", ".tsx"])
  require.extensions[ext] = (mod, path) => {
    const result = ts.transpileModule(fs.readFileSync(path, "utf8"), {
      fileName: path,
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    });
    mod._compile(result.outputText, path);
  };
const { NextRequest } = require("next/server"),
  { POST } = require("./app/api/route.ts");
const Home = require("./app/page.tsx").default;
const page = require("react-dom/server").renderToStaticMarkup(Home());
const port = 3211;
http
  .createServer(async (req, res) => {
    try {
      if (req.headers.host !== "127.0.0.1:" + port) {
        res.writeHead(403);
        return res.end();
      }
      if (req.url === "/api" && req.method === "POST") {
        let body = "";
        req.setEncoding("utf8");
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 8000) {
            res.writeHead(413);
            return res.end();
          }
        }
        const result = await POST(
          new NextRequest("http://127.0.0.1:" + port + "/api", {
            method: "POST",
            headers: req.headers,
            body,
          }),
        );
        res.writeHead(result.status, Object.fromEntries(result.headers));
        return res.end(await result.text());
      }
      if (req.url === "/") {
        res.setHeader("Content-Type", "text/html;charset=utf-8");
        return res.end(
          '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GetBike · Local demo</title><link rel="stylesheet" href="/style.css"><body>' +
            page +
            '<script src="/art.js"></script><script src="/app.js"></script></body></html>',
        );
      }
      if (["/app.js", "/art.js", "/style.css"].includes(req.url)) {
        const css = req.url === "/style.css";
        res.setHeader(
          "Content-Type",
          css ? "text/css" : "text/javascript;charset=utf-8",
        );
        return res.end(
          fs.readFileSync("public" + req.url, "utf8") +
            (css
              ? fs
                  .readFileSync("app/globals.css", "utf8")
                  .replace(/^@import.*$/gm, "")
              : ""),
        );
      }
      res.writeHead(404);
      res.end();
    } catch (e) {
      console.error(e);
      res.writeHead(500);
      res.end();
    }
  })
  .listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:3211"));
