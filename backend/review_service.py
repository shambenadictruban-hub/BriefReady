
import sqlite3
import uuid
import json
from pathlib import Path
from datetime import datetime, timezone
from difflib import SequenceMatcher


DATABASE_PATH = Path(__file__).resolve().parent / "briefready_reviews.db"

MAX_COMMENT_LENGTH = 2000
MAX_BRIEF_LENGTH = 30000
MAX_REQUIREMENTS = 200


def _connect():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def _now():
    return datetime.now(timezone.utc).isoformat()


def initialize_review_database():
    with _connect() as connection:
        connection.executescript("""
            CREATE TABLE IF NOT EXISTS reviews (
                id TEXT PRIMARY KEY,
                original_request TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS requirements (
                id TEXT NOT NULL,
                review_id TEXT NOT NULL,
                label TEXT NOT NULL,
                category TEXT NOT NULL,
                decision TEXT NOT NULL DEFAULT 'pending',
                updated_at TEXT NOT NULL,
                PRIMARY KEY (review_id, id),
                FOREIGN KEY (review_id)
                    REFERENCES reviews(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS comments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                review_id TEXT NOT NULL,
                requirement_id TEXT NOT NULL,
                comment TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (review_id, requirement_id)
                    REFERENCES requirements(review_id, id)
                    ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS brief_versions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                review_id TEXT NOT NULL,
                version_number INTEGER NOT NULL,
                brief TEXT NOT NULL,
                change_note TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                UNIQUE(review_id, version_number),
                FOREIGN KEY (review_id)
                    REFERENCES reviews(id) ON DELETE CASCADE
            );
        """)
        columns = {row[1] for row in connection.execute("PRAGMA table_info(brief_versions)")}
        if "decisions" not in columns:
            connection.execute(
                "ALTER TABLE brief_versions ADD COLUMN decisions TEXT NOT NULL DEFAULT '{}'"
            )


def _extract_requirements(analysis):
    requirements = []

    for category in ("confirmed", "unclear", "missing"):
        items = analysis.get(category, [])

        if not isinstance(items, list):
            raise ValueError("Invalid requirement category.")

        for index, item in enumerate(items):
            if not isinstance(item, dict):
                continue

            if category == "missing":
                label = item.get("field", "")
            else:
                label = item.get("item", "")

            if not isinstance(label, str) or not label.strip():
                continue

            requirements.append({
                "id": f"{category}-{index}",
                "label": label.strip(),
                "category": category
            })

    if not requirements:
        raise ValueError("No valid requirements were found.")

    if len(requirements) > MAX_REQUIREMENTS:
        raise ValueError("Too many requirements in this review.")

    return requirements


def create_review(original_request, analysis, brief):
    if not isinstance(original_request, str) or not original_request.strip():
        raise ValueError("Original project request is required.")

    if not isinstance(analysis, dict):
        raise ValueError("Valid analysis is required.")

    if not isinstance(brief, str):
        raise ValueError("Brief must be text.")

    if len(brief) > MAX_BRIEF_LENGTH:
        raise ValueError("Brief is too long.")

    requirements = _extract_requirements(analysis)
    review_id = str(uuid.uuid4())
    created_at = _now()

    with _connect() as connection:
        connection.execute(
            """
            INSERT INTO reviews (id, original_request, created_at)
            VALUES (?, ?, ?)
            """,
            (review_id, original_request.strip(), created_at)
        )

        for requirement in requirements:
            connection.execute(
                """
                INSERT INTO requirements
                (id, review_id, label, category, decision, updated_at)
                VALUES (?, ?, ?, ?, 'pending', ?)
                """,
                (
                    requirement["id"],
                    review_id,
                    requirement["label"],
                    requirement["category"],
                    created_at
                )
            )

        connection.execute(
            """
            INSERT INTO brief_versions
            (review_id, version_number, brief, change_note, created_at)
            VALUES (?, 1, ?, ?, ?)
            """,
            (review_id, brief, "Initial brief", created_at)
        )
        initial_decisions = {item["id"]: "pending" for item in requirements}
        connection.execute(
            "UPDATE brief_versions SET decisions = ? WHERE review_id = ? AND version_number = 1",
            (json.dumps(initial_decisions, sort_keys=True), review_id)
        )

    return {
        "success": True,
        "review_id": review_id,
        "requirement_count": len(requirements),
        "current_version": 1
    }


