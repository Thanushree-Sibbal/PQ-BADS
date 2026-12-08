import morgan from "morgan";

/**
 * ----------------------------------------------------------
 * Morgan Custom Tokens
 * ----------------------------------------------------------
 */

morgan.token("user", (req) => {

    return req.user?._id?.toString() || "Guest";

});

morgan.token("ip", (req) => {

    return req.ip;

});

morgan.token("timestamp", () => {

    return new Date().toISOString();

});

/**
 * ----------------------------------------------------------
 * Custom Log Format
 * ----------------------------------------------------------
 */

const requestLogger = morgan((tokens, req, res) => {

    return [

        "--------------------------------------------------",

        `Time        : ${tokens.timestamp(req, res)}`,

        `Method      : ${tokens.method(req, res)}`,

        `Endpoint    : ${tokens.url(req, res)}`,

        `Status      : ${tokens.status(req, res)}`,

        `Response    : ${tokens["response-time"](req, res)} ms`,

        `IP Address  : ${tokens.ip(req, res)}`,

        `User        : ${tokens.user(req, res)}`,

        "--------------------------------------------------"

    ].join("\n");

});

export default requestLogger;