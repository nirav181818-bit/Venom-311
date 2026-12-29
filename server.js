"use strict";
/* VENOM server: કોઈ બહારની library નથી */
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { createMission } = require("./manager");

const PUBLIC = path.join(__dirname, "public");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".ico": "image/x-icon" };

function send(res, code, body, type = "application/json") {
  res.writeHead(code, {
    "Content-Type": type + "; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  });
  res.end(type === "application/json" ? JSON.stringify(body, null, 2) : body);
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method !== "GET") return send(res, 405, { error: "Method not allowed" });
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/api/health")
      return send(res, 200, { ok: true, phase: 1, aiConnected: false });
    if (url.pathname === "/api/plan") {
      const goal = (url.searchParams.get("goal") || "").trim();
      if (!goal || goal.length > 2000) return send(res, 400, { error: "goal 1 થી 2000 અક્ષરનો આપો" });
      return send(res, 200, { dryRun: true, note: "ફક્ત plan. કોઈ agent ચાલ્યો નથી.", mission: createMission(goal) });
    }
    const name = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname).slice(1);
    const file = path.resolve(PUBLIC, name);
    if (!file.startsWith(PUBLIC + path.sep) || !TYPES[path.extname(file)]) return send(res, 404, { error: "Not found" });
    return send(res, 200, await fs.readFile(file), TYPES[path.extname(file)]);
  } catch (e) {
    if (e.code === "ENOENT") return send(res, 404, { error: "Not found" });
    console.error(e.message);
    return send(res, 500, { error: "Server error" });
  }
});

server.listen(process.env.PORT || 3000, "0.0.0.0", () => console.log("VENOM server ચાલુ"));