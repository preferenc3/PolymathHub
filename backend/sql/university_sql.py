"""Evaluate university SQL exercises in a fresh, bounded SQLite database."""

import json
import math
import re
from datetime import datetime
import sqlite3
from collections import Counter
from contextlib import closing
from itertools import groupby
from pathlib import Path

LAB = json.loads(Path(__file__).with_name("university-sql.json").read_text())
EXERCISES = LAB["exercises"]
FUNCTIONS = set("""
    abs avg cast ceil ceiling char coalesce concat concat_ws count date datetime
    day format glob group_concat hex ifnull iif instr julianday length like likelihood
    likely lower ltrim max min mod month nullif printf quote replace round rtrim sign
    strftime substr substring substring_index sum time total trim typeof unicode
    unixepoch unlikely upper year
""".split())
SCHEMA_FUNCTIONS = {"sqlite_rename_table", "sqlite_rename_test", "sqlite_rename_quotefix",
                    "sqlite_rename_column", "sqlite_drop_column", "current_date"}
SQLITE_REINDEX = getattr(sqlite3, "SQLITE_REINDEX", 27)
READ_ACTIONS = {sqlite3.SQLITE_READ, sqlite3.SQLITE_SELECT, sqlite3.SQLITE_RECURSIVE}
WRITE_ACTIONS = {sqlite3.SQLITE_ALTER_TABLE, sqlite3.SQLITE_CREATE_TABLE, sqlite3.SQLITE_DROP_TABLE,
                 sqlite3.SQLITE_CREATE_INDEX, sqlite3.SQLITE_DROP_INDEX, SQLITE_REINDEX,
                 sqlite3.SQLITE_INSERT, sqlite3.SQLITE_UPDATE, sqlite3.SQLITE_DELETE,
                 sqlite3.SQLITE_TRANSACTION, sqlite3.SQLITE_SAVEPOINT}
INDEX_ACTIONS = {sqlite3.SQLITE_CREATE_INDEX, sqlite3.SQLITE_DROP_INDEX, SQLITE_REINDEX}
INDEX_PRAGMAS = {"index_list", "index_info", "index_xinfo"}
SORT_KEYS = {17: (2,), 18: (0,), 20: (2,), 23: (1, 2), 24: (1, 2), 37: (0,),
             39: (2,), 45: (1,), 50: (1,), 51: (2,)}
NAMED_COLUMNS = {
    4: (2,), 7: (3,), 8: (0, 1, 2, 3), 10: (0,), 11: (0,), 19: (0, 1),
    35: (3,), 36: (3, 4), 38: (0,), 43: (3, 4), 44: (0, 1), 45: (1,), 49: (2,),
    50: (1,), 51: (2,), 52: (1,), 54: (3,), 70: (0, 1, 2, 3), 71: (0, 1, 2, 3),
    75: (0, 1, 2, 3),
}
REQUIRED_SYNTAX = {
    21: (r"\bLIKE\b", r"\bstrftime\s*\("),
    38: (r"\|\|", r"\bconcat\s*\("),
    39: (r"\bLIKE\b", r"\bsubstr(?:ing)?\s*\("),
}


def _date_part(value, start, end):
    if value is None:
        return None
    text = str(value).strip()
    if len(text) < end or not text[start:end].isdigit():
        return None
    return int(text[start:end])


def _substring_index(text, delim, count):
    if text is None or delim is None or count is None:
        return None
    s, d = str(text), str(delim)
    n = int(count)
    if not d or n == 0:
        return ""
    parts = s.split(d)
    if n > 0:
        return d.join(parts[:n])
    return d.join(parts[n:])


def fixture_id(key, ex):
    return ex.get("fixture") or key[0]


def is_write_exercise(key, ex):
    return bool(ex.get("write", key.startswith("4-")))


def is_index_script(ex):
    return ex.get("mode") == "index_script"


def catalog():
    return [
        {
            "id": key,
            **{field: ex[field] for field in ("title", "prompt", "group", "hint")},
            "choice": ex.get("choice", False),
            "short_answer": ex.get("short_answer", False),
            "write": is_write_exercise(key, ex),
            "lab": key.split("-")[0],
            "exam": bool(ex.get("exam", False)),
            "has_plan": bool(ex.get("index_check") or ex.get("show_plan")),
        }
        for key, ex in EXERCISES.items()
    ]


