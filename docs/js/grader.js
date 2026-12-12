function countPassed(testResults) {
    return testResults.filter((result) => result.passed).length;
}

function buildHarness(exercise, code) {
    if (exercise.grader === "max") {
        const rows = exercise.tests.map((test) =>
            `{ ${test.input[0]}, ${test.input[1]}, ${test.expected} }`
        ).join(",\n");

        return `${code}

#include <stdio.h>

int main(void)
{
    struct Test { int a; int b; int expected; } tests[] = {
${rows}
    };
    unsigned int count = sizeof(tests) / sizeof(tests[0]);
    for (unsigned int i = 0; i < count; ++i) {
        int actual = max(tests[i].a, tests[i].b);
        printf("TEST %u input=[%d,%d] expected=%d actual=%d %s\\n",
               i + 1, tests[i].a, tests[i].b, tests[i].expected, actual,
               actual == tests[i].expected ? "PASS" : "FAIL");
    }
    return 0;
}`;
    }

    if (exercise.grader === "gpio") {
        const rows = exercise.tests.map((test) =>
            `{ ${test.input[0]}u, ${test.input[1]}, ${test.input[2]}, ${test.expected}u }`
        ).join(",\n");

        return `${code}

#include <stdio.h>

int main(void)
{
    struct Test { unsigned int port; unsigned char pin; unsigned char state; unsigned int expected; } tests[] = {
${rows}
    };
    unsigned int count = sizeof(tests) / sizeof(tests[0]);
    for (unsigned int i = 0; i < count; ++i) {
        unsigned int port = tests[i].port;
        GPIO_WritePin(&port, tests[i].pin, tests[i].state);
        printf("TEST %u input=[%u,%u,%u] expected=%u actual=%u %s\\n",
               i + 1, tests[i].port, tests[i].pin, tests[i].state,
               tests[i].expected, port, port == tests[i].expected ? "PASS" : "FAIL");
    }
    return 0;
}`;
    }

    if (exercise.grader === "count-bits") {
        const rows = exercise.tests.map((test) =>
            `{ ${test.input[0]}u, ${test.expected}u }`
        ).join(",\n");

        return `${code}

#include <stdio.h>

int main(void)
{
    struct Test { unsigned int value; unsigned int expected; } tests[] = {
${rows}
    };
    unsigned int count = sizeof(tests) / sizeof(tests[0]);
    for (unsigned int i = 0; i < count; ++i) {
        unsigned int actual = count_set_bits(tests[i].value);
        printf("TEST %u input=[%u] expected=%u actual=%u %s\\n",
               i + 1, tests[i].value, tests[i].expected, actual,
               actual == tests[i].expected ? "PASS" : "FAIL");
    }
    return 0;
}`;
    }

    if (exercise.grader === "sum-array") {
        const declarations = exercise.tests.map((test, index) => {
            const values = test.input[0];
            const initializer = values.length > 0 ? values.join(", ") : "0";
            return `    const int values_${index}[] = { ${initializer} };`;
        }).join("\n");
        const rows = exercise.tests.map((test, index) =>
            `{ values_${index}, ${test.input[1]}u, ${test.expected} }`
        ).join(",\n");

        return `${code}

#include <stdio.h>

int main(void)
{
${declarations}
    struct Test { const int *values; unsigned int length; int expected; } tests[] = {
${rows}
    };
    unsigned int count = sizeof(tests) / sizeof(tests[0]);
    for (unsigned int i = 0; i < count; ++i) {
        int actual = sum_array(tests[i].values, tests[i].length);
        printf("TEST %u input=[length:%u] expected=%d actual=%d %s\\n",
               i + 1, tests[i].length, tests[i].expected, actual,
               actual == tests[i].expected ? "PASS" : "FAIL");
    }
    return 0;
}`;
    }

    if (exercise.grader === "timer-arr") {
        const rows = exercise.tests.map((test) =>
            `{ ${test.input[0]}u, ${test.input[1]}u, ${test.expected}u }`
        ).join(",\n");

        return `${code}

#include <stdio.h>

int main(void)
{
    struct Test { unsigned int timer_clock_hz; unsigned int update_frequency_hz; unsigned int expected; } tests[] = {
${rows}
    };
    unsigned int count = sizeof(tests) / sizeof(tests[0]);
    for (unsigned int i = 0; i < count; ++i) {
        unsigned int actual = timer_compute_arr(
            tests[i].timer_clock_hz, tests[i].update_frequency_hz);
        printf("TEST %u input=[%u,%u] expected=%u actual=%u %s\\n",
               i + 1, tests[i].timer_clock_hz, tests[i].update_frequency_hz,
               tests[i].expected, actual,
               actual == tests[i].expected ? "PASS" : "FAIL");
    }
    return 0;
}`;
    }

    throw new Error(`Unknown grader: ${exercise.grader}`);
}

function parseTestOutput(stdout, testCount) {
    const results = [];
    const lines = stdout.split("\n");

    for (let i = 0; i < testCount; ++i) {
        const line = lines.find((item) =>
            item.includes(`TEST ${i + 1} `)
        );

        if (!line) {
            results.push({
                passed: false,
                message: "No test result returned"
            });
            continue;
        }

        results.push({
            passed: /\bPASS$/.test(line.trim()),
            detail: line
        });
    }

    return results;
}

let wasmWorker = null;

function runInWasm(source) {
    if (!wasmWorker) {
        wasmWorker = new Worker("wasm/worker.js");
    }

    return new Promise((resolve, reject) => {
        const responseId = ++runInWasm.nextResponseId;

        const timeout = setTimeout(() => {
            wasmWorker.terminate();
            wasmWorker = null;
            reject(new Error("Compilation or execution timed out"));
        }, 60000);

        const onMessage = (event) => {
            if (event.data.responseId !== responseId) {
                return;
            }

            clearTimeout(timeout);
            wasmWorker.removeEventListener("message", onMessage);

            if (event.data.success) {
                resolve(event.data.stdout);
            } else {
                reject(new Error(event.data.stdout || event.data.error));
            }
        };

        wasmWorker.addEventListener("message", onMessage);
        wasmWorker.postMessage({ responseId, source });
    });
}

runInWasm.nextResponseId = 0;

async function gradeExercise(exercise, code) {
    const source = buildHarness(exercise, code);
    const stdout = await runInWasm(source);
    return parseTestOutput(stdout, exercise.tests.length);
}
