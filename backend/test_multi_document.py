
from io import BytesIO
from docx import Document

import multi_document
from schemas import GeminiExtraction
from app import app


# Mock Gemini so this test does not use API credits.
def mock_extract_requirements(text):

    if "MySQL" in text:
        return GeminiExtraction(
            requirements=[{
                "item": "Use MySQL database",
                "source_quote": "The project must use MySQL database.",
                "kind": "requirement"
            }]
        )

    return GeminiExtraction(
        requirements=[{
            "item": "Use PostgreSQL database",
            "source_quote": "The project must use PostgreSQL database.",
            "kind": "requirement"
        }]
    )


multi_document.extract_requirements = mock_extract_requirements


def create_docx(text):
    doc = Document()
    doc.add_paragraph(text)

    buffer = BytesIO()
    doc.save(buffer)
    buffer.seek(0)

    return buffer


document1 = create_docx(
    "The project must use MySQL database."
)

document2 = create_docx(
    "The project must use PostgreSQL database."
)


with app.test_client() as client:

    response = client.post(
        "/api/analyze-documents",
        data={
            "documents": [
                (document1, "proposal.docx"),
                (document2, "technical_spec.docx")
            ]
        },
        content_type="multipart/form-data"
    )

    print("HTTP Status:", response.status_code)

    result = response.get_json()

    print("Document count:", result.get("document_count"))

    print(
        "Detected conflicts:",
        len(result.get("cross_document_conflicts", []))
    )

    if response.status_code == 200:
        print("\nTEST PASSED: Multi-document analysis")
    else:
        print("\nTEST FAILED:", result)