def connection(key, ex, reverse=False):
    fid = fixture_id(key, ex)
    data = LAB["fixtures"][fid]
    db = sqlite3.connect(":memory:", isolation_level=None)
    # Older SQLite builds do not provide CONCAT or a math extension, and exam exercises also allow MySQL date/string helpers.
    db.create_function("concat", -1, lambda *values: "".join(str(v) for v in values if v is not None))
    db.create_function("ceil", 1, lambda value: None if value is None else math.ceil(value))
    db.create_function("ceiling", 1, lambda value: None if value is None else math.ceil(value))
    db.create_function("year", 1, lambda value: _date_part(value, 0, 4))
    db.create_function("month", 1, lambda value: _date_part(value, 5, 7))
    db.create_function("day", 1, lambda value: _date_part(value, 8, 10))
    db.create_function("substring_index", 3, _substring_index)
    db.execute("PRAGMA foreign_keys=ON")
    db.execute("PRAGMA temp_store=MEMORY")
    if not ex.get("empty"):
        db.execute("PRAGMA foreign_keys=OFF")
        for name, table in data.items():
            db.execute(table["ddl"])
            params = ",".join("?" for _ in table["columns"])
            rows = list(reversed(table["rows"])) if reverse else table["rows"]
            db.executemany(f"INSERT INTO {name} VALUES ({params})", rows)
        db.execute("PRAGMA foreign_keys=ON")
        for ddl in LAB.get("fixture_indexes", {}).get(fid, ()):
            db.execute(ddl)
        db.executescript(ex.get("setup", ""))
    if reverse and key.startswith("5-"):
        # Keep the classroom fixture intact on screen. Vary boundary values
        # for grading and ensure otherwise-empty predicates return a match.
        db.execute("UPDATE angajati SET nume='Lloyd', id_manager=101 WHERE id_angajat=104")
        db.execute("UPDATE angajati SET salariu=12000 WHERE id_angajat=103")
        db.execute("UPDATE angajati SET salariu=5000 WHERE id_angajat=104")
        db.execute("UPDATE comenzi SET data_comanda='1999-11-10', id_angajat="
                   "(SELECT id_angajat FROM angajati WHERE nume='Greene' LIMIT 1) "
                   "WHERE numar_comanda=(SELECT MIN(numar_comanda) FROM comenzi)")
    if reverse:
        db.execute("PRAGMA reverse_unordered_selects=ON")
    db.execute("PRAGMA max_page_count=4096")
    return db


def table_info(db, name):
    columns = db.execute(f'PRAGMA table_info("{name}")').fetchall()
    return [(row[1], row[2], row[3], row[4], row[5]) for row in columns]


def table_indexes(db, name):
    items = []
    for row in db.execute(f'PRAGMA index_list("{name}")').fetchall():
        idx_name, unique, _origin, partial = row[1], bool(row[2]), row[3], bool(row[4])
        if idx_name.startswith("sqlite_autoindex_"):
            continue
        cols = []
        for col in db.execute(f'PRAGMA index_xinfo("{idx_name}")').fetchall():
            if col[5]:
                col_name = col[2] or "(expresie)"
                cols.append(f"{col_name} DESC" if col[3] else col_name)
        sql_row = db.execute("SELECT sql FROM sqlite_schema WHERE type='index' AND name=?", (idx_name,)).fetchone()
        items.append({
            "name": idx_name,
            "unique": unique,
            "partial": partial,
            "columns": cols,
            "sql": sql_row[0] if sql_row and sql_row[0] else "",
        })
    return items


def tables(key, ex):
    with closing(connection(key, {**ex, "empty": False})) as db:
        return [{"name": name, "columns": table_info(db, name),
                 "rows": [] if ex.get("empty") else db.execute(f'SELECT * FROM "{name}"').fetchall(),
                 "relations": [(row[3], row[2], row[4]) for row in db.execute(f'PRAGMA foreign_key_list("{name}")')],
                 "indexes": table_indexes(db, name)}
                for name in ex["tables"]]


