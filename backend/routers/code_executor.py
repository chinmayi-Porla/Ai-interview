"""
Local code execution engine.
- Python   → subprocess (current venv Python)
- JavaScript → Node.js  (C:\\Program Files\\nodejs\\node.exe)
- Java     → javac + java  (Oracle JDK on PATH)
- C / C++  → Piston API  (no local GCC)
"""
import os, re, shutil, subprocess, tempfile
import sys as _sys
import httpx

NODE  = r"C:\Program Files\nodejs\node.exe"
JAVA  = r"C:\Program Files\Common Files\Oracle\Java\javapath\java.exe"
JAVAC = r"C:\Program Files\Common Files\Oracle\Java\javapath\javac.exe"


def _exists(path: str) -> bool:
    return bool(shutil.which(path) or os.path.isfile(path))


def _run(cmd: list, stdin_data: str = "", timeout: int = 8) -> dict:
    try:
        proc = subprocess.Popen(
            cmd,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
        )
        stdout, stderr = proc.communicate(input=stdin_data or "", timeout=timeout)
        success = proc.returncode == 0 and not stderr.strip()
        return {
            "stdout": stdout,
            "stderr": stderr,
            "status": "Accepted" if success else "Error",
            "time": "0.1",
            "memory": 1024,
        }
    except subprocess.TimeoutExpired:
        proc.kill()
        return {"stdout": "", "stderr": "⏱ Time limit exceeded (8s)", "status": "Error", "time": "8", "memory": 0}
    except Exception as e:
        return {"stdout": "", "stderr": str(e), "status": "Error", "time": "0", "memory": 0}


# ── Python ────────────────────────────────────────────────────────────────────
async def run_python(code: str, stdin: str = "") -> dict:
    with tempfile.NamedTemporaryFile(mode="w", suffix=".py", delete=False, encoding="utf-8") as f:
        f.write(code)
        tmp = f.name
    try:
        return _run([_sys.executable, tmp], stdin)
    finally:
        try:
            os.unlink(tmp)
        except Exception:
            pass


# ── JavaScript ────────────────────────────────────────────────────────────────
async def run_javascript(code: str, stdin: str = "") -> dict:
    node = NODE if _exists(NODE) else shutil.which("node") or ""
    if not node:
        return {"stdout": "", "stderr": "Node.js not found on server.", "status": "Error", "time": "0", "memory": 0}

    with tempfile.NamedTemporaryFile(mode="w", suffix=".js", delete=False, encoding="utf-8") as f:
        f.write(code)
        tmp = f.name
    try:
        return _run([node, tmp], stdin)
    finally:
        try:
            os.unlink(tmp)
        except Exception:
            pass


# ── Java ──────────────────────────────────────────────────────────────────────
async def run_java(code: str, stdin: str = "") -> dict:
    javac = JAVAC if _exists(JAVAC) else shutil.which("javac") or ""
    java  = JAVA  if _exists(JAVA)  else shutil.which("java")  or ""
    if not javac or not java:
        return {"stdout": "", "stderr": "Java compiler not found on server.", "status": "Error", "time": "0", "memory": 0}

    match = re.search(r"public\s+class\s+(\w+)", code)
    class_name = match.group(1) if match else "Main"

    with tempfile.TemporaryDirectory() as tmpdir:
        src = os.path.join(tmpdir, f"{class_name}.java")
        with open(src, "w", encoding="utf-8") as f:
            f.write(code)

        # Compile
        comp = _run([javac, src], timeout=20)
        if comp["stderr"].strip():
            comp["status"] = "Error"
            return comp

        # Run
        return _run([java, "-cp", tmpdir, class_name], stdin, timeout=8)


# ── C / C++ via Piston ────────────────────────────────────────────────────────
async def run_via_piston(code: str, language: str, stdin: str = "") -> dict:
    """Use emkc.org Piston v2 for C and C++."""
    ext = "cpp" if language == "cpp" else "c"
    payload = {
        "language": language,
        "version": "*",
        "files": [{"name": f"main.{ext}", "content": code}],
        "stdin": stdin or "",
    }
    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(
                "https://emkc.org/api/v2/piston/execute",
                json=payload,
                headers={"Content-Type": "application/json"},
            )
        if resp.status_code == 200:
            data = resp.json()
            run = data.get("run", {})
            comp = data.get("compile", {})
            stdout = run.get("stdout", "").strip()
            stderr = (
                run.get("stderr", "").strip()
                or comp.get("stderr", "").strip()
                or comp.get("output", "").strip()
            )
            ok = run.get("code", 1) == 0 and not stderr
            return {"stdout": stdout, "stderr": stderr,
                    "status": "Accepted" if ok else "Error", "time": "0.3", "memory": 1024}
        else:
            print(f"[Piston] HTTP {resp.status_code}")
    except Exception as e:
        print(f"[Piston] Error: {e}")

    return {
        "stdout": "",
        "stderr": "C/C++ execution service temporarily unavailable. Try Python or JavaScript.",
        "status": "Error", "time": "0", "memory": 0,
    }


# ── Main entry point ──────────────────────────────────────────────────────────
async def execute(code: str, language: str, stdin: str = "") -> dict:
    lang = language.lower().strip()
    if lang == "python":
        return await run_python(code, stdin)
    elif lang == "javascript":
        return await run_javascript(code, stdin)
    elif lang == "java":
        return await run_java(code, stdin)
    elif lang in ("c", "cpp"):
        return await run_via_piston(code, lang, stdin)
    else:
        return {"stdout": "", "stderr": f"Unsupported language: {language}",
                "status": "Error", "time": "0", "memory": 0}
