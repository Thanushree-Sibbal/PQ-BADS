import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

/**
 * @file logger.js
 * @description Lightweight application logger.
 */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const logsDirectory = path.resolve(
  __dirname,
  "../../logs"
);

if (!fs.existsSync(logsDirectory)) {
  fs.mkdirSync(logsDirectory, {
    recursive: true
  });
}

const logFile = path.join(
  logsDirectory,
  "application.log"
);

/**
 * Formats the log message.
 *
 * @param {string} level
 * @param {string} message
 * @returns {string}
 */
function format(level, message) {
  return `[${new Date().toISOString()}] [${level}] ${message}\n`;
}

/**
 * Writes a message to the log file.
 *
 * @param {string} level
 * @param {string} message
 */
function write(level, message) {
  fs.appendFileSync(
    logFile,
    format(level, message),
    "utf8"
  );
}

/**
 * Logger utility.
 */
const logger = Object.freeze({
  info(message) {
    console.log(message);
    write("INFO", message);
  },

  warn(message) {
    console.warn(message);
    write("WARN", message);
  },

  error(message) {
    console.error(message);
    write("ERROR", message);
  },

  debug(message) {
    if (process.env.NODE_ENV !== "production") {
      console.debug(message);
    }

    write("DEBUG", message);
  }
});

export default logger;