def table_outline(key, ex):
    fid = fixture_id(key, ex)
    with closing(connection(key, {**ex, "empty": False})) as db:
        names = {row[0] for row in db.execute("SELECT name FROM sqlite_schema WHERE type = 'table'")}
        return [{"name": name, "columns": table_info(db, name),
                 "rows": [] if ex.get("empty") else db.execute(f'SELECT * FROM "{name}" LIMIT 3').fetchall(),
                 "indexes": table_indexes(db, name)}
                for name in LAB["fixtures"][fid] if name in names]


def statement_list(script):
    pending = ""
    *segments, last = script.split(";")
    for fragment in segments:
        pending += fragment + ";"
        if sqlite3.complete_statement(pending):
            yield pending
            pending = ""
    pending += last
    if pending.strip():
        yield pending


def authorize(write, names, events, allow_index=False):
    lower_names = {n.lower() for n in names}
    def allowed(action, name, arg, database, context):
        if context or (action != sqlite3.SQLITE_ALTER_TABLE and database not in (None, "main", "temp")):
            return sqlite3.SQLITE_DENY
        if action in READ_ACTIONS:
            return sqlite3.SQLITE_OK
        if action == sqlite3.SQLITE_FUNCTION:
            function = (arg or "").lower()
            if function in FUNCTIONS or (write and function in SCHEMA_FUNCTIONS):
                return sqlite3.SQLITE_OK
        if action == sqlite3.SQLITE_PRAGMA:
            pname = (name or "").lower()
            if not write and pname == "table_info" and (arg or "").lower() in lower_names:
                return sqlite3.SQLITE_OK
            if pname in INDEX_PRAGMAS:
                return sqlite3.SQLITE_OK
        if allow_index and (
            action in INDEX_ACTIONS
            or (action in {sqlite3.SQLITE_INSERT, sqlite3.SQLITE_DELETE, sqlite3.SQLITE_UPDATE}
                and name in {"sqlite_master", "sqlite_schema"})
        ):
            return sqlite3.SQLITE_OK
        if write and (action in WRITE_ACTIONS or
                      (action == sqlite3.SQLITE_CREATE_INDEX and name.startswith("sqlite_autoindex_"))):
            if action == sqlite3.SQLITE_TRANSACTION:
                events.append(arg or name)
            return sqlite3.SQLITE_OK
        return sqlite3.SQLITE_DENY
    return allowed


def run(db, script, write, names, reverse=False, *, authorization=None, allow_index=False):
    events, results, executed = [], [], []
    db.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, 64_000)
    db.setlimit(sqlite3.SQLITE_LIMIT_COLUMN, 40)
    db.setlimit(sqlite3.SQLITE_LIMIT_VDBE_OP, 30_000)
    db.setlimit(sqlite3.SQLITE_LIMIT_ATTACHED, 0)
    result_bytes = 0
    budget = iter(range(3000))
    db.set_progress_handler(lambda: next(budget, None) is None, 100)
    trace = []
    db.set_trace_callback(trace.append)
    db.set_authorizer(authorization or authorize(write, names, events, allow_index=allow_index))
    try:
        for statement in statement_list(script):
            before = len(trace)
            cursor = db.execute(statement)
            if len(trace) > before:
                executed.append(statement)
            if cursor.description:
                rows = cursor.fetchmany(5001)
                result_bytes += sum(len(repr(row)) for row in rows)
                if len(rows) > 5000 or result_bytes > 300_000:
                    raise ValueError("Rezultatul este prea mare pentru terminal.")
                if any(isinstance(v, bytes) or (isinstance(v, float) and not math.isfinite(v))
                       for row in rows for v in row):
                    raise ValueError("Rezultatul trebuie să conțină doar texte, numere finite și NULL.")
                results.append(([col[0] for col in cursor.description], rows))
            if len(executed) > 32:
                raise ValueError("Terminalul permite maximum 32 de instrucțiuni la o verificare.")
    finally:
        db.set_authorizer(None)
        db.set_progress_handler(None, 0)
        db.set_trace_callback(None)
    return results, events, executed


