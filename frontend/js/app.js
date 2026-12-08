// ==========================================
// BRIEFREADY - MAIN APPLICATION
// ==========================================

const requestInput = document.getElementById("projectRequest");
const analyzeButton = document.getElementById("analyzeBtn");
const characterCount = document.getElementById("characterCount");
const statusMessage = document.getElementById("statusMessage");

const resultsSection = document.getElementById("resultsSection");
const originalRequest = document.getElementById("originalRequest");

const confirmedResults = document.getElementById("confirmedResults");
const unclearResults = document.getElementById("unclearResults");
const missingResults = document.getElementById("missingResults");
const excludedResults = document.getElementById("excludedResults");
const definitionResults = document.getElementById("definitionResults");
const questionResults = document.getElementById("questionResults");

const briefEditor = document.getElementById("briefEditor");
const questionsEditor = document.getElementById("questionsEditor");
const messagePreset = document.getElementById("messagePreset");
const messageDraft = document.getElementById("messageDraft");

const copyBriefBtn = document.getElementById("copyBriefBtn");
const copyQuestionsBtn = document.getElementById("copyQuestionsBtn");
const copyMessageBtn = document.getElementById("copyMessageBtn");
const copyStatus = document.getElementById("copyStatus");


// ==========================================
// LOCAL PII MASKING
// ==========================================

function maskSensitiveInfo(text) {
    let maskedText = text;

    maskedText = maskedText.replace(
        /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
        "[EMAIL REDACTED]"
    );

    maskedText = maskedText.replace(
        /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d(?:[\s-]?\d){8}(?!\d)/g,
        "[PHONE REDACTED]"
    );

    maskedText = maskedText.replace(
        /\b[A-Z0-9._-]{2,}@[A-Z][A-Z0-9.-]{1,}\b/gi,
        "[UPI REDACTED]"
    );

    return maskedText;
}


// ==========================================
// CHARACTER COUNTER
// ==========================================

requestInput.addEventListener("input", () => {
    characterCount.textContent =
        `${Array.from(requestInput.value).length} / 3000 characters`;
});


// ==========================================
// SAFE ELEMENT CREATION
// ==========================================

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined && text !== null) {
        element.textContent = String(text);
    }

    return element;
}

function showEmptyMessage(container, message) {
    container.replaceChildren(
        createElement("p", "empty-result", message)
    );
}


// ==========================================
// UNICODE OFFSET CONVERSION
// Python counts Unicode code points.
// JavaScript slice() uses UTF-16 offsets.
// ==========================================

function pythonOffsetToJsOffset(text, pythonOffset) {
    const characters = Array.from(text);

    const safeOffset = Math.max(
        0,
        Math.min(pythonOffset, characters.length)
    );

    return characters.slice(0, safeOffset).join("").length;
}


// ==========================================
// ORIGINAL REQUEST WITH EVIDENCE
// ==========================================

function displayOriginalRequest(request, analysis) {
    originalRequest.replaceChildren();

    const confirmedItems = analysis.confirmed || [];
    const unclearItems = analysis.unclear || [];

    const evidenceItems = [
        ...confirmedItems.map(item => ({
            ...item,
            evidenceType: "confirmed-evidence"
        })),
        ...unclearItems.map(item => ({
            ...item,
            evidenceType: "unclear-evidence"
        }))
    ]
    .filter(item =>
        Array.isArray(item.span) &&
        item.span.length === 2 &&
        Number.isInteger(item.span[0]) &&
        Number.isInteger(item.span[1]) &&
        item.span[0] >= 0 &&
        item.span[1] > item.span[0] &&
        item.span[1] <= Array.from(request).length
    )
    .map(item => ({
        start: pythonOffsetToJsOffset(request, item.span[0]),
        end: pythonOffsetToJsOffset(request, item.span[1]),
        type: item.evidenceType
    }))
    .sort((a, b) => a.start - b.start);

    let position = 0;

    evidenceItems.forEach(evidence => {
        if (evidence.start < position) return;

        originalRequest.appendChild(
            document.createTextNode(
                request.slice(position, evidence.start)
            )
        );

        const mark = createElement(
            "mark",
            evidence.type,
            request.slice(evidence.start, evidence.end)
        );

        originalRequest.appendChild(mark);
        position = evidence.end;
    });

    originalRequest.appendChild(
        document.createTextNode(request.slice(position))
    );
}


