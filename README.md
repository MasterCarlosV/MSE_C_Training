# C Training Platform

A static C-practice interface built with Monaco Editor and GitHub Pages.

## Run locally

From this directory, serve the project with a static server:

```powershell
python -m http.server 8000 --directory docs
```

Open `http://localhost:8000`.

## Deploy to GitHub Pages

1. Push this project to a GitHub repository.
2. Open **Settings -> Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Select `main` and `/docs`.
5. Save.

## WebAssembly grading

Run Tests compiles the submitted C source and an exercise harness with Clang and LLD in WebAssembly. Compilation and execution run inside a dedicated Web Worker.