def affinity(declared):
    name = declared.upper()
    if "INT" in name: return "INTEGER"
    if any(part in name for part in ("CHAR", "CLOB", "TEXT")): return "TEXT"
    if any(part in name for part in ("REAL", "FLOA", "DOUB")): return "REAL"
    if not name or "BLOB" in name: return "BLOB"
    return "NUMERIC"


def _normalize_where(sql_text):
    if not sql_text:
        return ""
    match = re.search(r"\bWHERE\b(.*)$", sql_text, re.I | re.S)
    if not match:
        return ""
    clause = re.sub(r"\s+", " ", match.group(1)).strip().lower()
    clause = re.sub(r"\s*=\s*", "=", clause)
    clause = re.sub(r"^\((.*)\)$", r"\1", clause).strip()
    return clause


def index_state(db, check_name=False):
    signatures = []
    rows = db.execute(
        "SELECT name, tbl_name, sql FROM sqlite_schema WHERE type='index' AND sql IS NOT NULL ORDER BY tbl_name, name"
    ).fetchall()
    for idx_name, tbl_name, sql_text in rows:
        info = db.execute(f'PRAGMA index_list("{tbl_name}")').fetchall()
        unique = False
        for entry in info:
            if entry[1] == idx_name:
                unique = bool(entry[2])
                break
        cols = []
        for col in db.execute(f'PRAGMA index_xinfo("{idx_name}")').fetchall():
            if col[5]:
                cols.append(((col[2] or "").lower(), bool(col[3])))
        where_clause = _normalize_where(sql_text)
        sig = (tbl_name.lower(), unique, tuple(cols), where_clause)
        if check_name:
            sig = (idx_name.lower(),) + sig
        signatures.append(sig)
    return Counter(signatures)


def state(db, key):
    result = {}
    for (name,) in db.execute("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"):
        quoted = '"' + name.replace('"', '""') + '"'
        cols = tuple((c.lower(), t.upper().replace(" ", "") if key == "4-4.3" and c == "email" else affinity(t),
                      required, (default or "").upper(), pk)
                     for c, t, required, default, pk in table_info(db, name.replace('"', '""')))
        relations = sorted((t.lower(), (src or "").lower(), (dest or "").lower(), on_update, on_delete)
                           for _, _, t, src, dest, on_update, on_delete, _ in db.execute(f"PRAGMA foreign_key_list({quoted})"))
        result[name.lower()] = (cols, relations, Counter(db.execute(f"SELECT * FROM {quoted}")))
    return result


def constraints(db, key):
    if key == "4-1":
        probes = [("INSERT INTO firme VALUES (91,'Test',NULL,?)", item)
                  for item in ("Moldova", "Ardeal", "Banat", "Muntenia", "Dobrogea", "Transilvania", "Inexistent", None)]
    elif key in {"4-4.7", "4-4.8–4.9"}:
        probes = [("INSERT INTO personal (codagent,numeagent,varsta) VALUES ('Z99','Test',?)", age)
                  for age in (-1, 17, 18, 24, None)]
    elif key == "e4-1":
        probes = [("INSERT INTO Cupoane (id_cupon, cod, procent) VALUES (1, 'TEST1', ?)", pct)
                  for pct in (0, 1, 50, 90, 91)]
    elif key == "e4-2":
        probes = [("INSERT INTO Recenzii (id_recenzie, id_produs, id_client, nota, comentariu) VALUES (1, 1, 1, ?, 'ok')", score)
                  for score in (0, 1, 3, 5, 6)]
    else:
        return []
    acceptance = []
    for sql, value in probes:
        db.execute("SAVEPOINT probe")
        try:
            db.execute(sql, (value,))
            acceptance.append(True)
        except sqlite3.IntegrityError:
            acceptance.append(False)
        finally:
            db.execute("ROLLBACK TO probe")
            db.execute("RELEASE probe")
    return acceptance