def get_review(review_id):
    with _connect() as connection:
        review = connection.execute(
            "SELECT * FROM reviews WHERE id = ?",
            (review_id,)
        ).fetchone()

        if review is None:
            raise ValueError("Review session not found.")

        requirements = connection.execute(
            """
            SELECT * FROM requirements
            WHERE review_id = ?
            ORDER BY rowid
            """,
            (review_id,)
        ).fetchall()

        comments = connection.execute(
            """
            SELECT * FROM comments
            WHERE review_id = ?
            ORDER BY id
            """,
            (review_id,)
        ).fetchall()

        versions = connection.execute(
            """
            SELECT version_number, change_note, created_at
            FROM brief_versions
            WHERE review_id = ?
            ORDER BY version_number DESC
            """,
            (review_id,)
        ).fetchall()
        current_version = connection.execute(
            "SELECT COALESCE(MAX(version_number), 1) FROM brief_versions WHERE review_id = ?",
            (review_id,)
        ).fetchone()[0]

    return {
        "success": True,
        "review": dict(review),
        "current_version": current_version,
        "requirements": [dict(row) for row in requirements],
        "comments": [dict(row) for row in comments],
        "versions": [dict(row) for row in versions]
    }


def add_comment(review_id, requirement_id, comment):
    if not isinstance(comment, str) or not comment.strip():
        raise ValueError("Comment cannot be empty.")

    comment = comment.strip()

    if len(comment) > MAX_COMMENT_LENGTH:
        raise ValueError("Comment must not exceed 2000 characters.")

    with _connect() as connection:
        exists = connection.execute(
            """
            SELECT 1 FROM requirements
            WHERE review_id = ? AND id = ?
            """,
            (review_id, requirement_id)
        ).fetchone()

        if exists is None:
            raise ValueError("Requirement was not found.")

        # Treat rapid repeat submissions of the same comment as retries,
        # preventing accidental duplicate rows from double-clicks/retries.
        recent_comments = connection.execute(
            """
            SELECT id, created_at FROM comments
            WHERE review_id = ? AND requirement_id = ? AND comment = ?
            ORDER BY id DESC LIMIT 5
            """,
            (review_id, requirement_id, comment)
        ).fetchall()

        now = datetime.now(timezone.utc)
        for recent in recent_comments:
            try:
                created = datetime.fromisoformat(recent["created_at"])
                if (now - created).total_seconds() <= 120:
                    return {
                        "success": True,
                        "comment_id": recent["id"],
                        "duplicate": True
                    }
            except (TypeError, ValueError):
                continue

        cursor = connection.execute(
            """
            INSERT INTO comments
            (review_id, requirement_id, comment, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (review_id, requirement_id, comment, _now())
        )

        comment_id = cursor.lastrowid

    return {
        "success": True,
        "comment_id": comment_id
    }


def update_decision(review_id, requirement_id, decision):
    allowed = {"approved", "rejected", "pending"}

    if decision not in allowed:
        raise ValueError("Decision must be approved, rejected, or pending.")

    with _connect() as connection:
        cursor = connection.execute(
            """
            UPDATE requirements
            SET decision = ?, updated_at = ?
            WHERE review_id = ? AND id = ?
            """,
            (decision, _now(), review_id, requirement_id)
        )

        if cursor.rowcount == 0:
            raise ValueError("Requirement was not found.")

    return {
        "success": True,
        "requirement_id": requirement_id,
        "decision": decision
    }


def save_brief_version(review_id, brief, change_note=""):
    if not isinstance(brief, str) or not brief.strip():
        raise ValueError("Brief cannot be empty.")

    if len(brief) > MAX_BRIEF_LENGTH:
        raise ValueError("Brief must not exceed 30000 characters.")

    if not isinstance(change_note, str):
        raise ValueError("Change note must be text.")

    if len(change_note) > 500:
        raise ValueError("Change note is too long.")

    with _connect() as connection:
        exists = connection.execute(
            "SELECT 1 FROM reviews WHERE id = ?",
            (review_id,)
        ).fetchone()

        if exists is None:
            raise ValueError("Review session not found.")

        current = connection.execute(
            """
            SELECT MAX(version_number) AS latest
            FROM brief_versions
            WHERE review_id = ?
            """,
            (review_id,)
        ).fetchone()

        next_version = (current["latest"] or 0) + 1
        decisions = connection.execute(
            "SELECT id, decision FROM requirements WHERE review_id = ? ORDER BY rowid",
            (review_id,)
        ).fetchall()
        decision_snapshot = {row["id"]: row["decision"] for row in decisions}

        connection.execute(
            """
            INSERT INTO brief_versions
            (review_id, version_number, brief, change_note, created_at, decisions)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                review_id,
                next_version,
                brief.strip(),
                change_note.strip(),
                _now(),
                json.dumps(decision_snapshot, sort_keys=True)
            )
        )

    return {
        "success": True,
        "version_number": next_version
    }


