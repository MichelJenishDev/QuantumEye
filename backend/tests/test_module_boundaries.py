"""Architectural boundary tests ensuring core math and engines stay framework-independent."""

import ast
from pathlib import Path

APP_ROOT = Path(__file__).resolve().parents[1] / "app"
FORBIDDEN_IMPORTS = {"fastapi", "starlette", "sqlalchemy", "pydantic"}
ISOLATED_DIRS = [
    APP_ROOT / "core" / "math_models",
    APP_ROOT / "modules" / "quantum_simulation",
    APP_ROOT / "modules" / "qds_protocol",
    APP_ROOT / "modules" / "attack_simulation",
    APP_ROOT / "modules" / "protocol_verification",
    APP_ROOT / "modules" / "statistical_detection",
    APP_ROOT / "modules" / "threat_classification",
]


def _imported_roots(file_path: Path) -> set[str]:
    tree = ast.parse(file_path.read_text(encoding="utf-8"), filename=str(file_path))
    roots: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                roots.add(alias.name.split(".")[0])
        elif isinstance(node, ast.ImportFrom) and node.module:
            roots.add(node.module.split(".")[0])
    return roots


def test_domain_engines_and_math_models_have_no_web_or_db_imports() -> None:
    violations: list[str] = []
    for directory in ISOLATED_DIRS:
        for py_file in sorted(directory.rglob("*.py")):
            bad = _imported_roots(py_file) & FORBIDDEN_IMPORTS
            if bad:
                violations.append(f"{py_file.relative_to(APP_ROOT)} imports {sorted(bad)}")
    assert not violations, "Architectural boundary violation(s):\n" + "\n".join(violations)