def parse_plan_lines(lines):
    indexes = []
    raw_scans = []
    for line in lines:
        if "SEARCH " in line:
            for match in re.finditer(r"USING (?:COVERING )?INDEX (\S+)", line):
                indexes.append(match.group(1))
            pk_match = re.search(r"SEARCH (?:TABLE )?(\S+)(?:\s+AS\s+\S+)? USING INTEGER PRIMARY KEY", line)
            if pk_match:
                indexes.append(f"PK({pk_match.group(1)})")
        scan_match = re.match(r"^SCAN (?:TABLE )?(\S+)(?:\s+AS\s+\S+)?(?:\s|$)", line)
        if scan_match and "SUBQUERY" not in line and "CONSTANT ROW" not in line:
            raw_scans.append(scan_match.group(1).lower())
    return {
        "lines": lines,
        "indexes": indexes,
        "unique_indexes": list(dict.fromkeys(indexes)),
        "covering": any("USING COVERING INDEX" in line for line in lines),
        "multi_or": any("MULTI-INDEX OR" in line for line in lines),
        "temp_btree": any("USE TEMP B-TREE" in line for line in lines),
        "raw_scans": raw_scans,
    }


def explain_plan(db, statements):
    select_stmt = None
    for stmt in reversed(statements):
        cleaned = re.sub(r"(?m)^\s*--[^\n]*\n?", "", stmt).strip()
        if re.match(r"^(?:SELECT|WITH)\b", cleaned, re.I):
            select_stmt = cleaned
            break
    if not select_stmt:
        return None
    rows = db.execute("EXPLAIN QUERY PLAN " + select_stmt).fetchall()
    return parse_plan_lines([row[3] for row in rows])


def check_index_rules(plan, rules):
    if not plan:
        return False, "Scrie o interogare SELECT pentru a verifica planul de execuție cu indecși."
    if rules.get("forbid_scan") and plan["raw_scans"]:
        scanned = ", ".join(dict.fromkeys(plan["raw_scans"]))
        return False, f"Rezultatul este corect, dar interogarea a făcut SCAN complet fără index pe: {scanned}. Folosește condiții SARGable pe coloanele indexate."
    if rules.get("require_covering") and not plan["covering"]:
        return False, "Rezultatul este corect, dar interogarea nu folosește un COVERING INDEX. Selectează doar coloanele incluse în index."
    if rules.get("require_multi_or") and not plan["multi_or"]:
        return False, "Rezultatul este corect, dar planul nu folosește MULTI-INDEX OR (combinarea a doi indecși separați)."
    if rules.get("forbid_temp_btree") and plan["temp_btree"]:
        return False, "Rezultatul este corect, dar SQLite a folosit USE TEMP B-TREE pentru sortare/grupare. Aliniază filtrul și ORDER BY cu ordinea coloanelor din index."
    min_indexes = rules.get("min_indexes", 0)
    used_count = len(plan["indexes"])
    if used_count < min_indexes:
        return False, f"Rezultatul este corect, dar planul a folosit doar {used_count} accesări indexate din minim {min_indexes} cerute. Verifică planul de execuție."
    for required in rules.get("require_indexes") or ():
        if not any(required.lower() in idx.lower() for idx in plan["indexes"]):
            return False, f"Rezultatul este corect, dar nu a fost folosit indexul {required}. Verifică condiția WHERE și planul de execuție."
    used_label = ", ".join(plan["unique_indexes"]) if plan["unique_indexes"] else "index"
    return True, f"Corect! Planul de execuție folosește {len(plan['indexes'])} accesări indexate ({used_label})."


def compare_rows(number, actual, expected, *, ordered=False, sort_keys=None):
    keys = SORT_KEYS.get(number) if number is not None else sort_keys
    if keys:
        def key_fn(row):
            return tuple(row[index] for index in keys)
        return [(value, Counter(rows)) for value, rows in groupby(actual, key_fn)] == [
                (value, Counter(rows)) for value, rows in groupby(expected, key_fn)]
    if ordered:
        return actual == expected
    return Counter(actual) == Counter(expected)