def get_versions(review_id):
    with _connect() as connection:
        exists = connection.execute(
            "SELECT 1 FROM reviews WHERE id = ?",
            (review_id,)
        ).fetchone()

        if exists is None:
            raise ValueError("Review session not found.")

        versions = connection.execute(
            """
            SELECT version_number, brief, change_note, created_at, decisions
            FROM brief_versions
            WHERE review_id = ?
            ORDER BY version_number ASC
            """,
            (review_id,)
        ).fetchall()

    version_items = []
    for row in versions:
        item = dict(row)
        try:
            item["decisions"] = json.loads(item.get("decisions") or "{}")
        except (TypeError, json.JSONDecodeError):
            item["decisions"] = {}
        version_items.append(item)

    return {
        "success": True,
        "versions": version_items
    }


def compare_versions(review_id, from_version, to_version):
    with _connect() as connection:
        rows = connection.execute(
            """
            SELECT version_number, brief, decisions
            FROM brief_versions
            WHERE review_id = ?
            AND version_number IN (?, ?)
            """,
            (review_id, from_version, to_version)
        ).fetchall()

    versions = {
        row["version_number"]: row["brief"]
        for row in rows
    }

    if from_version not in versions or to_version not in versions:
        raise ValueError("One or both brief versions were not found.")

    old_record = next(row for row in rows if row["version_number"] == from_version)
    new_record = next(row for row in rows if row["version_number"] == to_version)
    old_lines = old_record["brief"].splitlines()
    new_lines = new_record["brief"].splitlines()

    try:
        old_decisions = json.loads(old_record["decisions"] or "{}")
    except (TypeError, json.JSONDecodeError):
        old_decisions = {}
    try:
        new_decisions = json.loads(new_record["decisions"] or "{}")
    except (TypeError, json.JSONDecodeError):
        new_decisions = {}

    decision_changes = []
    for requirement_id in sorted(set(old_decisions) | set(new_decisions)):
        before = old_decisions.get(requirement_id, "not recorded")
        after = new_decisions.get(requirement_id, "not recorded")
        if before != after:
            decision_changes.append({
                "requirement_id": requirement_id,
                "old": before,
                "new": after
            })

    changes = list(SequenceMatcher(
        None,
        old_lines,
        new_lines
    ).get_opcodes())

    return {
        "success": True,
        "from_version": from_version,
        "to_version": to_version,
        "decision_changes": decision_changes,
        "changes": [
            {
                "type": tag,
                "old": old_lines[i1:i2],
                "new": new_lines[j1:j2]
            }
            for tag, i1, i2, j1, j2 in changes
            if tag != "equal"
        ]
    }


initialize_review_database()
