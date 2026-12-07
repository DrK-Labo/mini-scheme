// Runs mini-scheme.wasm (built unchanged from the v1.1-en tag for wasm32-wasip1)
// with a minimal WASI layer: the program text is fed to the REPL as stdin,
// one line at a time, and each line is echoed after its prompt so the output
// reads like a terminal session.

class Exit extends Error {
  constructor(code) { super("exit " + code); this.code = code; }
}

function runMiniScheme(module, source, write) {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const text = source.endsWith("\n") ? source : source + "\n";
  // Blank lines are skipped: each would only print an empty prompt.
  const lines = ((text + "(exit)\n").match(/[^\n]*\n/g) || []).filter((l) => l.trim() !== "");
  let lineIndex = 0;
  let pending = null; // bytes of the current line not yet handed to the program
  let memory;

  const view = () => new DataView(memory.buffer);
  const bytes = () => new Uint8Array(memory.buffer);

  const wasi = {
    environ_sizes_get(countPtr, sizePtr) {
      view().setUint32(countPtr, 0, true);
      view().setUint32(sizePtr, 0, true);
      return 0;
    },
    environ_get() { return 0; },
    random_get(ptr, len) {
      crypto.getRandomValues(bytes().subarray(ptr, ptr + len));
      return 0;
    },
    fd_write(fd, iovs, iovsLen, nwrittenPtr) {
      let total = 0;
      let out = "";
      for (let i = 0; i < iovsLen; i++) {
        const ptr = view().getUint32(iovs + i * 8, true);
        const len = view().getUint32(iovs + i * 8 + 4, true);
        out += decoder.decode(bytes().subarray(ptr, ptr + len), { stream: true });
        total += len;
      }
      if (fd === 1 || fd === 2) write(out);
      view().setUint32(nwrittenPtr, total, true);
      return 0;
    },
    fd_read(fd, iovs, iovsLen, nreadPtr) {
      if (fd !== 0) return 8; // EBADF
      if (pending === null && lineIndex < lines.length) {
        const line = lines[lineIndex++];
        write(line); // echo the input after the prompt
        pending = encoder.encode(line);
      }
      let total = 0;
      for (let i = 0; i < iovsLen && pending !== null; i++) {
        const ptr = view().getUint32(iovs + i * 8, true);
        const len = view().getUint32(iovs + i * 8 + 4, true);
        const n = Math.min(len, pending.length);
        bytes().set(pending.subarray(0, n), ptr);
        pending = n < pending.length ? pending.subarray(n) : null;
        total += n;
      }
      view().setUint32(nreadPtr, total, true);
      return 0;
    },
    proc_exit(code) { throw new Exit(code); },
  };

  const instance = new WebAssembly.Instance(module, { wasi_snapshot_preview1: wasi });
  memory = instance.exports.memory;
  try {
    instance.exports._start();
    return { ok: true };
  } catch (e) {
    if (e instanceof Exit) return { ok: e.code === 0 };
    return { ok: false, trap: String(e && e.message || e) };
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { runMiniScheme };
} else {
  let compiled = null;
  self.onmessage = async (event) => {
    try {
      if (!compiled) {
        compiled = await WebAssembly.compileStreaming(fetch("mini-scheme.wasm"));
      }
      const result = runMiniScheme(compiled, event.data.source, (s) => {
        self.postMessage({ type: "out", text: s });
      });
      self.postMessage({ type: "done", result });
    } catch (e) {
      self.postMessage({ type: "done", result: { ok: false, trap: String(e && e.message || e) } });
    }
  };
}