def read_check(key, ex, query):
    legacy_number = int(key[2:]) if key.startswith("5-") else None
    fid = fixture_id(key, ex)
    all_tables = LAB["fixtures"][fid]
    allow_idx = is_index_script(ex)
    plan = None
    visible = []
    for reverse in (False, True):
        with closing(connection(key, ex, reverse)) as db_ref, closing(connection(key, ex, reverse)) as db_usr:
            expected, _, _ = run(db_ref, ex["reference"], False, all_tables, allow_index=allow_idx)
            actual, _, executed = run(db_usr, query, False, all_tables, allow_index=allow_idx)
            if not reverse:
                visible = actual
                if ex.get("index_check") or ex.get("show_plan"):
                    plan = explain_plan(db_usr, executed)
        if len(actual) != len(expected):
            return visible, False, f"Cerința așteaptă {len(expected)} rezultate separate.", plan
        named_cols = NAMED_COLUMNS.get(legacy_number, ()) if legacy_number is not None else ex.get("named_columns", ())
        for (columns, rows), (expected_columns, expected_rows) in zip(actual, expected):
            if len(columns) != len(expected_columns):
                return visible, False, f"Rezultatul trebuie să aibă {len(expected_columns)} coloane.", plan
            if any(columns[i].casefold() != expected_columns[i].casefold() for i in named_cols):
                return visible, False, "Verifică aliasurile cerute în enunț.", plan
            if not compare_rows(legacy_number, rows, expected_rows,
                                ordered=bool(ex.get("ordered")), sort_keys=ex.get("sort_keys")):
                if legacy_number in {34, 46, 48} and time_matches(rows, expected_rows):
                    continue
                return visible, False, "Verifică valorile, numărul de rânduri și ordinea din cerință.", plan
        req_syntax = REQUIRED_SYNTAX.get(legacy_number) if legacy_number is not None else ex.get("required_syntax")
        if req_syntax:
            if legacy_number is not None:
                if any(not re.search(pattern, stmt, re.I) for pattern, stmt in zip(req_syntax, executed)):
                    return visible, False, "Folosește metodele diferite cerute în enunț, în ordinea indicată.", plan
            else:
                full_sql = "\n".join(executed)
                if any(not re.search(pattern, full_sql, re.I) for pattern in req_syntax):
                    return visible, False, "Folosește operatorul/construcția SQL cerută explicit în enunț.", plan
    if ex.get("index_check"):
        ok, msg = check_index_rules(plan, ex["index_check"])
        return visible, ok, msg, plan
    return visible, True, "Rezultatul corespunde cerinței.", plan


def time_matches(rows, expected):
    if len(rows) != 1:
        return False
    try:
        return all(a == b or abs((datetime.fromisoformat(a) - datetime.fromisoformat(b)).total_seconds()) <= 1
                   for a, b in zip(rows[0], expected[0]))
    except (ValueError, TypeError):
        return False


def write_check(key, ex, query):
    with closing(connection(key, ex)) as db, closing(connection(key, ex)) as reference:
        db_results, events, executed = run(db, query, True, ())
        expected_results, expected_events, _ = run(reference, ex["reference"], True, ())
        budget = iter(range(3000))
        db.set_progress_handler(lambda: next(budget, None) is None, 100)
        actual = state(db, key)
        expected = state(reference, key)
        correct = bool(executed) and not db.in_transaction and actual == expected
        if correct and ex.get("check_indexes"):
            check_name = bool(ex.get("check_index_name", False))
            correct = index_state(db, check_name=check_name) == index_state(reference, check_name=check_name)
        if correct:
            correct = constraints(db, key) == constraints(reference, key)
        if key in {"4-7.2", "4-9.3", "e4-7"}:
            correct = correct and all(event in events for event in expected_events)
        if key in {"4-9.3", "e4-7"}:
            correct = correct and any(rows == expected_results[0][1] for _, rows in db_results)
        results = list(db_results)
        if correct and not results:
            for name in ex.get("focus") or []:
                if name.lower() in actual:
                    columns, _, rows = actual[name.lower()]
                    results.append(([col[0] for col in columns], list(rows.elements())))
        if ex.get("check_indexes"):
            message = "Indecșii și structura bazei corespund cerinței." if correct else (
                "Verifică definiția indexului (tabelul, coloanele, ordinea ASC/DESC, UNIQUE sau clauza WHERE).")
        else:
            message = "Starea bazei corespunde cerinței." if correct else (
                "Verifică structura, rândurile și tranzacția cerută. Fiecare verificare pornește de la aceleași date inițiale.")
        return results, correct, message, None


