"""
Canonical Grades 3-6 Validator Test Bridge.

Delegates directly to `tests/curriculum/test_validate_grades_3_6.py` so both
`CI and Content Integrity Audit` (tests/curriculum) and `Curriculum Pipeline CI`
(test/curriculum) execute the exact same canonical validator test suite against
`scripts/curriculum/validate_grades_3_6.py`.
"""

import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from tests.curriculum.test_validate_grades_3_6 import TestValidateGrades36  # noqa: E402, F401


if __name__ == "__main__":
    unittest.main()