// ==========================================
// CONFIRMED REQUIREMENTS
// ==========================================

function displayConfirmed(items) {
    confirmedResults.replaceChildren();

    if (!items.length) {
        showEmptyMessage(
            confirmedResults,
            "No confirmed requirements found."
        );
        return;
    }

    items.forEach(item => {
        const card = createElement("div", "result-item");

        card.appendChild(createElement("p", "", item.item));

        card.appendChild(
            createElement("small", "", `Evidence: "${item.source_quote}"`)
        );

        confirmedResults.appendChild(card);
    });
}


// ==========================================
// CONFLICT ALERT
// ==========================================

function displayConflictAlert(items) {
    const oldAlert =
        resultsSection.querySelector(".conflict-alert");

    if (oldAlert) oldAlert.remove();

    const conflicts = items.filter(
        item => item.status === "conflict"
    );

    if (conflicts.length < 2) return;

    const alert = createElement("div", "conflict-alert");

    alert.setAttribute("role", "alert");

    alert.appendChild(
        createElement("h3", "", "Conflict Detected")
    );

    alert.appendChild(
        createElement(
            "p",
            "",
            "Two or more conflicting requirements were found. Please clarify which option is correct."
        )
    );

    const list = createElement("ul");

    conflicts.forEach(item => {
        list.appendChild(
            createElement(
                "li",
                "",
                `${item.item}: "${item.source_quote}"`
            )
        );
    });

    alert.appendChild(list);

    resultsSection.insertBefore(
        alert,
        resultsSection.firstElementChild
    );
}


// ==========================================
// UNCLEAR REQUIREMENTS
// ==========================================

function displayUnclear(items) {
    unclearResults.replaceChildren();

    if (!items.length) {
        showEmptyMessage(
            unclearResults,
            "No unclear requirements found."
        );
        return;
    }

    const sortedItems = [...items].sort((a, b) => {
        if (a.status === "conflict" && b.status !== "conflict") return -1;
        if (a.status !== "conflict" && b.status === "conflict") return 1;
        return 0;
    });

    sortedItems.forEach(item => {
        const card = createElement("div", "result-item");

        if (item.status === "conflict") {
            card.classList.add("conflict-result-item");
        }

        card.appendChild(createElement("p", "", item.item));

        card.appendChild(
            createElement("small", "", `Evidence: "${item.source_quote}"`)
        );

        card.appendChild(
            createElement(
                "small",
                "",
                `Risk: ${(item.risk || "med").toUpperCase()}`
            )
        );

        card.appendChild(
            createElement(
                "small",
                "",
                `Status: ${(item.status || "unclear").replaceAll("_", " ")}`
            )
        );

        unclearResults.appendChild(card);
    });
}


// ==========================================
// MISSING INFORMATION
// ==========================================

function displayMissing(items) {
    missingResults.replaceChildren();

    if (!items.length) {
        showEmptyMessage(
            missingResults,
            "No missing information found."
        );
        return;
    }

    items.forEach(item => {
        const card = createElement("div", "result-item");

        card.appendChild(createElement("p", "", item.field));
        card.appendChild(createElement("small", "", item.status));

        card.appendChild(
            createElement(
                "small",
                "",
                `Risk: ${(item.risk || "med").toUpperCase()}`
            )
        );

        missingResults.appendChild(card);
    });
}


// ==========================================
// EXCLUDED REQUIREMENTS
// ==========================================

function displayExcluded(items) {
    excludedResults.replaceChildren();

    if (!items.length) {
        showEmptyMessage(
            excludedResults,
            "No excluded requirements found."
        );
        return;
    }

    items.forEach(item => {
        const card = createElement("div", "result-item");

        card.appendChild(createElement("p", "", item.item));

        card.appendChild(
            createElement("small", "", `Source: "${item.source_quote}"`)
        );

        excludedResults.appendChild(card);
    });
}


// ==========================================
// DEFINITION OF DONE
// ==========================================

function displayDefinitionOfDone(items) {
    definitionResults.replaceChildren();

    if (!items.length) {
        showEmptyMessage(
            definitionResults,
            "No completion criteria provided."
        );
        return;
    }

    items.forEach(item => {
        const card = createElement("div", "result-item");

        card.appendChild(createElement("p", "", item.criterion));
        card.appendChild(createElement("small", "", item.status));

        definitionResults.appendChild(card);
    });
}


