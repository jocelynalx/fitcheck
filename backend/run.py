"""Dev/prod launcher for the FitCheck API.

Run directly (uses the active venv's interpreter):
    python run.py --host 0.0.0.0 --port 8000 --reload
"""

import argparse

import uvicorn


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the FitCheck API server.")
    parser.add_argument("--host", default="127.0.0.1", help="Host to bind to.")
    parser.add_argument("--port", type=int, default=8000, help="Port to bind to.")
    parser.add_argument(
        "--reload",
        action="store_true",
        help="Enable auto-reload on code changes (development).",
    )
    args = parser.parse_args()

    uvicorn.run(
        "main:app",
        host=args.host,
        port=args.port,
        reload=args.reload,
    )


if __name__ == "__main__":
    main()
