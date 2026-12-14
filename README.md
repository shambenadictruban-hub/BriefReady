# BriefReady – Project Brief Review

BriefReady is an AI-powered project brief analysis tool that transforms vague project requests into structured, actionable requirements.

It helps teams identify confirmed requirements, unclear information, missing details, excluded items, risks, and questions that should be resolved before development begins.

## Features

### 1. AI-Powered Requirement Analysis
- Analyze project descriptions using Google Gemini.
- Classify requirements as confirmed, unclear, missing, or excluded.
- Extract evidence from the original project request.
- Highlight supporting evidence in the original text.
- Support Unicode text, emojis, and smart quotation marks.

### 2. Project Brief Generation
- Generate a structured project brief.
- Edit the generated brief before sharing.
- Copy the final brief to the clipboard.

### 3. Risk and Conflict Detection
- Detect conflicting technical requirements.
- Identify missing project dependencies.
- Prioritize missing information by risk level.
- Generate a proposed Definition of Done.

### 4. Client Communication
- Generate clarification questions in four priority tiers:
  1. Scope and deliverables
  2. Timeline and budget
  3. Content ownership
  4. Visual preferences
- Edit and copy clarification questions.
- Generate editable WhatsApp / Slack and polite email message drafts.

### 5. Multi-Document Requirement Analysis — Round 3
- Upload and analyze multiple PDF and DOCX requirement documents.
- Extract requirement information from uploaded documents.
- Identify missing information.
- Compare database technology references across documents.
- Highlight potential database technology conflicts with supporting document references.

### 6. Interactive Dependency and Impact Analysis — Round 3
- Generate a requirement dependency graph using predefined dependency patterns.
- Display relationships between dependent requirements.
- Simulate changes to requirement statuses.
- Identify directly affected requirements.
- Display a simulated risk summary without changing the original verified analysis.

### 7. Client Review and Approval Workflow — Round 3
- Create a client review session from the current analysis.
- Add comments to individual requirements.
- Approve, reject, or return requirements to pending status.
- Save brief versions and view version history.
- Compare saved brief versions to identify text changes.

### 8. Privacy and Reliability
- Mask email addresses, phone numbers, and UPI IDs before the standard AI requirement analysis.
- Use a 15-second API timeout.
- Attempt one retry for network failures and timeouts.
- Preserve the original project request when analysis fails.

**Privacy note:** Multi-document analysis sends extracted document text to Gemini and does not currently apply the same privacy masking. Avoid uploading confidential or sensitive documents.

## Technology Stack

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- Python
- Flask
- Flask-CORS
- Pydantic
- SQLite

### AI Integration
- Google Gemini API
- google-genai SDK

### Document Processing
- PDF text extraction
- DOCX text extraction

### Deployment and Version Control
- Render
- GitHub

## Architecture

The frontend sends project requests to the Flask backend.

The backend processes requests, communicates with Google Gemini, validates structured results, checks evidence, identifies conflicts, assesses risks, and generates clarification questions.

Additional backend services support multi-document analysis, dependency and impact simulation, and client review management.

The analysis and related results are returned to the frontend for review, editing, approval, and copying.

## Project Structure

```text
BriefReady/
├── backend/
│   ├── app.py
│   ├── gemini_service.py
│   ├── schemas.py
│   ├── verifier.py
│   ├── clause_guard.py
│   ├── risk_engine.py
│   ├── question_engine.py
│   ├── document_service.py
│   ├── multi_document.py
│   ├── dependency_engine.py
│   ├── review_service.py
│   ├── requirements.txt
│   └── test_*.py
├── frontend/
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── api.js
│       └── app.js
└── README.md
```

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/shambenadictruban-hub/BriefReady.git
cd BriefReady
```

### 2. Create a Python virtual environment

```powershell
cd backend
python -m venv .venv
```

### 3. Install dependencies

Windows:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

### 4. Configure the Gemini API key

Create a `.env` file inside the `backend` directory:

```env
GEMINI_API_KEY=your_api_key_here
```

Never commit or publish the actual API key.

### 5. Start the backend

Run from the `backend` directory:

```powershell
.\.venv\Scripts\python.exe app.py
```

The Flask backend runs locally at:

```text
http://127.0.0.1:5000
```

### 6. Start the frontend

Open a second terminal and run:

```powershell
cd frontend
py -m http.server 5500 --bind 127.0.0.1
```

Open the application in your browser:

```text
http://127.0.0.1:5500/index.html
```

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend availability |
| POST | `/api/analyze` | Analyze a project request |
| POST | `/api/analyze-documents` | Analyze multiple requirement documents |
| POST | `/api/dependency-analysis` | Generate dependency and impact analysis |
| POST | `/api/reviews` | Create a client review session |
| GET | `/api/reviews/<review_id>` | Retrieve a review session |
| POST | `/api/reviews/<review_id>/requirements/<requirement_id>/comments` | Add a requirement comment |
| PATCH | `/api/reviews/<review_id>/requirements/<requirement_id>/decision` | Update a requirement decision |
| POST | `/api/reviews/<review_id>/versions` | Save a brief version |
| GET | `/api/reviews/<review_id>/versions` | Retrieve version history |
| GET | `/api/reviews/<review_id>/versions/compare` | Compare saved versions |

## Testing

The backend includes test scripts for:

- Requirement risk assessment.
- Technical conflict detection.
- Hedged and excluded requirements.
- Unicode evidence matching.
- Invalid and oversized requests.
- Retry behavior.
- Clarification question generation.
- Multi-document processing.
- Dependency analysis.

The three Round 3 improvements were also tested through the application:

### Multi-Document Requirement Analysis
- Uploaded two DOCX requirement documents.
- Verified requirement extraction and evidence.
- Verified missing information detection.
- Confirmed a potential database conflict between MySQL and PostgreSQL references.

### Dependency and Impact Analysis
- Generated a graph containing 15 requirements and one detected dependency in the test scenario.
- Verified the login-to-role-based-access-control dependency.
- Changed the login requirement status from Confirmed to Unclear.
- Verified that role-based access control was identified as directly affected.
- Confirmed that the original analysis remained unchanged.

### Client Review and Approval Workflow
- Created a review session.
- Added and saved requirement comments.
- Saved brief versions and checked version history.
- Compared versions and verified detected text changes.
- Tested individual approval and rejection decisions.

## Current Limitations

- AI analysis depends on the availability of the external Gemini API.
- Generated Definition of Done criteria are proposed and require user approval.
- Privacy masking is not guaranteed to identify every sensitive value.
- Multi-document analysis currently supports text extraction from PDF and DOCX files; scanned PDF OCR is not supported, and DOCX tables are not included in extraction.
- Multi-document conflict detection currently focuses on database technology conflicts rather than all possible contradictions.
- Dependency detection uses predefined patterns and does not discover every possible relationship between requirements.
- Impact simulation identifies direct affected requirements; it does not provide complete downstream risk propagation.
- The client review workflow does not currently provide user authentication or access control.
- The review workflow uses SQLite. The current Render deployment does not have configured persistent storage, so review data should not be treated as permanently stored.
- The application is a demonstration and project-review tool, not a production-ready multi-user approval platform.

## Future Improvements

1. Broader cross-document contradiction detection.
2. More advanced requirement dependency discovery and impact analysis.
3. User authentication and secure client review access.
4. Persistent database storage and improved collaboration.
5. Additional export formats for reviewed project briefs.

## Team

**Project:** BriefReady – Project Brief Review

**Hackathon:** CodeAstra India

**Team:** clashAI

## License

Developed as part of CodeAstra India.