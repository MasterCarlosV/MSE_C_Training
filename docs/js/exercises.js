const exerciseFiles = [
    "exercises/max.json",
    "exercises/count_bits.json",
    "exercises/sum_array.json",
    "exercises/gpio_write.json",
    "exercises/timer_arr.json"
];

async function loadExercise(path) {
    const response = await fetch(path);

    if (!response.ok) {
        throw new Error(`Could not load ${path}: ${response.status}`);
    }

    return response.json();
}