// ==========================================
// CLIENT QUESTIONS
// ==========================================

function displayQuestions(items) {
    questionResults.replaceChildren();

    const tierNames = {
        1: "Scope & Deliverables",
        2: "Timeline & Budget",
        3: "Content Ownership",
        4: "Visual Preferences"
    };

    if (!items.length) {
        showEmptyMessage(
            questionResults,
            "No client questions generated."
        );
        questionsEditor.value = "";
        updateMessageDraft();
        return;
    }

    for (let tier = 1; tier <= 4; tier++) {
        const tierItems = items.filter(
            item => item.tier === tier
        );

        if (!tierItems.length) continue;

        const group = createElement("div", "question-tier");

        group.appendChild(
            createElement(
                "h4",
                "question-tier-title",
                `Tier ${tier}: ${tierNames[tier]}`
            )
        );

        tierItems.forEach(item => {
            const card = createElement("div", "result-item");

            card.appendChild(createElement("p", "", item.question));

            card.appendChild(
                createElement(
                    "small",
                    "",
                    `Category: ${item.category}`
                )
            );

            group.appendChild(card);
        });

        questionResults.appendChild(group);
    }

    questionsEditor.value = items.map(item =>
        `Tier ${item.tier} - ${item.category}\n${item.question}`
    ).join("\n\n");

    updateMessageDraft();
}


// ==========================================
// BUILD EDITABLE PROJECT BRIEF
// ==========================================

function buildProjectBrief(analysis) {
    const sections = [];

    sections.push("BRIEFREADY - PROJECT BRIEF");
    sections.push("==========================");

    sections.push("\n1. CONFIRMED REQUIREMENTS");

    if (analysis.confirmed.length) {
        analysis.confirmed.forEach((item, index) => {
            sections.push(`${index + 1}. ${item.item}`);
        });
    } else {
        sections.push("No confirmed requirements identified.");
    }

    sections.push("\n2. UNCLEAR REQUIREMENTS");

    if (analysis.unclear.length) {
        analysis.unclear.forEach((item, index) => {
            sections.push(
                `${index + 1}. ${item.item} | Risk: ${(item.risk || "med").toUpperCase()} | Status: ${item.status}`
            );
        });
    } else {
        sections.push("No unclear requirements identified.");
    }

    sections.push("\n3. MISSING INFORMATION");

    if (analysis.missing.length) {
        analysis.missing.forEach((item, index) => {
            sections.push(
                `${index + 1}. ${item.field} | Risk: ${(item.risk || "med").toUpperCase()}`
            );
        });
    } else {
        sections.push("No missing information identified.");
    }

    sections.push("\n4. EXCLUDED ITEMS");

    if (analysis.excluded.length) {
        analysis.excluded.forEach((item, index) => {
            sections.push(`${index + 1}. ${item.item}`);
        });
    } else {
        sections.push("No excluded items identified.");
    }

    sections.push("\n5. DEFINITION OF DONE");

    if (analysis.definition_of_done.length) {
        analysis.definition_of_done.forEach((item, index) => {
            sections.push(
                `${index + 1}. ${item.criterion} [${item.status}]`
            );
        });
    } else {
        sections.push("No completion criteria provided.");
    }

    sections.push(
        "\nNote: Unclear requirements and missing information need client confirmation. Proposed completion criteria are not confirmed until approved."
    );

    return sections.join("\n");
}


// ==========================================
// MESSAGE PRESETS
// ==========================================

function updateMessageDraft() {
    const questions = questionsEditor.value.trim();

    if (!questions) {
        messageDraft.value = "";
        return;
    }

    if (messagePreset.value === "email") {
        messageDraft.value =
`Subject: Clarification Required for Your Project

Hello,

Thank you for sharing your project requirements.

To make sure we understand your expectations correctly and prepare an accurate project brief, could you please clarify the following points?

${questions}

Your responses will help us finalize the project scope and expectations.

Thank you for your time.

Best regards,
BriefReady Team`;
    } else {
        messageDraft.value =
`Hi! We've reviewed your project request and need a few clarifications before finalizing the project brief.

${questions}

Please review these points and share your answers. This will help us align the project scope and expectations.

Thank you!`;
    }
}


