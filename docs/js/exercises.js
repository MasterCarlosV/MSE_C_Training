const exerciseFiles = [
    "exercises/max.json",
    "exercises/count_bits.json",
    "exercises/sum_array.json",
    "exercises/gpio_write.json",
    "exercises/timer_arr.json",
    "exercises/c_basics.json",
    "exercises/bit_manipulation.json",
    "exercises/arrays_pointers.json",
    "exercises/embedded_peripherals.json"
];

async function loadExercise(path) {
    const response = await fetch(path);

    if (!response.ok) {
        throw new Error(`Could not load ${path}: ${response.status}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [data];
}
