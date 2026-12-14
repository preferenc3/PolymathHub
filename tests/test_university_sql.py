import json
import runpy
import unittest
from pathlib import Path

evaluate = runpy.run_path(str(Path(__file__).resolve().parents[1] / "api/sql-lab.py"))["evaluate"]


def request(action, key=None, query=None):
    return evaluate(json.dumps({"university": action, "exerciseId": key, "query": query}).encode())


class UniversitySQLTests(unittest.TestCase):
    def test_catalog_and_all_exercises(self):
        status, catalog = request("catalog")
        self.assertEqual(status, 200)
        self.assertEqual(len(catalog["exercises"]), 168)
        for item in catalog["exercises"]:
            key = item["id"]
            with self.subTest(key=key):
                self.assertNotIn("reference", item)
                self.assertEqual(request("tables", key)[0], 200)
                _, solution = request("solution", key)
                status, result = request("check", key, solution["solution"])
                self.assertEqual(status, 200, result)
                self.assertTrue(result["correct"], result)

    def test_index_check_rejects_non_sargable_scan(self):
        # Returns the exact right rows for e6-1, but uses YEAR() which disables the index and forces SCAN.
        status, result = request(
            "check",
            "e6-1",
            "SELECT id_comanda, data_comanda, status FROM Comenzi WHERE YEAR(data_comanda) = 2026 AND canal = 'WEB';",
        )
        self.assertEqual(status, 200)
        self.assertFalse(result["correct"])
        self.assertIn("SCAN", result["message"])
        self.assertTrue(result.get("plan"))

    def test_multi_index_query_returns_plan_and_indexes_used(self):
        _, sol = request("solution", "e6-16")
        status, result = request("check", "e6-16", sol["solution"])
        self.assertEqual(status, 200)
        self.assertTrue(result["correct"])
        self.assertGreaterEqual(len(result.get("indexesUsed", [])), 5)
        self.assertTrue(result.get("plan"))

    def test_shop_console_returns_plan(self):
        status, result = request(
            "run",
            "shop-console",
            "SELECT id_produs, denumire_produs FROM Produse WHERE pret_unitar >= 15000 OR stoc <= 5;",
        )
        self.assertEqual(status, 200)
        self.assertTrue(any("MULTI-INDEX OR" in line for line in result.get("plan", [])))

    def test_short_answer_exam_question(self):
        status, wrong = request("check", "e5-5", "5")
        self.assertEqual(status, 200)
        self.assertFalse(wrong["correct"])
        status, ok = request("check", "e5-5", "27")
        self.assertEqual(status, 200)
        self.assertTrue(ok["correct"])

    def test_explain_plan_parser_supports_legacy_sqlite_table_syntax(self):
        import sys
        sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
        from backend.sql import university_sql
        legacy = university_sql.parse_plan_lines([
            "SEARCH TABLE Categorii AS cat USING COVERING INDEX idx_categorii_nume (nume_categorie=?)",
            "SEARCH TABLE Produse AS p USING INTEGER PRIMARY KEY (rowid=?)",
            "SCAN TABLE Comenzi USING COVERING INDEX idx_comenzi_status_canal_plata_data",
        ])
        self.assertEqual(legacy["indexes"], ["idx_categorii_nume", "PK(Produse)"])
        self.assertEqual(legacy["raw_scans"], ["comenzi"])
        self.assertTrue(legacy["covering"])

    def test_empty_result_is_checked_on_additional_data(self):
        status, result = request("check", "5-27", "SELECT nume FROM angajati WHERE 0")
        self.assertEqual(status, 200)
        self.assertEqual(result["results"][0]["rows"], [])
        self.assertFalse(result["correct"])

    def test_execution_does_not_grade_or_persist_changes(self):
        status, result = request("run", "5-console", "CREATE TABLE test (n INT); INSERT INTO test VALUES (1); SELECT * FROM test;")
        self.assertEqual(status, 200)
        self.assertNotIn("correct", result)
        self.assertEqual(result["results"][0]["rows"], [(1,)])
        self.assertEqual(request("run", "5-console", "SELECT * FROM test;")[0], 400)

    def test_rollback_requires_demonstrating_the_empty_table(self):
        status, result = request("check", "4-9.3", "BEGIN; DELETE FROM salariati; ROLLBACK;")
        self.assertEqual(status, 200)
        self.assertFalse(result["correct"])

    def test_read_exercise_rejects_mutation(self):
        self.assertEqual(request("run", "5-12", "DELETE FROM angajati")[0], 400)


if __name__ == "__main__":
    unittest.main()
