# BriefReady – Project Brief Review

BriefReady is an AI-powered project brief analysis tool that transforms vague project requests into structured, actionable requirements.

It helps teams identify confirmed requirements, unclear information, missing details, excluded items, risks, and questions that should be resolved before development begins.

## Live Demo

- **Frontend:** https://briefready-frontend-yn39.onrender.com
- **Backend Health:** https://briefready-1-1xpt.onrender.com/api/health
- **GitHub Repository:** https://github.com/shambenadictruban-hub/BriefReady
- **Active Development Branch:** `round3-development`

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
- Display success notifications after copy actions.

### 3. Risk and Conflict Detection
- Detect conflicting technical requirements.
- Identify missing project information.
- Prioritize missing information by risk level.
- Generate a proposed Definition of Done.

### 4. Client Communication
- Generate clarification questions in four priority tiers:
  1. Scope and deliverables
  2. Timeline and budget
  3. Content ownership
  4. Visual preferences
- Edit and copy clarification questions.
- Generate editable WhatsApp / Slack message drafts.
- Convert communication drafts into polite email format.

### 5. Multi-Document Requirement Analysis – Round 3
- Upload and analyze multiple PDF and DOCX requirement documents.
- Extract requirement information from uploaded documents.
- Identify missing information.
- Compare database technology references across documents.
- Highlight potential database technology conflicts with supporting document references.

### 6. Interactive Dependency and Impact Analysis – Round 3
- Generate a requirement dependency analysis using predefined dependency patterns.
- Display identified relationships between dependent requirements.
- Simulate changes to requirement statuses.
- Identify directly affected requirements when matching dependencies are found.
- Display a simulated risk summary.
- Preserve the original verified analysis during simulation.

### 7. Client Review and Approval Workflow – Round 3
- Create a client review session from the current analysis.
- Add comments to individual requirements.
- Approve, reject, or return requirements to pending status.
- Save brief versions and view version history.
- Compare saved brief versions to identify changes.
- Reload existing review sessions.
- Preserve review information and decisions across browser refreshes in the tested local environment.

### 8. Privacy and Reliability
- Mask email addresses, phone numbers, and UPI IDs before standard pasted-text AI requirement analysis.
- Use a 15-second API timeout.
- Attempt one retry for network failures and timeouts.
- Preserve the original project request when analysis fails.

**Privacy Note:** Multi-document analysis sends extracted document text to Gemini without applying the same privacy masking used in standard pasted-text analysis. Avoid uploading confidential or sensitive documents.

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

Additional backend services support multi-document analysis, dependency analysis, impact simulation, and client review management.

The processed results are returned to the frontend for reviewing, editing, approval, comparison, and copying.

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

### 1. Clone the Repository

```bash
git clone https://github.com/shambenadictruban-hub/BriefReady.git
cd BriefReady
```

### 2. Create a Python Virtual Environment

```powershell
cd backend
python -m venv .venv
```

### 3. Install Dependencies

Windows:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

### 4. Configure the Gemini API Key

Create a `.env` file inside the `backend` directory:

```env
GEMINI_API_KEY=your_api_key_here
```

Never commit or publish the actual API key.

### 5. Start the Backend

Run from the `backend` directory:

```powershell
.\.venv\Scripts\python.exe app.py
```

The Flask backend runs locally at:

```text
http://127.0.0.1:5000
```

### 6. Start the Frontend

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

The application was tested locally using sample project descriptions and uploaded requirement documents.

### 1. Core Requirement Analysis
- Project brief generation and editing: PASS.
- Confirmed, unclear, missing, and excluded requirement classifications: PASS.
- Requirement evidence highlighting: PASS.
- Copy functionality and success notifications: PASS.
- Clarification question generation: PASS.
- WhatsApp / Slack and polite email formats: PASS.

### 2. Multi-Document Requirement Analysis
- Uploaded and analyzed three DOCX requirement documents.
- Verified requirement extraction and evidence identification.
- Verified missing-information detection.
- Detected a potential MySQL versus PostgreSQL database conflict.
- Duplicate conflict alerts were observed with repeated document content.
- PDF extraction was not fully verified in the latest test.

### 3. Dependency and Impact Analysis
- Generated dependency analysis for an 18-requirement college event management project.
- No dependency relationships were detected in this latest test.
- Simulated a project deadline status change from Missing to Confirmed.
- Verified that the original analysis remained unchanged.
- No directly affected requirements were identified in this test.

### 4. Client Review and Approval Workflow
- Created client review sessions.
- Tested approval, rejection, and pending decisions.
- Added comments to individual requirements.
- Verified review information remained available after browser refresh and reload in local testing.
- Tested brief version saving and comparison.
- Duplicate comment submissions appeared as separate comments and remain a known issue.

### 5. Round 3 Frontend Improvements
- Verified project brief copy notifications.
- Verified requirement-card evidence highlighting.
- Tested clarification message copying.
- Tested WhatsApp and polite email format switching.
- Verified client review creation and reload.

## Current Limitations

- AI analysis depends on the availability of the external Gemini API.
- Generated Definition of Done criteria are proposed and require user approval.
- Privacy masking is not guaranteed to identify every sensitive value.
- Multi-document analysis sends extracted document text to Gemini without applying the same privacy masking as standard pasted-text analysis. Avoid uploading confidential documents.
- PDF extraction and scanned PDF OCR have not been fully verified.
- Repeated document content can produce duplicate conflict alerts.
- Dependency detection uses predefined patterns and may not identify every possible relationship between requirements.
- Impact simulation identifies directly affected requirements only when matching dependencies are available.
- Duplicate client comment submissions can appear more than once.
- The client review workflow does not currently provide user authentication or access control.
- The review workflow uses SQLite. The current Render deployment does not have configured persistent storage, so review data should not be treated as permanently stored.
- The application is a demonstration and project-review tool, not a production-ready multi-user approval platform.

## Future Improvements

1. Broader cross-document contradiction detection.
2. More advanced requirement dependency discovery and impact analysis.
3. User authentication and secure client review access.
4. Persistent database storage and improved collaboration.
5. Scanned PDF OCR support.
6. Improved duplicate comment prevention.
7. Additional export formats for reviewed project briefs.

## Team

**Project:** BriefReady – Project Brief Review

**Hackathon:** CodeAstra India 2026

**Team:** clashAI

## License

Developed as part of CodeAstra India 2026.