"""
ResumeRadar Single-Command Launcher
Runs both FastAPI Backend (port 8000) and redesigned Next.js + BoardUI
Frontend (port 3000) concurrently.
"""
import os
import shutil
import subprocess
import sys
import time
import webbrowser


def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    backend_dir = os.path.join(base_dir, "backend")
    web_dir = os.path.join(base_dir, "web")
    legacy_frontend_dir = os.path.join(base_dir, "frontend")

    print("==================================================")
    print("Starting ResumeRadar Backend & Frontend...")
    print("==================================================")

    backend_venv_py = os.path.join(backend_dir, ".venv", "Scripts", "python.exe")
    if not os.path.exists(backend_venv_py):
        backend_venv_py = os.path.join(backend_dir, ".venv", "bin", "python")
    backend_python = backend_venv_py if os.path.exists(backend_venv_py) else sys.executable

    backend_cmd = [
        backend_python,
        "-m",
        "uvicorn",
        "app.main:app",
        "--reload",
        "--host",
        "0.0.0.0",
        "--port",
        "8000",
    ]

    npm_cmd = shutil.which("npm")
    use_next = os.path.exists(os.path.join(web_dir, "package.json")) and npm_cmd is not None

    if use_next:
        frontend_cmd = [npm_cmd, "run", "dev"]
        frontend_cwd = web_dir
        frontend_url = "http://localhost:3000"
    else:
        frontend_cmd = [sys.executable, "-m", "http.server", "5173", "--directory", legacy_frontend_dir]
        frontend_cwd = base_dir
        frontend_url = "http://localhost:5173"

    processes = []
    try:
        p_backend = subprocess.Popen(backend_cmd, cwd=backend_dir)
        processes.append(p_backend)
        print("Backend starting on http://localhost:8000")

        p_frontend = subprocess.Popen(frontend_cmd, cwd=frontend_cwd)
        processes.append(p_frontend)
        print(f"Frontend starting on {frontend_url}")

        time.sleep(2.5)
        try:
            webbrowser.open(frontend_url)
        except Exception:
            pass

        print("\nResumeRadar is up and running!")
        print(f"   - Frontend: {frontend_url}")
        print("   - Backend:  http://localhost:8000")
        print("Press Ctrl+C to terminate both servers.\n")

        for p in processes:
            p.wait()
    except KeyboardInterrupt:
        print("\nStopping ResumeRadar servers...")
        for p in processes:
            p.terminate()
        print("Done!")


if __name__ == "__main__":
    main()
