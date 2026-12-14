
from pathlib import Path
from io import BytesIO

from pypdf import PdfReader
from docx import Document


MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB
MAX_EXTRACTED_CHARS = 20000


class DocumentError(Exception):
    pass


def extract_document_text(filename, file_bytes):
    """
    Extract text from a PDF or DOCX document.
    Returns the extracted text.
    """

    extension = Path(filename).suffix.lower()

    if extension not in {".pdf", ".docx"}:
        raise DocumentError(
            "Only PDF and DOCX files are supported."
        )

    if not file_bytes:
        raise DocumentError("The uploaded file is empty.")

    if len(file_bytes) > MAX_FILE_SIZE:
        raise DocumentError("File size must not exceed 5 MB.")

    try:
        if extension == ".pdf":
            reader = PdfReader(BytesIO(file_bytes))

            if reader.is_encrypted:
                raise DocumentError(
                    "Password-protected PDFs are not supported."
                )

            pages = []

            for page_number, page in enumerate(reader.pages, start=1):
                page_text = page.extract_text() or ""

                if page_text.strip():
                    pages.append(
                        f"[Page {page_number}]\n{page_text}"
                    )

            text = "\n\n".join(pages)

        else:
            document = Document(BytesIO(file_bytes))

            paragraphs = [
                paragraph.text
                for paragraph in document.paragraphs
                if paragraph.text.strip()
            ]

            text = "\n".join(paragraphs)

    except DocumentError:
        raise
    except Exception as error:
        raise DocumentError(
            "Unable to read this document. Please check the file."
        ) from error

    text = text.strip()

    if not text:
        raise DocumentError(
            "No readable text found. Scanned PDFs may require OCR."
        )

    if len(text) > MAX_EXTRACTED_CHARS:
        raise DocumentError(
            "Extracted document text exceeds the 20,000-character limit."
        )

    return text
