import { describe, it, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert";

let loggingLevel = "normal";

mock.module("../config/settings.js", {
  namedExports: {
    getLoggingLevel: () => loggingLevel,
    LOGGING_SILENT: "silent",
    LOGGING_VERBOSE: "verbose",
  },
});

mock.module("./fileLogger.js", {
  namedExports: {
    writeToLogFile: () => {},
  },
});

mock.module("./environment.js", {
  namedExports: {
    isCi: () => true,
  },
});

const { ui } = await import("./userInteraction.js");

describe("ui.writeNotice", () => {
  let logMock;
  let errorMock;

  beforeEach(() => {
    loggingLevel = "normal";
    logMock = mock.method(console, "log", () => {});
    errorMock = mock.method(console, "error", () => {});
  });

  afterEach(() => {
    logMock.mock.restore();
    errorMock.mock.restore();
  });

  it("writes to stderr, not stdout (#739)", () => {
    ui.writeNotice("Safe-chain: some versions were suppressed");

    assert.strictEqual(logMock.mock.callCount(), 0);
    assert.strictEqual(errorMock.mock.callCount(), 1);
    assert.strictEqual(
      errorMock.mock.calls[0].arguments[0],
      "Safe-chain: some versions were suppressed",
    );
  });

  it("prints nothing in silent mode", () => {
    loggingLevel = "silent";

    ui.writeNotice("hidden");

    assert.strictEqual(logMock.mock.callCount(), 0);
    assert.strictEqual(errorMock.mock.callCount(), 0);
  });

  it("is held back while logs are buffered", () => {
    ui.startBufferingLogs();
    ui.writeNotice("later");
    assert.strictEqual(errorMock.mock.callCount(), 0);

    ui.writeBufferedLogsAndStopBuffering();
    assert.strictEqual(errorMock.mock.callCount(), 1);
  });

  it("leaves writeInformation on stdout", () => {
    ui.writeInformation("info");

    assert.strictEqual(logMock.mock.callCount(), 1);
    assert.strictEqual(errorMock.mock.callCount(), 0);
  });
});
