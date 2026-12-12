importScripts("shared.js");

const apiOptions = {
    async readBuffer(filename) {
        const response = await fetch(filename);
        if (!response.ok) {
            throw new Error(`Failed to load ${filename}: ${response.status}`);
        }
        return response.arrayBuffer();
    },

    async compileStreaming(filename) {
        const response = await fetch(filename);
        if (!response.ok) {
            throw new Error(`Failed to load ${filename}: ${response.status}`);
        }
        return WebAssembly.compile(await response.arrayBuffer());
    },

    hostWrite(text) {
        output += text;
    }
};

let output = "";
let api = null;

async function compileAndRun(source) {
    output = "";

    if (!api) {
        api = new API(apiOptions);
    }

    await api.ready;

    const input = "student.c";
    const object = "student.o";
    const wasm = "student.wasm";

    api.memfs.addFile(input, source);
    const clang = await api.getModule("clang");

    await api.run(
        clang,
        "clang",
        "-cc1",
        "-emit-obj",
        "-disable-free",
        "-isysroot",
        "/",
        "-internal-isystem",
        "/include",
        "-internal-isystem",
        "/lib/clang/8.0.1/include",
        "-fcolor-diagnostics",
        "-O2",
        "-o",
        object,
        "-x",
        "c",
        input
    );

    const lld = await api.getModule("lld");
    await api.run(
        lld,
        "wasm-ld",
        "--no-threads",
        "-z",
        "stack-size=1048576",
        "-Llib/wasm32-wasi",
        "lib/wasm32-wasi/crt1.o",
        object,
        "-lc",
        "-o",
        wasm
    );

    const wasmBuffer = api.memfs.getFileContents(wasm);
    const wasmModule = await WebAssembly.compile(wasmBuffer);
    await api.run(wasmModule, wasm);

    return output;
}

self.onmessage = async (event) => {
    const { responseId, source } = event.data;

    try {
        const stdout = await compileAndRun(source);
        self.postMessage({
            responseId,
            success: true,
            stdout
        });
    } catch (error) {
        self.postMessage({
            responseId,
            success: false,
            error: error && error.message ? error.message : String(error),
            stdout: output
        });
    }
};
