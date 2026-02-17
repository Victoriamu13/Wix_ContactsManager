const express = require("express");
const https = require("https");
const fs = require("fs");
const path = require("path");
const app = express();
const bodyParser = require("body-parser");

app.use(
    bodyParser.json({
      type() {
        return true;
      },
    })
);

// CORS middleware — allows requests from file:// (null origin) and any localhost origin
app.use((req, res, next) => {
    const origin = req.headers.origin || "null";
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, wix-account-id, wix-site-id");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    if (req.method === "OPTIONS") {
        return res.status(200).end();
    }
    next();
});

// Serve credentials file to the dashboard
const CREDENTIALS_PATH = path.join(__dirname, "..", "credentials.json");

app.get("/credentials", (req, res) => {
    fs.readFile(CREDENTIALS_PATH, "utf8", (err, data) => {
        if (err) {
            return res.status(404).json({ error: "credentials.json not found next to dummyServer folder" });
        }
        try {
            res.json(JSON.parse(data));
        } catch {
            res.status(500).json({ error: "credentials.json is not valid JSON" });
        }
    });
});

// Wix API proxy — forwards /wix/* to https://www.wixapis.com/*
app.use("/wix", (req, res) => {
    const wixPath = req.path;
    const method = req.method;
    const body = (method !== "GET" && method !== "DELETE") ? JSON.stringify(req.body) : null;

    const headers = {
        "Content-Type": "application/json",
    };
    if (req.headers["authorization"]) headers["Authorization"] = req.headers["authorization"];
    if (req.headers["wix-account-id"]) headers["wix-account-id"] = req.headers["wix-account-id"];
    if (req.headers["wix-site-id"]) headers["wix-site-id"] = req.headers["wix-site-id"];
    if (body) headers["Content-Length"] = Buffer.byteLength(body);

    const options = {
        hostname: "www.wixapis.com",
        port: 443,
        path: wixPath,
        method: method,
        headers: headers,
    };

    console.log(`[Proxy] ${method} https://www.wixapis.com${wixPath}`);
    console.log(`[Proxy] Body forwarded: ${body}`);

    const wixReq = https.request(options, (wixRes) => {
        let data = "";
        wixRes.on("data", (chunk) => (data += chunk));
        wixRes.on("end", () => {
            console.log(`[Proxy] Response: ${wixRes.statusCode}`);
            res.status(wixRes.statusCode);
            try {
                res.json(JSON.parse(data));
            } catch {
                res.send(data);
            }
        });
    });

    wixReq.on("error", (e) => {
        console.error("[Proxy] Error:", e.message);
        res.status(502).json({ error: "Proxy error: " + e.message });
    });

    if (body) wixReq.write(body);
    wixReq.end();
});

app.get("/test_get_method", (req, res) => {
  console.log("GET:");
  console.log("   Query params: " + JSON.stringify(req.query));
  res.status(200).send("response from get");
});

app.post("/test_post_method", (req, res) => {
  console.log("POST:");
  console.log("   Body: " + JSON.stringify(req.body));
  res.status(201).send({ message: "response from post" });
});

app.put("/test_put_method", (req, res) => {
  console.log("PUT:");
  console.log("   Query params: " + JSON.stringify(req.query));
  console.log("   Body: " + JSON.stringify(req.body));
  res.status(201).send({ message: "response from put" });
});

app.delete("/test_delete_method", (req, res) => {
  console.log("DELETE:");
  console.log("   Query params: " + JSON.stringify(req.query));
  res.status(201).send({ message: "response from delete" });
});

const port = 9514;
const server = app.listen(port, () => {
  console.log("Server listening on port " + port + "...\n");
  console.log("Wix API proxy available at http://localhost:" + port + "/wix/*\n");
});
