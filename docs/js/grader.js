function countPassed(testResults) {
    return testResults.filter((result) => result.passed).length;
}

function cLiteral(value, type) {
    return `${value}${type.startsWith("unsigned") && value >= 0 ? "u" : ""}`;
}

function cString(value) {
    return `"${value
        .replace(/\\/g, "\\\\")
        .replace(/"/g, '\\"')
        .replace(/\n/g, "\\n")
        .replace(/\r/g, "\\r")
        .replace(/\t/g, "\\t")}"`;
}

function arrayInitializer(values) {
    return values.length ? values.join(", ") : "0";
}

function buildHarness(exercise, code) {
    if (exercise.grader === "scalar") {
        const fields = exercise.parameterTypes.map((type, index) =>
            `${type} arg${index}`
        );
        fields.push(`${exercise.returnType} expected`);
        const rows = exercise.tests.map((test) => {
            const values = test.input.map((value, index) =>
                cLiteral(value, exercise.parameterTypes[index])
            );
            values.push(cLiteral(test.expected, exercise.returnType));
            return `{ ${values.join(", ")} }`;
        }).join(",\n");
        const argumentsList = exercise.parameterTypes.map((_, index) =>
            `tests[i].arg${index}`
        ).join(", ");

        return `${code}

#include <stdio.h>

int main(void)
{
    struct Test { ${fields.join("; ")}; } tests[] = {
${rows}
    };
    unsigned int count = sizeof(tests) / sizeof(tests[0]);
    for (unsigned int i = 0; i < count; ++i) {
        ${exercise.returnType} actual = ${exercise.function}(${argumentsList});
        printf("TEST %u %s\\n", i + 1,
               actual == tests[i].expected ? "PASS" : "FAIL");
    }
    return 0;
}`;
    }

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

    if (exercise.grader === "array-max" ||
        exercise.grader === "array-find" ||
        exercise.grader === "array-count") {
        const declarations = exercise.tests.map((test, index) =>
            `    const int values_${index}[] = { ${arrayInitializer(test.input[0])} };`
        ).join("\n");
        const fields = ["const int *values", "unsigned int length"];
        if (exercise.grader !== "array-max") {
            fields.push("int target");
        }
        fields.push("int expected");
        const rows = exercise.tests.map((test, index) => {
            const values = [`values_${index}`, `${test.input[0].length}u`];
            if (exercise.grader !== "array-max") {
                values.push(String(test.input[1]));
            }
            values.push(String(test.expected));
            return `{ ${values.join(", ")} }`;
        }).join(",\n");
        const functionName = exercise.grader === "array-max"
            ? "array_max"
            : exercise.grader === "array-find"
            ? "array_find"
            : "array_count";
        const args = exercise.grader === "array-max"
            ? "tests[i].values, tests[i].length"
            : "tests[i].values, tests[i].length, tests[i].target";

        return `${code}

#include <stdio.h>

int main(void)
{
${declarations}
    struct Test { ${fields.join("; ")}; } tests[] = {
${rows}
    };
    unsigned int count = sizeof(tests) / sizeof(tests[0]);
    for (unsigned int i = 0; i < count; ++i) {
        int actual = ${functionName}(${args});
        printf("TEST %u %s\\n", i + 1,
               actual == tests[i].expected ? "PASS" : "FAIL");
    }
    return 0;
}`;
    }

    if (exercise.grader === "array-reverse") {
        const declarations = exercise.tests.map((test, index) =>
            `    int values_${index}[] = { ${arrayInitializer(test.input)} };\n` +
            `    const int expected_${index}[] = { ${arrayInitializer(test.expected)} };`
        ).join("\n");
        const rows = exercise.tests.map((test, index) =>
            `{ values_${index}, expected_${index}, ${test.input.length}u }`
        ).join(",\n");

        return `${code}

#include <stdio.h>

int main(void)
{
${declarations}
    struct Test { int *values; const int *expected; unsigned int length; } tests[] = {
${rows}
    };
    unsigned int count = sizeof(tests) / sizeof(tests[0]);
    for (unsigned int i = 0; i < count; ++i) {
        reverse_array(tests[i].values, tests[i].length);
        unsigned int passed = 1u;
        for (unsigned int j = 0; j < tests[i].length; ++j) {
            if (tests[i].values[j] != tests[i].expected[j]) passed = 0u;
        }
        printf("TEST %u %s\\n", i + 1, passed ? "PASS" : "FAIL");
    }
    return 0;
}`;
    }

    if (exercise.grader === "swap-integers") {
        const rows = exercise.tests.map((test) =>
            `{ ${test.input[0]}, ${test.input[1]}, ${test.expected[0]}, ${test.expected[1]} }`
        ).join(",\n");

        return `${code}

#include <stdio.h>

int main(void)
{
    struct Test { int a; int b; int expected_a; int expected_b; } tests[] = {
${rows}
    };
    unsigned int count = sizeof(tests) / sizeof(tests[0]);
    for (unsigned int i = 0; i < count; ++i) {
        int a = tests[i].a;
        int b = tests[i].b;
        swap_integers(&a, &b);
        printf("TEST %u %s\\n", i + 1,
               a == tests[i].expected_a && b == tests[i].expected_b ? "PASS" : "FAIL");
    }
    return 0;
}`;
    }

    if (exercise.grader === "string-length") {
        const rows = exercise.tests.map((test) =>
            `{ ${cString(test.input)}, ${test.expected}u }`
        ).join(",\n");

        return `${code}

#include <stdio.h>

int main(void)
{
    struct Test { const char *text; unsigned int expected; } tests[] = {
${rows}
    };
    unsigned int count = sizeof(tests) / sizeof(tests[0]);
    for (unsigned int i = 0; i < count; ++i) {
        unsigned int actual = string_length(tests[i].text);
        printf("TEST %u %s\\n", i + 1,
               actual == tests[i].expected ? "PASS" : "FAIL");
    }
    return 0;
}`;
    }

    if (exercise.grader === "string-compare") {
        const rows = exercise.tests.map((test) =>
            `{ ${cString(test.input[0])}, ${cString(test.input[1])}, ${test.expected} }`
        ).join(",\n");

        return `${code}

#include <stdio.h>

int main(void)
{
    struct Test { const char *left; const char *right; int expected; } tests[] = {
${rows}
    };
    unsigned int count = sizeof(tests) / sizeof(tests[0]);
    for (unsigned int i = 0; i < count; ++i) {
        int actual = string_compare(tests[i].left, tests[i].right);
        printf("TEST %u %s\\n", i + 1,
               actual == tests[i].expected ? "PASS" : "FAIL");
    }
    return 0;
}`;
    }

    if (exercise.grader === "my-atoi") {
        const rows = exercise.tests.map((test) =>
            `{ ${cString(test.input)}, ${test.expected} }`
        ).join(",\n");

        return `${code}

#include <stdio.h>

int main(void)
{
    struct Test { const char *text; int expected; } tests[] = {
${rows}
    };
    unsigned int count = sizeof(tests) / sizeof(tests[0]);
    for (unsigned int i = 0; i < count; ++i) {
        int actual = my_atoi(tests[i].text);
        printf("TEST %u %s\\n", i + 1,
               actual == tests[i].expected ? "PASS" : "FAIL");
    }
    return 0;
}`;
    }

    if (exercise.grader === "my-itoa") {
        const rows = exercise.tests.map((test) =>
            `{ ${test.input[0]}, ${test.input[1]}u, ${cString(test.expected)}, ${test.success ? 1 : 0} }`
        ).join(",\n");

        return `${code}

#include <stdio.h>
#include <string.h>

int main(void)
{
    struct Test { int value; unsigned int capacity; const char *expected; int success; } tests[] = {
${rows}
    };
    unsigned int count = sizeof(tests) / sizeof(tests[0]);
    for (unsigned int i = 0; i < count; ++i) {
        char storage[34];
        memset(storage, '#', sizeof(storage));
        char *buffer = storage + 1;
        int actual_success = my_itoa(tests[i].value, buffer, tests[i].capacity);
        unsigned int passed = actual_success == tests[i].success;
        if (tests[i].capacity > 0u && strcmp(buffer, tests[i].expected) != 0) passed = 0u;
        if (tests[i].capacity == 0u && buffer[0] != '#') passed = 0u;
        if (storage[0] != '#') passed = 0u;
        for (unsigned int j = tests[i].capacity + 1u; j < sizeof(storage); ++j) {
            if (storage[j] != '#') passed = 0u;
        }
        printf("TEST %u %s\\n", i + 1, passed ? "PASS" : "FAIL");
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
