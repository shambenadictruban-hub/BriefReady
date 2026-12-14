
# BriefReady – Project Brief Review

**Team:** clashAI  
**Hackathon:** CodeAstra India 2026

BriefReady is an AI-powered project brief review platform that transforms vague client requirements into structured, evidence-backed and risk-aware project briefs.

It helps freelancers, developers and project teams understand what a client has confirmed, excluded, left unclear or not yet specified.

## Live Demo

- **Frontend:** https://briefready-frontend-yn39.onrender.com
- **Backend Health:** https://briefready-1-1xpt.onrender.com/api/health
- **GitHub Repository:** https://github.com/shambenadictruban-hub/BriefReady

> Note: The backend is hosted on Render's free service. It may take some time to respond after being inactive.

## Key Features

### 1. AI-Powered Requirement Analysis
- Analyzes client requirements using the Gemini API.
- Identifies confirmed, excluded, unclear and missing information.
- Extracts evidence from the original client message.
- Highlights requirements that need clarification.

### 2. Editable Project Brief
- Converts client messages into a structured project brief.
- Organizes requirements into readable sections.
- Allows users to review and edit the generated content.
- Separates confirmed details from proposed details.

### 3. Risk and Conflict Detection
- Identifies unclear requirements and potential conflicts.
- Highlights missing information that may affect project delivery.
- Provides risk-related insights to support better decisions.

### 4. Clarification Question Engine
Generates clarification questions across four levels:

- Scope
- Timeline
- Content
- Style

### 5. Client Communication
- Generates editable WhatsApp and Slack messages.
- Generates polite email drafts.
- Helps users communicate missing requirements professionally.

### 6. Privacy Protection
- Masks email addresses, phone numbers and UPI identifiers in supported standard text-analysis workflows.
- Helps reduce unnecessary exposure of personal information.

> Privacy masking is not guaranteed for every document format or every possible identifier. Avoid uploading sensitive personal or confidential documents.

### 7. Multi-Document Analysis
- Supports analysis of multiple PDF and DOCX documents.
- Allows comparison of 2–5 documents.
- Maximum supported file size: 5 MB per file.
- Extracts document content and identifies missing information and potential conflicts.

### 8. Dependency and Impact Analysis
- Uses predefined patterns to identify potential requirement dependencies.
- Helps examine how a change may affect related requirements.
- Supports impact simulation for requirement changes.

### 9. Client Review and Approval Workflow
- Creates review sessions for project requirements.
- Supports comments and requirement decisions.
- Tracks pending, approved and rejected requirements.
- Saves review versions.
- Allows users to compare saved versions.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, Flask |
| API Integration | Google Gemini API |
| Data Validation | Pydantic |
| Cross-Origin Support | Flask-CORS |
| Database | SQLite |
| Document Processing | pypdf, python-docx |
| Deployment | Render |
| Version Control | Git and GitHub |

## Project Structure

```text
BriefReady/
│
├── backend/
│   ├── app.py
│   ├── schemas.py
│   ├── gemini_service.py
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
│
├── frontend/
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── api.js
│       └── app.js
│
└── README.md
```

## Local Setup

### Prerequisites

- Python 3.10 or later
- Git
- A Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/shambenadictruban-hub/BriefReady.git
cd BriefReady
```

### 2. Set Up the Backend

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment on Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
python -m pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create a `.env` file inside the `backend` folder.

Add your Gemini API key:

```env
GEMINI_API_KEY=your_api_key_here
```

Replace the placeholder with your own API key.

**Never commit or publish your actual API key.**

### 4. Start the Backend

From the `backend` directory, run:

```bash
python app.py
```

The backend runs locally at:

```text
http://127.0.0.1:5000
```

### 5. Start the Frontend

Open a second terminal at the repository root and run:

```powershell
cd frontend
py -m http.server 5500 --bind 127.0.0.1
```

Open the application:

```text
http://127.0.0.1:5500/index.html
```

The frontend uses the local backend during local development and the deployed backend when accessed through the hosted application.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend status |
| POST | `/api/analyze` | Analyze client requirements |
| POST | `/api/analyze-documents` | Analyze multiple documents |
| POST | `/api/dependency-analysis` | Analyze requirement dependencies |
| POST | `/api/reviews` | Create a review session |
| GET | `/api/reviews/<review_id>` | Retrieve a review |
| POST | `/api/reviews/<review_id>/requirements/<requirement_id>/comments` | Add a comment |
| PATCH | `/api/reviews/<review_id>/requirements/<requirement_id>/decision` | Update a requirement decision |
| POST | `/api/reviews/<review_id>/versions` | Save a review version |
| GET | `/api/reviews/<review_id>/versions` | Retrieve review versions |
| GET | `/api/reviews/<review_id>/versions/compare` | Compare review versions |

## Testing and Validation

The project was tested using sample client requirements, documents and review workflows.

Testing included:

- Core requirement analysis and project brief generation.
- Evidence extraction and requirement classification.
- Clarification question generation.
- Editable client communication drafts.
- Multi-document DOCX extraction and comparison.
- Potential technology conflicts and missing-information identification.
- Dependency and impact simulation.
- Client review sessions, comments and requirement decisions.
- Saving and comparing review versions.
- Frontend interactions and backend health checks.

Testing was performed on sample data. Results may vary depending on input quality and external AI service availability.

## Current Limitations

- Gemini API availability and response time depend on the external service.
- Render's free hosting may introduce cold-start delays.
- AI-generated content may require human verification.
- Privacy masking has limitations and does not cover every document-processing workflow.
- PDF extraction and scanned-document OCR have not been fully validated.
- Dependency analysis uses predefined patterns and may miss complex relationships.
- Impact analysis does not cover every indirect dependency.
- Duplicate comments may be recorded as separate submissions.
- The review workflow does not currently provide full authentication and access control.
- SQLite data persistence is not guaranteed on the current Render deployment.

**BriefReady is a hackathon prototype and is not intended to be treated as a production-ready project management or security platform.**

## Future Improvements

- Stronger contradiction and conflict detection.
- More advanced requirement dependency discovery.
- User authentication and role-based access control.
- Persistent production database integration.
- Improved PDF processing and OCR support.
- Duplicate comment prevention.
- Export options for finalized project briefs.
- Expanded automated testing.

## Team – clashAI

- **Sham** – Team Lead and Product Planning
- **Sarvesh** – Backend Development
- **Sharulatha** – Frontend and UI
- **Shobanaa** – Testing and Documentation

## Hackathon

Developed for **CodeAstra India 2026**.

---

**BriefReady – Turning unclear client requests into clear, actionable project briefs.**
