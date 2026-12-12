let editor;
let currentExercise;
let exerciseCatalog = [];

require.config({
    paths: {
        vs: "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs"
    }
});

function selectExercise(exercise) {
    const exerciseSelect = document.getElementById("exerciseSelect");

    currentExercise = exercise;
    document.getElementById("exerciseTitle").textContent = exercise.title;
    document.getElementById("exerciseCategory").textContent =
        `${exercise.category} · ${exercise.difficulty}`;
    document.getElementById("description").textContent = exercise.description;
    document.getElementById("results").textContent =
        localStorage.getItem(`exercise:${exercise.id}`) === "passed"
            ? "Previously passed"
            : "Ready";

    editor.setValue(exercise.starterCode);
    exerciseSelect.value = exercise.id;
}

function updateExerciseOptions() {
    const categorySelect = document.getElementById("categorySelect");
    const exerciseSelect = document.getElementById("exerciseSelect");
    const category = categorySelect.value;
    const visibleExercises = exerciseCatalog.filter((exercise) =>
        !category || exercise.category === category
    );

    exerciseSelect.options.length = 0;
    visibleExercises.forEach((exercise) => {
        const option = document.createElement("option");
        option.value = exercise.id;
        option.textContent = exercise.title;
        exerciseSelect.appendChild(option);
    });

    if (visibleExercises.length > 0) {
        selectExercise(visibleExercises[0]);
    }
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
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, runTests);

    const categorySelect = document.getElementById("categorySelect");
    const exerciseSelect = document.getElementById("exerciseSelect");

    exerciseSelect.addEventListener("change", (event) => {
        const exercise = exerciseCatalog.find((item) =>
            item.id === event.target.value
        );
        if (exercise) {
            selectExercise(exercise);
        }
    });
    categorySelect.addEventListener("change", updateExerciseOptions);

    document.getElementById("runButton").addEventListener("click", runTests);

    try {
        exerciseCatalog = (await Promise.all(
            exerciseFiles.map((path) => loadExercise(path))
        )).flat();
        if (exerciseCatalog.some((exercise) => !exercise.category)) {
            throw new Error("Every exercise must have a category");
        }

        const categories = [...new Set(
            exerciseCatalog.map((exercise) => exercise.category)
        )];
        categories.forEach((category) => {
            const option = document.createElement("option");
            option.value = category;
            option.textContent = category;
            categorySelect.appendChild(option);
        });
        updateExerciseOptions();
    } catch (error) {
        document.getElementById("results").textContent =
            `Loading error: ${error.message}`;
    }
});
