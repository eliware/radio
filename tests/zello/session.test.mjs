import { EventEmitter } from "node:events";
import { generateKeyPairSync } from "node:crypto";
import createZelloSession from "../../src/zello/session.mjs";

class FakeSocket extends EventEmitter {
  static OPEN = 1;
  static CLOSED = 3;
  readyState = 0;
  commands = [];
  binaries = [];
  rejectLogon = false;
  invalidStartStream = false;

  constructor() {
    super();
    queueMicrotask(() => {
      this.readyState = FakeSocket.OPEN;
      this.emit("open");
    });
  }

  send(value) {
    if (Buffer.isBuffer(value)) {
      this.binaries.push(value);
      return;
    }
    const command = JSON.parse(value);
    this.commands.push(command);
    const response = {
      seq: command.seq,
      success: this.invalidStartStream && command.command === "start_stream" ? "yes" : true,
    };
    if (command.command === "logon" && this.rejectLogon) {
      response.success = false;
      response.error = "rejected";
    }
    if (command.command === "start_stream") response.stream_id = 23;
    queueMicrotask(() => this.emit("message", Buffer.from(JSON.stringify(response))));
  }

  close() {
    this.readyState = FakeSocket.CLOSED;
    this.emit("close");
  }
  terminate() {
    this.close();
  }
}

function createConfig() {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 1024 });
  return {
    CHANNEL: "PD",
    USERNAME: "radio",
    PASSWORD: "pw",
    ISSUER: "issuer",
    PRIVATE_KEY: privateKey.export({ type: "pkcs8", format: "pem" }),
  };
}

test("logs in with a minted production token and manages session lifecycle", async () => {
  const config = createConfig();
  let socket;
  class TestSocket extends FakeSocket {
    constructor(url) {
      super();
      this.url = url;
      socket = this;
    }
  }
  const session = createZelloSession(config, TestSocket);
  await session.connect();
  expect(session.healthy()).toBe(true);
  expect(socket.url).toBe("wss://zello.io/ws");
  expect(socket.commands[0].command).toBe("logon");
  expect(socket.commands[0].auth_token.split(".")).toHaveLength(3);
  await expect(session.startStream()).resolves.toBe(23);
  const closed = session.waitForClose();
  session.close();
  await closed;
  expect(session.healthy()).toBe(false);
  await expect(session.waitForClose()).resolves.toBeUndefined();
});

test("closes a rejected login and handles socket errors", async () => {
  const config = createConfig();
  let rejectedSocket;
  class RejectSocket extends FakeSocket {
    constructor() {
      super();
      this.rejectLogon = true;
      rejectedSocket = this;
    }
  }
  const rejected = createZelloSession(config, RejectSocket);
  await expect(rejected.connect()).rejects.toThrow("rejected");
  expect(rejectedSocket.readyState).toBe(FakeSocket.CLOSED);

  let onlineSocket;
  class ErrorSocket extends FakeSocket {
    constructor() {
      super();
      onlineSocket = this;
    }
  }
  const session = createZelloSession(config, ErrorSocket);
  await session.connect();
  const closed = session.waitForClose();
  onlineSocket.emit("error", new Error("network error"));
  await closed;
  expect(session.healthy()).toBe(false);
  expect(() => session.sendAudio(1, Buffer.alloc(1))).toThrow("offline");
  const unused = createZelloSession(config);
  unused.close();
  expect(unused.healthy()).toBe(false);
  await expect(unused.waitForClose()).resolves.toBeUndefined();
});

test("rejects a websocket error before open so the supervisor can retry", async () => {
  const config = createConfig();
  class FailingSocket extends EventEmitter {
    static OPEN = 1;
    static CLOSED = 3;
    readyState = 0;

    constructor() {
      super();
      queueMicrotask(() => this.emit("error", new Error("opening failed")));
    }

    terminate() {
      this.readyState = FailingSocket.CLOSED;
      this.emit("close");
    }
  }
  const session = createZelloSession(config, FailingSocket);
  await expect(session.connect()).rejects.toThrow("opening failed");
  expect(session.healthy()).toBe(false);
});

test("keeps an overlapping logon command bound to its own socket", async () => {
  const config = createConfig();
  const sockets = [];
  class ControlledSocket extends EventEmitter {
    static OPEN = 1;
    static CLOSED = 3;
    readyState = 0;
    commands = [];

    constructor() {
      super();
      sockets.push(this);
    }

    open() {
      this.readyState = ControlledSocket.OPEN;
      this.emit("open");
    }

    send(value) {
      this.commands.push(JSON.parse(value));
    }

    respond(index = 0) {
      this.emit(
        "message",
        Buffer.from(JSON.stringify({ seq: this.commands[index].seq, success: true })),
      );
    }

    close() {
      this.readyState = ControlledSocket.CLOSED;
      this.emit("close");
    }
  }
  const session = createZelloSession(config, ControlledSocket);

  const replacedConnect = session.connect();
  sockets[0].open();
  await Promise.resolve();
  sockets[0].respond();
  const currentConnect = session.connect();
  sockets[1].open();
  await Promise.resolve();
  sockets[1].respond();
  await expect(replacedConnect).rejects.toThrow("during login");
  await currentConnect;

  expect(sockets[0].commands.map(({ command }) => command)).toEqual(["logon"]);
  expect(sockets[1].commands.map(({ command }) => command)).toEqual(["logon"]);
  session.close();

  const beforeOpenSession = createZelloSession(config, ControlledSocket);
  const staleOpening = beforeOpenSession.connect();
  sockets[2].open();
  const activeOpening = beforeOpenSession.connect();
  sockets[3].open();
  await expect(staleOpening).rejects.toThrow("before login");
  await Promise.resolve();
  sockets[3].respond();
  await activeOpening;
  expect(sockets[2].commands).toEqual([]);
  expect(sockets[3].commands.map(({ command }) => command)).toEqual(["logon"]);
  beforeOpenSession.close();
});

test("closes a failed websocket when terminate is unavailable", async () => {
  const config = createConfig();
  let failedSocket;
  class CloseOnlySocket extends EventEmitter {
    static OPEN = 1;
    static CLOSED = 3;
    readyState = 0;

    constructor() {
      super();
      failedSocket = this;
      queueMicrotask(() => this.emit("error", new Error("opening failed")));
    }

    close() {
      this.readyState = CloseOnlySocket.CLOSED;
      this.emit("close");
    }
  }
  const session = createZelloSession(config, CloseOnlySocket);
  await expect(session.connect()).rejects.toThrow("opening failed");
  expect(failedSocket.readyState).toBe(CloseOnlySocket.CLOSED);
});

test("rejects a websocket close before open", async () => {
  const config = createConfig();
  class ClosingSocket extends EventEmitter {
    static OPEN = 1;
    static CLOSED = 3;
    readyState = 0;

    constructor() {
      super();
      queueMicrotask(() => this.emit("close"));
    }
  }
  const session = createZelloSession(config, ClosingSocket);
  await expect(session.connect()).rejects.toThrow("closed before connecting");
});

test("closes a Zello session after repeated invalid command responses", async () => {
  const config = createConfig();
  class InvalidResponseSocket extends FakeSocket {
    invalidStartStream = true;
  }
  const session = createZelloSession(config, InvalidResponseSocket);
  await session.connect();
  const requests = [session.startStream(), session.startStream(), session.startStream()];
  const error = await session.waitForClose();
  expect(error.message).toContain("3 invalid Zello responses");
  expect(session.healthy()).toBe(false);
  await expect(Promise.allSettled(requests)).resolves.toHaveLength(3);
});
