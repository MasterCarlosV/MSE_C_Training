let editor;
let currentExercise;

require.config({
    paths: {
        vs: "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs"
    }
});

async function selectExercise(index) {
    const exerciseSelect = document.getElementById("exerciseSelect");
    const exercise = await loadExercise(exerciseFiles[index]);

    currentExercise = exercise;
    document.getElementById("exerciseTitle").textContent = exercise.title;
    document.getElementById("description").textContent = exercise.description;
    document.getElementById("results").textContent =
        localStorage.getItem(`exercise:${exercise.id}`) === "passed"
            ? "Previously passed"
            : "Ready";

    editor.setValue(exercise.starterCode);
    exerciseSelect.value = String(index);
}

function formatResults(testResults) {
    const passed = countPassed(testResults);
    const lines = testResults.map((result, index) => {
        if (result.passed) {
            return `Test ${index + 1}: PASS`;
        }

        const detail = result.message
            ? result.message
            : result.detail
            ? result.detail
            : `input=${JSON.stringify(result.input)}, expected=${result.expected}, actual=${result.actual}`;

        return `Test ${index + 1}: FAIL - ${detail}`;
    });

    lines.push("");
    lines.push(`Passed ${passed}/${testResults.length}`);

    const results = document.getElementById("results");
    results.textContent = lines.join("\n");
    results.className = passed === testResults.length ? "passed" : "failed";

    if (passed === testResults.length) {
        localStorage.setItem(`exercise:${currentExercise.id}`, "passed");
    }
}

async function runTests() {
    if (!editor || !currentExercise) {
        return;
    }

    document.getElementById("runButton").disabled = true;
    document.getElementById("results").textContent = "Running tests...";

    try {
        const testResults = await gradeExercise(currentExercise, editor.getValue());
        formatResults(testResults);
    } catch (error) {
        document.getElementById("results").textContent =
            `Grading error: ${error.message}`;
        document.getElementById("results").className = "failed";
    } finally {
        document.getElementById("runButton").disabled = false;
    }
}

require(["vs/editor/editor.main"], async function () {
    editor = monaco.editor.create(document.getElementById("editor"), {
        value: "",
        language: "c",
        theme: "vs-dark",
        automaticLayout: true,
        minimap: { enabled: false },
        tabSize: 4
    });

    const exerciseSelect = document.getElementById("exerciseSelect");

    exerciseFiles.forEach((path, index) => {
        const option = document.createElement("option");
        option.value = String(index);
        option.textContent = path.split("/").pop().replace(".json", "");
        exerciseSelect.appendChild(option);
    });

    exerciseSelect.addEventListener("change", async (event) => {
        await selectExercise(Number(event.target.value));
    });

    document.getElementById("runButton").addEventListener("click", runTests);

    try {
        await selectExercise(0);
    } catch (error) {
        document.getElementById("results").textContent =
            `Loading error: ${error.message}`;
    }
});
