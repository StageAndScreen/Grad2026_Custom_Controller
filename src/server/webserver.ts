import "typings/common";
import "typings/server";
import logger from "./Logger";

import express from "express";
import * as http from "http";
import cors from "cors";
import * as bodyParser from "body-parser";

import path from "path";
import favicon from "serve-favicon";
import layouts from "express-ejs-layouts";
import nocache from "nocache";
import cookieParser from "cookie-parser";
// import CreateMemoryStore from "memorystore";

import router from "./router";

const app = express();
export const httpServer = http.createServer(app);

if (process.env.NODE_ENV == "development") {
	logger.debug("Running in development mode");
	app.disable("view cache");
	app.use(nocache());
}

app.use(cookieParser());
app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: "10mb" }));
app.use(cors());

app.use(bodyParser.json({ limit: "50mb", type: "application/json" }));
app.use(bodyParser.urlencoded({ limit: "50mb", extended: false }));

app.set("views", path.join(__dirname, "..", "client", "views"));
app.set("view engine", "ejs");

const staticFiles: string[] = [];
for (const file of staticFiles) {
	app.get(`/${file}`, (_req, res) => res.sendFile(path.join(__dirname, "..", "client", "static", file)));
}

app.use("/static", express.static(path.join(__dirname, "..", "client", "static")));
app.get("/static", (_req, res) => res.end());
app.use(layouts);
// app.set('view options', { layout:'layout.ejs' });
app.set("layouts", "layout.ejs");

app.use(favicon(path.join(__dirname, "..", "client", "static", "images", "logos", "logo.ico")));

app.use((req, res, next) => {
	// !
	// TODO: .htaccess file?

	// Setting / Unsetting Preferred Headers
	res.setHeader("X-Content-Type-Options", "nosniff");
	res.setHeader("X-Frame-Options", "DENY");
	res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
	res.setHeader("Referrer-Policy", "no-referrer");

	res.removeHeader("Server");
	res.removeHeader("X-Powered-By");

	next();
});

// routing
app.use("/", router);
app.get("*", (req, res) => {
	res.status(404).render("404");
	logger.warn(`404 on page: ${req.originalUrl}`);
});
app.use("*", (_req, res) => {
	res.sendStatus(404);
});

httpServer.listen(process.env.PORT, () => logger.debug(`Webserver Listening on port ${process.env.PORT}.`));