def handle(payload):
    action = payload["university"]
    if action == "catalog":
        return 200, {"exercises": catalog()}
    key = payload.get("exerciseId")
    ex = EXERCISES.get(key) if isinstance(key, str) else None
    is_console = key in ("5-console", "shop-console")
    if key == "5-console":
        ex = {"tables": list(LAB["fixtures"]["5"]), "focus": [], "fixture": "5"}
    elif key == "shop-console":
        ex = {"tables": list(LAB["fixtures"]["shop_idx"]), "focus": [], "fixture": "shop_idx", "show_plan": True}
    if not ex or action not in ("tables", "run", "check", "solution") or (is_console and action in ("check", "solution")):
        return 400, {"error": "Alege un exercițiu din catalog."}
    if action == "tables":
        fid = fixture_id(key, ex)
        return 200, {"tables": tables(key, ex), "outline": table_outline(key, ex),
                     "schema": sorted(LAB["fixtures"][fid]) if not is_write_exercise(key, ex) or is_console else []}
    if action == "solution":
        return 200, {"solution": ex["reference"]}
    query = payload.get("query")
    if not isinstance(query, str) or not query.strip() or len(query) > 12000:
        return 400, {"error": "Introdu un răspuns de maximum 12.000 de caractere."}
    if ex.get("choice") or ex.get("short_answer"):
        if action == "run":
            return 400, {"error": "Acest exercițiu se verifică printr-un răspuns scurt (fără execuție SQL)."}
        normalized = re.sub(r"\s+", " ", query.strip()).casefold()
        accepted = [re.sub(r"\s+", " ", a.strip()).casefold() for a in (ex.get("accepted") or [ex["reference"]])]
        correct = normalized in accepted
        fail_msg = ex.get("fail_message") or "Verifică dacă tabela există."
        return 200, {"correct": correct, "message": "Răspuns corect." if correct else fail_msg,
                     "results": []}
    try:
        if action == "run":
            fid = fixture_id(key, ex)
            write_mode = is_write_exercise(key, ex) or is_console
            allow_idx = is_index_script(ex) or write_mode
            with closing(connection(key, ex)) as db:
                results, _, commands = run(db, query, write_mode, LAB["fixtures"][fid], allow_index=allow_idx)
                if not commands:
                    return 400, {"error": "Scrie cel puțin o comandă SQL."}
                plan = explain_plan(db, commands) if (ex.get("index_check") or ex.get("show_plan")) else None
            response = {"message": f"Executate: {len(commands)}. Fiecare rulare pornește de la datele inițiale.",
                        "results": serialize(results)}
            if plan:
                response["plan"] = plan["lines"]
                response["indexesUsed"] = plan["unique_indexes"]
            return 200, response
        results, correct, message, plan = (
            write_check(key, ex, query) if is_write_exercise(key, ex) else read_check(key, ex, query)
        )
    except ValueError as error:
        return 400, {"error": str(error)}
    except (sqlite3.Error, MemoryError, UnicodeError) as error:
        details = str(error)
        public = re.match(r"^(?:near .*: syntax error|no such (?:table|column|index): .+|ambiguous column name: .+|"
                          r"incomplete input|(?:table|index) .+ already exists|.+ constraint failed(?:: .+)?)$", details, re.I)
        return 400, {"error": details if public else "SQLite nu a putut executa comanda. Verifică sintaxa, operațiile permise și dimensiunea rezultatului."}
    response = {"correct": correct, "message": message, "results": serialize(results)}
    if plan:
        response["plan"] = plan["lines"]
        response["indexesUsed"] = plan["unique_indexes"]
    return 200, response


def serialize(results):
    return [{"columns": columns, "rows": rows, "count": len(rows)} for columns, rows in results]
