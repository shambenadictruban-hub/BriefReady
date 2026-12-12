
from io import BytesIO
from docx import Document

from document_service import (
    extract_document_text,
    DocumentError
)

# Test 1: Create a sample DOCX in memory
doc = Document()
doc.add_paragraph("BriefReady document extraction test.")
doc.add_paragraph("Requirement: The system must support PDF and DOCX.")

buffer = BytesIO()
doc.save(buffer)

extracted = extract_document_text(
    "sample.docx",
    buffer.getvalue()
)

assert "BriefReady document extraction test." in extracted
print("TEST 1 PASSED: DOCX text extraction")


# Test 2: Reject unsupported file type
try:
    extract_document_text("sample.txt", b"Some text")
    raise AssertionError("TXT file was not rejected")
except DocumentError:
    print("TEST 2 PASSED: Unsupported file rejected")


# Test 3: Reject empty file
try:
    extract_document_text("empty.docx", b"")
    raise AssertionError("Empty file was not rejected")
except DocumentError:
    print("TEST 3 PASSED: Empty file rejected")


print("\nAll document extraction tests passed!")
