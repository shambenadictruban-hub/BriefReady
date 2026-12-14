# BriefReady – Project Brief Review

BriefReady is an AI-powered project brief analysis tool that transforms vague project requests into structured, actionable requirements.

It helps teams identify confirmed requirements, unclear information, missing details, excluded items, risks, and questions that should be resolved before development begins.

## Live Demo
- **Live Website:** https://briefready-frontend-yn39.onrender.com
- **Backend API:** https://briefready-1-1xpt.onrender.com/api/health
- **GitHub Repository:** https://github.com/shambenadictruban-hub/BriefReady
- 
### AI-Powered Requirement Analysis
- Analyze project descriptions using Google Gemini.
- Classify requirements as confirmed, unclear, missing, or excluded.
- Extract evidence from the original project request.
- Highlight supporting evidence in the original text.
- Support Unicode text, emojis, and smart quotation marks.

### Project Brief Generation
- Generate a structured project brief.
- Edit the generated brief before sharing.
- Copy the final brief to the clipboard.

### Risk and Conflict Detection
- Detect conflicting technical requirements.
- Identify missing project dependencies.
- Prioritize missing information by risk level.
- Generate a proposed Definition of Done.

### Client Communication
- Generate clarification questions in four priority tiers:
  1. Scope and deliverables
  2. Timeline and budget
  3. Content ownership
  4. Visual preferences
- Edit and copy clarification questions.
- Generate editable WhatsApp / Slack and polite email message drafts.

### Privacy and Reliability
- Mask email addresses, phone numbers, and UPI IDs before AI analysis.
- Use a 15-second API timeout.
- Attempt one retry for network failures and timeouts.
- Preserve the original project request when analysis fails.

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

### AI Integration
- Google Gemini API
- google-genai SDK

### Deployment and Version Control
- Render
- GitHub

## Architecture

The frontend sends project requests to the Flask backend.

The backend processes requests, communicates with Google Gemini, validates structured results, checks evidence, identifies conflicts, assesses risks, and generates clarification questions.

The analysis is returned to the frontend for review, editing, and copying.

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
│   ├── dependencies.json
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

```bash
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

```powershell
.\.venv\Scripts\python.exe app.py
```

The Flask backend runs locally at:

```text
http://127.0.0.1:5000
```

### 6. Start the frontend

Open the `frontend` folder using a local development server, such as the VS Code Live Server extension.

The local frontend communicates with the Flask backend.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend availability |
| POST | `/api/analyze` | Analyze a project request |

The analysis endpoint accepts a JSON request containing the project description.

## Testing

The backend includes test scripts for:

- Requirement risk assessment
- Technical conflicts
- Hedged and excluded requirements
- Unicode evidence matching
- Invalid and oversized requests
- Retry behavior
- Clarification question generation

Run individual tests from the backend directory:

```powershell
.\.venv\Scripts\python.exe test_tc05.py
```

Replace `test_tc05.py` with the relevant test filename.

## Current Limitations

- AI analysis depends on the availability of the external Gemini API.
- Generated Definition of Done criteria are proposed and require user approval.
- Privacy masking is not guaranteed to identify every sensitive value.
- The current application focuses on text-based project requests.

## Future Improvements

1. Project history and version comparison.
2. Multi-document requirement analysis.
3. Interactive brief approval and export.

## Team

**Project:** BriefReady – Project Brief Review

**Hackathon:** CodeAstra India

**Team:** clashAI

## License

Developed as part of CodeAstra India.