// ==========================================
// COPY TO CLIPBOARD
// ==========================================

async function copyText(text, successMessage) {
    if (!text.trim()) {
        copyStatus.textContent = "There is no content to copy yet.";
        return;
    }

    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
        } else {
            const temporary = document.createElement("textarea");
            temporary.value = text;
            temporary.style.position = "fixed";
            temporary.style.opacity = "0";

            document.body.appendChild(temporary);
            temporary.select();

            const copied = document.execCommand("copy");
            temporary.remove();

            if (!copied) {
                throw new Error("Copy command was not successful.");
            }
        }

        copyStatus.textContent = successMessage;
    } catch (error) {
        console.error("Clipboard error:", error);
        copyStatus.textContent =
            "Copy failed. Please select and copy the text manually.";
    }
}


// ==========================================
// DISPLAY ALL ANALYSIS RESULTS
// ==========================================

function displayAnalysis(data) {
    const analysis = data.analysis;

    if (!analysis || typeof analysis !== "object") {
        throw new Error("The backend returned an invalid analysis.");
    }

    const normalizedAnalysis = {
        confirmed: Array.isArray(analysis.confirmed)
            ? analysis.confirmed : [],
        unclear: Array.isArray(analysis.unclear)
            ? analysis.unclear : [],
        missing: Array.isArray(analysis.missing)
            ? analysis.missing : [],
        excluded: Array.isArray(analysis.excluded)
            ? analysis.excluded : [],
        definition_of_done: Array.isArray(analysis.definition_of_done)
            ? analysis.definition_of_done : [],
        questions: Array.isArray(analysis.questions)
            ? analysis.questions : []
    };

    const request = typeof data.original_request === "string"
        ? data.original_request
        : requestInput.value;

    displayConflictAlert(normalizedAnalysis.unclear);

    displayOriginalRequest(request, normalizedAnalysis);

    displayConfirmed(normalizedAnalysis.confirmed);
    displayUnclear(normalizedAnalysis.unclear);
    displayMissing(normalizedAnalysis.missing);
    displayExcluded(normalizedAnalysis.excluded);
    displayDefinitionOfDone(normalizedAnalysis.definition_of_done);
    displayQuestions(normalizedAnalysis.questions);

    briefEditor.value = buildProjectBrief(normalizedAnalysis);

    resultsSection.hidden = false;

    resultsSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// ==========================================
// ANALYZE BUTTON
// ==========================================

async function handleAnalysis() {
    const projectRequest = requestInput.value.trim();

    if (!projectRequest) {
        statusMessage.textContent =
            "Please enter your project description first.";

        requestInput.focus();
        return;
    }

    analyzeButton.disabled = true;

    analyzeButton.querySelector("span").textContent =
        "Analyzing...";

    statusMessage.textContent =
        "Connecting to BriefReady AI. Please wait...";

    copyStatus.textContent = "";
    resultsSection.hidden = true;

    try {


        const maskedRequest = maskSensitiveInfo(projectRequest);

        const response = await analyzeProjectRequest(maskedRequest);

        if (!response || !response.analysis) {
            throw new Error(
                "The backend returned an invalid analysis."
            );
        }

        displayAnalysis(response);

        statusMessage.textContent =
            "Analysis completed successfully!";

    } catch (error) {
        statusMessage.textContent =
            error.message || "Something went wrong. Please try again.";

        console.error("BriefReady error:", error);

    } finally {
        analyzeButton.disabled = false;

        analyzeButton.querySelector("span").textContent =
            "Analyze Request";
    }
}


// ==========================================
// EVENT LISTENERS
// ==========================================

analyzeButton.addEventListener("click", handleAnalysis);

messagePreset.addEventListener("change", updateMessageDraft);

questionsEditor.addEventListener("input", updateMessageDraft);

copyBriefBtn.addEventListener("click", () => {
    copyText(
        briefEditor.value,
        "Project brief copied successfully."
    );
});

copyQuestionsBtn.addEventListener("click", () => {
    copyText(
        questionsEditor.value,
        "Clarification questions copied successfully."
    );
});

copyMessageBtn.addEventListener("click", () => {
    copyText(
        messageDraft.value,
        "Client message copied successfully."
    );
});