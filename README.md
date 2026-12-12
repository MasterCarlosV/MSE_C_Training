# MSE C Training Platform

A browser-based practice platform for learning C fundamentals and embedded-systems concepts. Students edit C code in Monaco Editor and compile and run exercise tests locally in the browser using WebAssembly.

## Features

- Monaco-based C editor with starter code for each exercise.
- In-browser Clang/LLD compilation and WebAssembly execution.
- Exercise-specific test harnesses and results.
- Topic filters for organizing exercises.
- Completion status saved in the browser's local storage.
- Responsive interface for desktop and mobile screens.

## Exercise topics

| Topic | Exercises |
| --- | --- |
| C Basics | Maximum, minimum, absolute value, clamp, even-number check, factorial, Fibonacci, greatest common divisor, prime check, decimal digit count |
| Bit Manipulation | Count set bits, set/clear/toggle/read a bit, reverse/rotate 8 bits, power-of-two check, extract a bit field, count trailing zeros |
| Arrays & Pointers | Sum/max/reverse/find/count array values, swap integers, string length/compare, decimal `my_atoi` and `my_itoa` |
| Embedded Peripherals | GPIO write/read/toggle/mask, timer auto-reload/prescaler, PWM compare, SysTick reload, ADC conversion, UART baud divisor |

There are currently 10 exercises in each topic, with beginner and intermediate challenges.

## Run locally

### Requirements

- A current version of Microsoft Edge, Google Chrome, Firefox, or Safari.
- JavaScript, WebAssembly, Web Workers, and browser local storage enabled.
- An internet connection to load Monaco Editor from its CDN and download the bundled WebAssembly compiler assets (approximately 58 MB).
- A local HTTP server for development, or an HTTPS static host such as GitHub Pages. Opening `docs/index.html` directly as a `file://` URL will not work because the app fetches exercise data and starts a Web Worker.

No local C compiler, backend server, or special hardware is required.

### Start the local server

From the repository root, run:

```powershell
python -m http.server 8000 --directory docs
```

Then open [http://localhost:8000](http://localhost:8000).

## Deploy with GitHub Pages

1. Push the complete repository to GitHub. Include the compiler files under `docs/wasm/`.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select the `main` branch and `/docs` folder, then save.
5. After deployment, open the Pages URL shown in the repository settings.

The WebAssembly compiler assets are approximately 58 MB in total. Keep these files and the license notices in the repository; the deployed page loads them from `docs/wasm/`.

If a deployment still shows an older design, wait for the Pages deployment to finish, then hard-refresh the page (`Ctrl+F5` on Windows/Linux or `Cmd+Shift+R` on macOS).

## Adding an exercise

1. Add the exercise object to the appropriate topic collection in `docs/exercises/`. Include an `id`, `title`, `category`, `difficulty`, `description`, `starterCode`, `grader`, and `tests`.
2. Scalar-returning functions can use the `scalar` grader with `function`, `returnType`, and `parameterTypes`. For other behaviors, use or add a matching C harness in `docs/js/grader.js`.
3. If you create a new exercise collection file, add its path to `exerciseFiles` in `docs/js/exercises.js`.
4. Run the site locally and verify the exercise with a passing solution and an intentionally incorrect solution.

## Grading and project limitations

The submitted code is compiled and executed in the browser through a Web Worker; it is not sent to a server. The grader currently supports the exercise types implemented in `docs/js/grader.js`. Embedded peripheral exercises use software test harnesses—they do not access or emulate physical STM32 hardware.

Exercise definitions and tests are static files shipped to the browser. This is suitable for practice and feedback, but not for secure high-stakes assessment or for keeping answer tests secret. Completion status is stored in the browser's local storage and does not sync across devices.

The bundled compiler toolchain is based on the [wasm-clang project](https://github.com/binji/wasm-clang). Review the license notices in `docs/wasm/` when redistributing the project.
