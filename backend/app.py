
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename

from gemini_service import extract_requirements
from verifier import verify_extraction
from multi_document import analyze_multiple_documents
from document_service import DocumentError
from dependency_engine import build_dependency_graph, analyze_impact

from review_service import (
    create_review,
    get_review,
    add_comment,
    update_decision,
    save_brief_version,
    get_versions,
    compare_versions
)


app = Flask(__name__)
CORS(app)

MAX_INPUT_LENGTH = 3000
MAX_FILE_SIZE = 5 * 1024 * 1024
MAX_DOCUMENTS = 5

app.config["MAX_CONTENT_LENGTH"] = 26 * 1024 * 1024


@app.get("/api/health")
def health():
    return jsonify({
        "status": "ok",
        "service": "BriefReady API"
    })


@app.errorhandler(413)
def request_too_large(error):
    return jsonify({
        "success": False,
        "error": "Total upload size must not exceed 25 MB."
    }), 413


@app.post("/api/analyze")
def analyze():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Please send valid JSON."}), 400

    original_text = data.get("request", "")

    if not isinstance(original_text, str):
        return jsonify({"error": "Request must be text."}), 400

    original_text = original_text.strip()

    if not original_text:
        return jsonify({"error": "Please enter a project request."}), 400

    if len(original_text) > MAX_INPUT_LENGTH:
        return jsonify({
            "error": "Request must be 3000 characters or fewer."
        }), 400

    try:
        extraction = extract_requirements(original_text)
        result = verify_extraction(original_text, extraction)

        return jsonify({
            "success": True,
            "original_request": original_text,
            "analysis": result.model_dump(mode="json")
        }), 200

    except Exception:
        app.logger.exception("BriefReady analysis failed")
        return jsonify({
            "success": False,
            "error": "Analysis failed. Please try again."
        }), 503


@app.post("/api/analyze-documents")
def analyze_documents():
    uploaded_files = request.files.getlist("documents")

    if not 2 <= len(uploaded_files) <= MAX_DOCUMENTS:
        return jsonify({
            "success": False,
            "error": "Please upload between 2 and 5 documents."
        }), 400

    documents = []
    seen_filenames = set()

    try:
        for uploaded_file in uploaded_files:
            if not uploaded_file.filename:
                return jsonify({
                    "success": False,
                    "error": "One of the uploaded files has no filename."
                }), 400

            safe_name = secure_filename(uploaded_file.filename)

            if not safe_name:
                return jsonify({
                    "success": False,
                    "error": "An uploaded filename is invalid."
                }), 400

            if safe_name.lower() in seen_filenames:
                return jsonify({
                    "success": False,
                    "error": "Please give each document a unique filename."
                }), 400

            seen_filenames.add(safe_name.lower())

            file_bytes = uploaded_file.stream.read(MAX_FILE_SIZE + 1)

            documents.append({
                "filename": safe_name,
                "file_bytes": file_bytes
            })

        result = analyze_multiple_documents(documents)
        return jsonify(result), 200

    except DocumentError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

    except Exception:
        app.logger.exception(
            "BriefReady multi-document analysis failed"
        )
        return jsonify({
            "success": False,
            "error": "Document analysis failed. Please try again."
        }), 503


@app.post("/api/dependency-analysis")
def dependency_analysis():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Please send valid JSON."
        }), 400

    analysis = data.get("analysis")

    if not isinstance(analysis, dict):
        return jsonify({
            "success": False,
            "error": "A valid analysis object is required."
        }), 400

    try:
        graph = build_dependency_graph(analysis)

        changed_id = data.get("changed_requirement_id")
        new_status = data.get("new_status")

        if changed_id is None and new_status is None:
            return jsonify({
                "success": True,
                "mode": "graph",
                "graph": graph
            }), 200

        if not isinstance(changed_id, str) or not isinstance(new_status, str):
            return jsonify({
                "success": False,
                "error": "Both requirement ID and new status are required."
            }), 400

        result = analyze_impact(analysis, changed_id, new_status)

        return jsonify({
            "success": True,
            "mode": "impact",
            **result
        }), 200

    except ValueError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

    except Exception:
        app.logger.exception(
            "BriefReady dependency analysis failed"
        )
        return jsonify({
            "success": False,
            "error": "Dependency analysis failed. Please try again."
        }), 500


# FEATURE 3: CLIENT REVIEW & APPROVAL WORKFLOW

@app.post("/api/reviews")
def create_review_route():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Please send valid JSON."
        }), 400

    try:
        result = create_review(
            data.get("original_request"),
            data.get("analysis"),
            data.get("brief")
        )
        return jsonify(result), 201

    except ValueError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

    except Exception:
        app.logger.exception("Creating review failed")
        return jsonify({
            "success": False,
            "error": "Could not create review session."
        }), 500


@app.get("/api/reviews/<review_id>")
def get_review_route(review_id):
    try:
        return jsonify(get_review(review_id)), 200

    except ValueError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 404

    except Exception:
        app.logger.exception("Getting review failed")
        return jsonify({
            "success": False,
            "error": "Could not retrieve review."
        }), 500


@app.post("/api/reviews/<review_id>/requirements/<requirement_id>/comments")
def add_comment_route(review_id, requirement_id):
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Please send valid JSON."
        }), 400

    try:
        result = add_comment(
            review_id,
            requirement_id,
            data.get("comment")
        )
        return jsonify(result), 201

    except ValueError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

    except Exception:
        app.logger.exception("Adding review comment failed")
        return jsonify({
            "success": False,
            "error": "Could not add comment."
        }), 500


@app.patch("/api/reviews/<review_id>/requirements/<requirement_id>/decision")
def update_decision_route(review_id, requirement_id):
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Please send valid JSON."
        }), 400

    try:
        result = update_decision(
            review_id,
            requirement_id,
            data.get("decision")
        )
        return jsonify(result), 200

    except ValueError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

    except Exception:
        app.logger.exception("Updating review decision failed")
        return jsonify({
            "success": False,
            "error": "Could not update decision."
        }), 500


@app.post("/api/reviews/<review_id>/versions")
def save_version_route(review_id):
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Please send valid JSON."
        }), 400

    try:
        result = save_brief_version(
            review_id,
            data.get("brief"),
            data.get("change_note", "")
        )
        return jsonify(result), 201

    except ValueError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

    except Exception:
        app.logger.exception("Saving brief version failed")
        return jsonify({
            "success": False,
            "error": "Could not save brief version."
        }), 500


@app.get("/api/reviews/<review_id>/versions")
def get_versions_route(review_id):
    try:
        return jsonify(get_versions(review_id)), 200

    except ValueError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 404

    except Exception:
        app.logger.exception("Getting brief versions failed")
        return jsonify({
            "success": False,
            "error": "Could not retrieve brief versions."
        }), 500


@app.get("/api/reviews/<review_id>/versions/compare")
def compare_versions_route(review_id):
    try:
        from_version = request.args.get("from", type=int)
        to_version = request.args.get("to", type=int)

        if from_version is None or to_version is None:
            return jsonify({
                "success": False,
                "error": "Both from and to version numbers are required."
            }), 400

        result = compare_versions(
            review_id,
            from_version,
            to_version
        )
        return jsonify(result), 200

    except ValueError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 404

    except Exception:
        app.logger.exception("Comparing brief versions failed")
        return jsonify({
            "success": False,
            "error": "Could not compare brief versions."
        }), 500


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=False
    )
