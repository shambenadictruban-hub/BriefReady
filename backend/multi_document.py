
import re
import hashlib

from gemini_service import extract_requirements
from verifier import verify_extraction
from document_service import extract_document_text


DATABASE_OPTIONS = {
    "mysql",
    "postgresql",
    "postgres",
    "sqlite",
    "mongodb",
    "oracle",
}


def find_database_options(text):
    text = text.lower()

    return {
        option
        for option in DATABASE_OPTIONS
        if re.search(r"\b" + re.escape(option) + r"\b", text)
    }


def analyze_multiple_documents(uploaded_documents):
    """
    Analyse multiple uploaded documents independently
    and identify database-selection conflicts.
    
    uploaded_documents:
        List of dictionaries containing:
        filename and file_bytes.
    """

    if not 2 <= len(uploaded_documents) <= 5:
        raise ValueError(
            "Please upload between 2 and 5 documents."
        )

    document_results = []
    all_requirements = []
    document_fingerprints = {}
    canonical_document_names = {}

    for uploaded in uploaded_documents:

        filename = uploaded["filename"]
        file_bytes = uploaded["file_bytes"]
        document_fingerprints[filename] = hashlib.sha256(file_bytes).hexdigest()
        canonical_filename = canonical_document_names.setdefault(
            document_fingerprints[filename],
            filename
        )

        text = extract_document_text(
            filename,
            file_bytes
        )

        extraction = extract_requirements(text)

        verified = verify_extraction(
            text,
            extraction
        )

        result = verified.model_dump(mode="json")

        document_results.append({
            "filename": filename,
            "analysis": result
        })

        for item in verified.confirmed:
            all_requirements.append({
                "document": canonical_filename,
                "item": item.item,
                "source_quote": item.source_quote,
                "status": "confirmed"
            })

        for item in verified.unclear:
            all_requirements.append({
                "document": canonical_filename,
                "item": item.item,
                "source_quote": item.source_quote,
                "status": "unclear"
            })

    conflicts = []

    for index, first in enumerate(all_requirements):

        first_options = find_database_options(
            first["source_quote"]
        )

        if not first_options:
            continue

        for second in all_requirements[index + 1:]:

            if first["document"] == second["document"]:
                continue

            # Identical uploads are analyzed individually but should not
            # generate repeated cross-document conflict alerts.
            if (
                document_fingerprints.get(first["document"])
                == document_fingerprints.get(second["document"])
            ):
                continue

            second_options = find_database_options(
                second["source_quote"]
            )

            if (
                second_options
                and first_options.isdisjoint(second_options)
            ):
                conflict_key = tuple(sorted((
                    (
                        first["document"],
                        re.sub(r"\\s+", " ", first["source_quote"].strip().lower())
                    ),
                    (
                        second["document"],
                        re.sub(r"\\s+", " ", second["source_quote"].strip().lower())
                    )
                )))
                if any(item.get("_dedupe_key") == conflict_key for item in conflicts):
                    continue

                conflicts.append({
                    "_dedupe_key": conflict_key,
                    "type": "database_selection",
                    "severity": "high",
                    "status": "potential_conflict",
                    "document_1": first["document"],
                    "evidence_1": first["source_quote"],
                    "document_2": second["document"],
                    "evidence_2": second["source_quote"],
                    "message": (
                        "Different database technologies "
                        "were found in separate documents. "
                        "Please review whether they conflict."
                    )
                })

    for conflict in conflicts:
        conflict.pop("_dedupe_key", None)

    return {
        "success": True,
        "document_count": len(document_results),
        "documents": document_results,
        "requirements": all_requirements,
        "cross_document_conflicts": conflicts
    }
