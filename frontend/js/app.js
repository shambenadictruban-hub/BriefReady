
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

// Multi-document controls
const documentUpload = document.getElementById("documentUpload");
const selectedDocuments = document.getElementById("selectedDocuments");
const documentCount = document.getElementById("documentCount");
const analyzeDocumentsBtn = document.getElementById("analyzeDocumentsBtn");
const documentStatus = document.getElementById("documentStatus");
const documentResults = document.getElementById("documentResults");

// Dependency controls
const loadDependencyBtn = document.getElementById("loadDependencyBtn");
const dependencyStatus = document.getElementById("dependencyStatus");
const dependencyGraph = document.getElementById("dependencyGraph");
const impactPanel = document.getElementById("impactPanel");
const dependencyRequirement = document.getElementById("dependencyRequirement");
const dependencyNewStatus = document.getElementById("dependencyNewStatus");
const simulateImpactBtn = document.getElementById("simulateImpactBtn");
const impactResults = document.getElementById("impactResults");
const riskSummary = document.getElementById("riskSummary");
const riskSummaryContent = document.getElementById("riskSummaryContent");

let currentAnalysis = null;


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

    if (className) element.className = className;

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

    const evidenceItems = [
        ...(analysis.confirmed || []).map(item => ({
            ...item,
            evidenceType: "confirmed-evidence"
        })),
        ...(analysis.unclear || []).map(item => ({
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
            document.createTextNode(request.slice(position, evidence.start))
        );

        originalRequest.appendChild(
            createElement(
                "mark",
                evidence.type,
                request.slice(evidence.start, evidence.end)
            )
        );

        position = evidence.end;
    });

    originalRequest.appendChild(
        document.createTextNode(request.slice(position))
    );
}


// ==========================================
// ANALYSIS RESULT DISPLAY FUNCTIONS
// ==========================================

function makeEvidenceHighlightable(card, evidenceElement) {
    if (!evidenceElement) return;

    card.classList.add("evidence-clickable");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", "Highlight the source evidence for this requirement");

    const highlightEvidence = () => {
        document.querySelectorAll(".evidence-text.is-highlighted").forEach(element => {
            element.classList.remove("is-highlighted");
        });

        evidenceElement.classList.add("is-highlighted");
        evidenceElement.scrollIntoView({ behavior: "smooth", block: "center" });
    };

    card.addEventListener("click", highlightEvidence);
    card.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            highlightEvidence();
        }
    });
}

function displayConfirmed(items) {
    confirmedResults.replaceChildren();

    if (!items.length) {
        showEmptyMessage(confirmedResults, "No confirmed requirements found.");
        return;
    }

    items.forEach(item => {
        const card = createElement("div", "result-item");
        card.appendChild(createElement("p", "", item.item));
        const evidence = createElement("small", "evidence-text", `Evidence: "${item.source_quote}"`);
        card.appendChild(evidence);
        makeEvidenceHighlightable(card, evidence);
        confirmedResults.appendChild(card);
    });
}

function displayConflictAlert(items) {
    const oldAlert = resultsSection.querySelector(".conflict-alert");
    if (oldAlert) oldAlert.remove();

    const conflicts = items.filter(item => item.status === "conflict");
    if (conflicts.length < 2) return;

    const alert = createElement("div", "conflict-alert");
    alert.setAttribute("role", "alert");

    alert.appendChild(createElement("h3", "", "Conflict Detected"));
    alert.appendChild(createElement(
        "p",
        "",
        "Two or more conflicting requirements were found. Please clarify which option is correct."
    ));

    const list = createElement("ul");

    conflicts.forEach(item => {
        list.appendChild(createElement(
            "li",
            "",
            `${item.item}: "${item.source_quote}"`
        ));
    });

    alert.appendChild(list);
    resultsSection.insertBefore(alert, resultsSection.firstElementChild);
}

function displayUnclear(items) {
    unclearResults.replaceChildren();

    if (!items.length) {
        showEmptyMessage(unclearResults, "No unclear requirements found.");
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
        const evidence = createElement("small", "evidence-text", `Evidence: "${item.source_quote}"`);
        card.appendChild(evidence);
        makeEvidenceHighlightable(card, evidence);
        card.appendChild(createElement("small", "", `Risk: ${(item.risk || "med").toUpperCase()}`));
        card.appendChild(createElement(
            "small",
            "",
            `Status: ${(item.status || "unclear").replaceAll("_", " ")}`
        ));

        unclearResults.appendChild(card);
    });
}

function displayMissing(items) {
    missingResults.replaceChildren();

    if (!items.length) {
        showEmptyMessage(missingResults, "No missing information found.");
        return;
    }

    items.forEach(item => {
        const card = createElement("div", "result-item");
        card.appendChild(createElement("p", "", item.field));
        card.appendChild(createElement("small", "", item.status));
        card.appendChild(createElement("small", "", `Risk: ${(item.risk || "med").toUpperCase()}`));
        missingResults.appendChild(card);
    });
}

function displayExcluded(items) {
    excludedResults.replaceChildren();

    if (!items.length) {
        showEmptyMessage(excludedResults, "No excluded requirements found.");
        return;
    }

    items.forEach(item => {
        const card = createElement("div", "result-item");
        card.appendChild(createElement("p", "", item.item));
        const evidence = createElement("small", "evidence-text", `Source: "${item.source_quote}"`);
        card.appendChild(evidence);
        makeEvidenceHighlightable(card, evidence);
        excludedResults.appendChild(card);
    });
}

function displayDefinitionOfDone(items) {
    definitionResults.replaceChildren();

    if (!items.length) {
        showEmptyMessage(definitionResults, "No completion criteria provided.");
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
// CLIENT QUESTIONS AND MESSAGE DRAFT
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
        showEmptyMessage(questionResults, "No client questions generated.");
        questionsEditor.value = "";
        updateMessageDraft();
        return;
    }

    for (let tier = 1; tier <= 4; tier++) {
        const tierItems = items.filter(item => item.tier === tier);
        if (!tierItems.length) continue;

        const group = createElement("div", "question-tier");

        group.appendChild(createElement(
            "h4",
            "question-tier-title",
            `Tier ${tier}: ${tierNames[tier]}`
        ));

        tierItems.forEach(item => {
            const card = createElement("div", "result-item");
            card.appendChild(createElement("p", "", item.question));
            card.appendChild(createElement("small", "", `Category: ${item.category}`));
            group.appendChild(card);
        });

        questionResults.appendChild(group);
    }

    questionsEditor.value = items.map(item =>
        `Tier ${item.tier} - ${item.category}\n${item.question}`
    ).join("\n\n");

    updateMessageDraft();
}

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
            sections.push(`${index + 1}. ${item.criterion} [${item.status}]`);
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
// COPY TO CLIPBOARD
// ==========================================

let copyToastTimer;

function showCopyToast(message, isError = false) {
    copyStatus.textContent = message;
    copyStatus.classList.toggle("copy-status-error", isError);
    copyStatus.classList.add("is-visible");

    window.clearTimeout(copyToastTimer);
    copyToastTimer = window.setTimeout(() => {
        copyStatus.classList.remove("is-visible");
    }, 2600);
}

async function copyText(text, successMessage) {
    if (!text.trim()) {
        showCopyToast("There is no content to copy yet.", true);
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

            if (!copied) throw new Error("Copy command was not successful.");
        }

        showCopyToast(successMessage);

    } catch (error) {
        console.error("Clipboard error:", error);
        showCopyToast("Copy failed. Please select and copy the text manually.", true);
    }
}


// ==========================================
// DEPENDENCY ANALYSIS
// ==========================================

function resetDependencyAnalysis() {
    dependencyGraph.replaceChildren();

    showEmptyMessage(
        dependencyGraph,
        "Generate a dependency graph after analyzing a project."
    );

    dependencyStatus.textContent =
        "Analyze a project first, then generate its dependency graph.";

    impactPanel.hidden = true;
    riskSummary.hidden = true;

    impactResults.replaceChildren();
    riskSummaryContent.replaceChildren();
    dependencyRequirement.replaceChildren();

    const option = createElement("option", "", "Select a requirement");
    option.value = "";
    dependencyRequirement.appendChild(option);
}

function displayDependencyGraph(graph) {
    dependencyGraph.replaceChildren();

    const nodes = Array.isArray(graph.nodes) ? graph.nodes : [];
    const edges = Array.isArray(graph.edges) ? graph.edges : [];

    if (!nodes.length) {
        showEmptyMessage(
            dependencyGraph,
            "No requirements were available to build a dependency graph."
        );
        impactPanel.hidden = true;
        return;
    }

    dependencyGraph.appendChild(
        createElement("h3", "", `Requirements (${nodes.length})`)
    );

    const nodeContainer = createElement("div", "dependency-nodes");

    nodes.forEach(node => {
        const card = createElement("article", "dependency-node");

        card.appendChild(createElement("p", "", node.label));
        card.appendChild(createElement("small", "", `Category: ${node.category || "Not specified"}`));
        card.appendChild(createElement("small", "", `Status: ${node.status || "Not specified"}`));
        card.appendChild(createElement("small", "", `Risk: ${(node.risk || "med").toUpperCase()}`));

        nodeContainer.appendChild(card);
    });

    dependencyGraph.appendChild(nodeContainer);

    dependencyGraph.appendChild(
        createElement("h3", "", `Dependencies (${edges.length})`)
    );

    if (!edges.length) {
        dependencyGraph.appendChild(
            createElement(
                "p",
                "empty-result",
                "No dependency relationships were identified by the current matching rules."
            )
        );
    } else {
        const edgeContainer = createElement("div", "dependency-edges");
        const nodeLookup = new Map(nodes.map(node => [node.id, node.label]));

        edges.forEach(edge => {
            const card = createElement("article", "dependency-edge");

            card.appendChild(createElement(
                "p",
                "",
                `${nodeLookup.get(edge.source) || "Unknown requirement"} → ${nodeLookup.get(edge.target) || "Unknown requirement"}`
            ));

            card.appendChild(
                createElement("small", "", edge.reason || "Related requirements.")
            );

            edgeContainer.appendChild(card);
        });

        dependencyGraph.appendChild(edgeContainer);
    }

    dependencyRequirement.replaceChildren();

    const placeholder = createElement("option", "", "Select a requirement");
    placeholder.value = "";
    dependencyRequirement.appendChild(placeholder);

    nodes.forEach(node => {
        const option = createElement("option", "", node.label);
        option.value = node.id;
        dependencyRequirement.appendChild(option);
    });

    impactPanel.hidden = false;
}

async function handleDependencyGraph() {
    if (!currentAnalysis) {
        dependencyStatus.textContent = "Please analyze a project request first.";
        return;
    }

    loadDependencyBtn.disabled = true;
    loadDependencyBtn.textContent = "Generating Graph...";
    dependencyStatus.textContent = "Finding relationships between project requirements...";

    impactPanel.hidden = true;
    riskSummary.hidden = true;

    try {
        const response = await getDependencyGraph(currentAnalysis);

        if (!response.graph) {
            throw new Error("The backend did not return a dependency graph.");
        }

        displayDependencyGraph(response.graph);

        dependencyStatus.textContent =
            `Graph generated: ${response.graph.requirement_count} requirements and ${response.graph.dependency_count} dependencies.`;

    } catch (error) {
        console.error("Dependency graph error:", error);
        dependencyStatus.textContent = error.message || "Unable to generate dependency graph.";

    } finally {
        loadDependencyBtn.disabled = false;
        loadDependencyBtn.textContent = "Generate Dependency Graph";
    }
}

function displayImpactResults(data) {
    impactResults.replaceChildren();

    const changed = data.changed_requirement || {};
    const changedCard = createElement("article", "result-item");

    changedCard.appendChild(
        createElement("h3", "", "Requirement Status Changed (Simulation)")
    );

    changedCard.appendChild(
        createElement("p", "", changed.label || "Selected requirement")
    );

    changedCard.appendChild(
        createElement("small", "", `Previous status: ${changed.old_status || "Unknown"}`)
    );

    changedCard.appendChild(
        createElement("small", "", `Simulated status: ${changed.new_status || "Unknown"}`)
    );

    impactResults.appendChild(changedCard);

    const affected = Array.isArray(data.affected_requirements)
        ? data.affected_requirements
        : [];

    impactResults.appendChild(
        createElement("h3", "", `Affected Requirements (${affected.length})`)
    );

    if (!affected.length) {
        impactResults.appendChild(
            createElement(
                "p",
                "empty-result",
                "No directly connected requirements were found by the current dependency rules."
            )
        );
    } else {
        affected.forEach(item => {
            const card = createElement("article", "result-item");
            card.appendChild(createElement("p", "", item.label));
            card.appendChild(createElement("small", "", item.reason || "Connected dependency."));
            impactResults.appendChild(card);
        });
    }
}

function displayRiskSummary(summary) {
    riskSummaryContent.replaceChildren();

    [
        ["High", summary.high || 0],
        ["Medium", summary.med || 0],
        ["Low", summary.low || 0]
    ].forEach(([level, count]) => {
        const item = createElement("div", "result-item");
        item.appendChild(
            createElement("p", "", `${level} risk missing requirements: ${count}`)
        );
        riskSummaryContent.appendChild(item);
    });

    riskSummary.hidden = false;
}

async function handleImpactSimulation() {
    if (!currentAnalysis) {
        dependencyStatus.textContent = "Please analyze a project request first.";
        return;
    }

    const requirementId = dependencyRequirement.value;
    const newStatus = dependencyNewStatus.value;

    if (!requirementId) {
        showEmptyMessage(
            impactResults,
            "Please select a requirement before simulating its impact."
        );
        return;
    }

    simulateImpactBtn.disabled = true;
    simulateImpactBtn.textContent = "Simulating...";

    impactResults.replaceChildren();
    riskSummary.hidden = true;

    try {
        const response = await simulateDependencyImpact(
            currentAnalysis,
            requirementId,
            newStatus
        );

        displayImpactResults(response);

        if (response.risk_summary) {
            displayRiskSummary(response.risk_summary);
        }

        if (response.graph) {
            displayDependencyGraph(response.graph);
            dependencyRequirement.value = requirementId;
        }

        dependencyStatus.textContent =
            "Impact simulation completed. Your original analysis has not been changed.";

    } catch (error) {
        console.error("Impact simulation error:", error);
        showEmptyMessage(
            impactResults,
            error.message || "Unable to simulate requirement impact."
        );

    } finally {
        simulateImpactBtn.disabled = false;
        simulateImpactBtn.textContent = "Simulate Impact";
    }
}


// ==========================================
// DISPLAY ANALYSIS
// ==========================================

function displayAnalysis(data) {
    const analysis = data.analysis;

    if (!analysis || typeof analysis !== "object") {
        throw new Error("The backend returned an invalid analysis.");
    }

    const normalizedAnalysis = {
        confirmed: Array.isArray(analysis.confirmed) ? analysis.confirmed : [],
        unclear: Array.isArray(analysis.unclear) ? analysis.unclear : [],
        missing: Array.isArray(analysis.missing) ? analysis.missing : [],
        excluded: Array.isArray(analysis.excluded) ? analysis.excluded : [],
        definition_of_done: Array.isArray(analysis.definition_of_done)
            ? analysis.definition_of_done : [],
        questions: Array.isArray(analysis.questions) ? analysis.questions : []
    };

    currentAnalysis = normalizedAnalysis;
    resetDependencyAnalysis();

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
// PROJECT ANALYSIS
// ==========================================

async function handleAnalysis() {
    const projectRequest = requestInput.value.trim();

    if (!projectRequest) {
        statusMessage.textContent = "Please enter your project description first.";
        requestInput.focus();
        return;
    }

    analyzeButton.disabled = true;
    analyzeButton.querySelector("span").textContent = "Analyzing...";
    statusMessage.textContent = "Connecting to BriefReady AI. Please wait...";

    copyStatus.textContent = "";
    copyStatus.classList.remove("is-visible", "copy-status-error");
    resultsSection.hidden = true;

    try {
        const maskedRequest = maskSensitiveInfo(projectRequest);
        const response = await analyzeProjectRequest(maskedRequest);

        if (!response || !response.analysis) {
            throw new Error("The backend returned an invalid analysis.");
        }

        displayAnalysis(response);
        statusMessage.textContent = "Analysis completed successfully!";

    } catch (error) {
        statusMessage.textContent = error.message || "Something went wrong. Please try again.";
        console.error("BriefReady error:", error);

    } finally {
        analyzeButton.disabled = false;
        analyzeButton.querySelector("span").textContent = "Analyze Request";
    }
}


// ==========================================
// MULTI-DOCUMENT ANALYSIS
// ==========================================

function displayMultiDocumentResults(data) {
    documentResults.replaceChildren();

    documentResults.appendChild(
        createElement("h2", "", `Analysis of ${data.document_count} Documents`)
    );

    (data.documents || []).forEach(documentResult => {
        const card = createElement("article", "result-card");
        card.appendChild(createElement("h3", "", documentResult.filename));

        const analysis = documentResult.analysis || {};

        const groups = [
            { title: "Confirmed Requirements", items: analysis.confirmed || [], field: "item" },
            { title: "Unclear Requirements", items: analysis.unclear || [], field: "item" },
            { title: "Missing Information", items: analysis.missing || [], field: "field" },
            { title: "Excluded Items", items: analysis.excluded || [], field: "item" }
        ];

        groups.forEach(group => {
            const section = createElement("div", "result-item");
            section.appendChild(createElement("h4", "", group.title));

            if (!group.items.length) {
                section.appendChild(createElement("p", "", "None identified."));
            }

            group.items.forEach(item => {
                section.appendChild(
                    createElement("p", "", item[group.field] || "Not available")
                );

                if (item.source_quote) {
                    section.appendChild(
                        createElement("small", "", `Evidence: "${item.source_quote}"`)
                    );
                }
            });

            card.appendChild(section);
        });

        documentResults.appendChild(card);
    });

    const conflicts = data.cross_document_conflicts || [];
    const conflictCard = createElement("article", "result-card");

    conflictCard.appendChild(
        createElement("h3", "", "Cross-Document Conflicts")
    );

    if (!conflicts.length) {
        conflictCard.appendChild(
            createElement(
                "p",
                "",
                "No potential conflicts were detected by the current comparison rules."
            )
        );
    } else {
        conflicts.forEach(conflict => {
            const item = createElement("div", "result-item");

            item.appendChild(createElement("p", "", conflict.message));
            item.appendChild(createElement("small", "", `Document 1: ${conflict.document_1}`));
            item.appendChild(createElement("p", "", `Evidence: "${conflict.evidence_1}"`));
            item.appendChild(createElement("small", "", `Document 2: ${conflict.document_2}`));
            item.appendChild(createElement("p", "", `Evidence: "${conflict.evidence_2}"`));
            item.appendChild(createElement(
                "small",
                "",
                `Severity: ${conflict.severity} | Status: ${conflict.status}`
            ));

            conflictCard.appendChild(item);
        });
    }

    documentResults.appendChild(conflictCard);
    documentResults.hidden = false;

    documentResults.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

let selectedDocumentFiles = [];

documentUpload.addEventListener("change", () => {
    const newlySelectedFiles = Array.from(documentUpload.files);
    documentUpload.value = "";

    newlySelectedFiles.forEach(file => {
        const alreadyExists = selectedDocumentFiles.some(existing =>
            existing.name === file.name &&
            existing.size === file.size &&
            existing.lastModified === file.lastModified
        );

        if (alreadyExists) {
            documentStatus.textContent = `${file.name} is already selected.`;
            return;
        }

        if (selectedDocumentFiles.length >= 5) {
            documentStatus.textContent = "Maximum 5 documents allowed.";
            return;
        }

        selectedDocumentFiles.push(file);
    });

    selectedDocuments.replaceChildren();

    selectedDocumentFiles.forEach((file, index) => {
        selectedDocuments.appendChild(
            createElement(
                "p",
                "",
                `${index + 1}. ${file.name} (${(file.size / 1024).toFixed(1)} KB)`
            )
        );
    });

    documentCount.textContent = `${selectedDocumentFiles.length} / 5 documents`;

    documentStatus.textContent = selectedDocumentFiles.length >= 2
        ? "Documents ready for comparison."
        : "Select at least one more document.";

    documentResults.hidden = true;
});

async function handleDocumentAnalysis() {
    const files = selectedDocumentFiles;

    if (files.length < 2 || files.length > 5) {
        documentStatus.textContent = "Please select between 2 and 5 documents.";
        return;
    }

    analyzeDocumentsBtn.disabled = true;
    analyzeDocumentsBtn.querySelector("span").textContent = "Analyzing Documents...";
    documentStatus.textContent =
        "Extracting and comparing document requirements. This may take a few minutes.";

    documentResults.hidden = true;

    try {
        const response = await analyzeMultipleDocuments(files);
        displayMultiDocumentResults(response);
        documentStatus.textContent = "Document analysis completed successfully.";

    } catch (error) {
        console.error("Multi-document analysis error:", error);
        documentStatus.textContent =
            error.message || "Document analysis failed. Please try again.";

    } finally {
        analyzeDocumentsBtn.disabled = false;
        analyzeDocumentsBtn.querySelector("span").textContent = "Compare Documents";
    }
}


// ==========================================
// FEATURE 3 - CLIENT REVIEW & APPROVAL
// ==========================================

const createReviewBtn = document.getElementById("createReviewBtn");
const existingReviewIdInput = document.getElementById("existingReviewId");
const loadExistingReviewBtn = document.getElementById("loadExistingReviewBtn");

const reviewStatus = document.getElementById("reviewStatus");
const reviewWorkspace = document.getElementById("reviewWorkspace");
const reviewIdDisplay = document.getElementById("reviewIdDisplay");
const reviewVersionDisplay = document.getElementById("reviewVersionDisplay");
const reviewRequirements = document.getElementById("reviewRequirements");

const reviewRequirementSelect = document.getElementById("reviewRequirementSelect");
const reviewCommentInput = document.getElementById("reviewCommentInput");
const addReviewCommentBtn = document.getElementById("addReviewCommentBtn");

const reviewChangeNote = document.getElementById("reviewChangeNote");
const saveReviewVersionBtn = document.getElementById("saveReviewVersionBtn");
const reviewVersions = document.getElementById("reviewVersions");

const compareFromVersion = document.getElementById("compareFromVersion");
const compareToVersion = document.getElementById("compareToVersion");
const compareReviewVersionsBtn = document.getElementById("compareReviewVersionsBtn");
const reviewVersionComparison = document.getElementById("reviewVersionComparison");

console.log("BriefReady Review Elements:", {
    createReviewBtn,
    existingReviewIdInput,
    loadExistingReviewBtn,
    reviewStatus,
    reviewWorkspace,
    reviewIdDisplay,
    reviewVersionDisplay,
    reviewRequirements,
    reviewRequirementSelect,
    reviewCommentInput,
    reviewChangeNote,
    briefEditor
});

let currentReviewId = null;
let currentReviewRequirements = [];
let currentReviewVersions = [];

function getReviewRequirementId(item) {
    return item.requirement_id || item.id || "";
}

function getReviewRequirementText(item) {
    return (
        item.label ||
        item.requirement ||
        item.text ||
        item.item ||
        item.field ||
        "Unnamed requirement"
    );
}

function showReviewMessage(message) {
    reviewStatus.textContent = message;
}


// ------------------------------------------
// CREATE REVIEW SESSION
// ------------------------------------------

async function handleCreateReview() {
    if (!currentAnalysis) {
        showReviewMessage("Please analyze a project request first.");
        return;
    }

    createReviewBtn.disabled = true;
    createReviewBtn.textContent = "Creating Review...";

    showReviewMessage("Creating your client review session...");

    try {
        const response = await createReviewSession(
            maskSensitiveInfo(requestInput.value.trim()),
            currentAnalysis,
            briefEditor.value
        );

        if (!response || !response.review_id) {
            throw new Error("The backend did not return a review ID.");
        }

        currentReviewId = response.review_id;
        reviewIdDisplay.textContent = currentReviewId;
        existingReviewIdInput.value = currentReviewId;
        reviewWorkspace.hidden = false;

        await refreshReviewSession();

        showReviewMessage("Client review session created successfully.");

        reviewWorkspace.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (error) {
        console.error("Create review error:", error);
        showReviewMessage(error.message || "Unable to create the review session.");

    } finally {
        createReviewBtn.disabled = false;
        createReviewBtn.textContent = "Create Client Review";
    }
}


// ------------------------------------------
// LOAD EXISTING REVIEW SESSION
// ------------------------------------------

async function handleLoadExistingReview() {
    const reviewId = existingReviewIdInput.value.trim();

    if (!reviewId) {
        showReviewMessage("Please enter a Review ID.");
        existingReviewIdInput.focus();
        return;
    }

    loadExistingReviewBtn.disabled = true;
    loadExistingReviewBtn.textContent = "Loading Review...";

    showReviewMessage("Loading existing review...");

    try {
        // Verify the review before changing the active session.
        const response = await getReviewSession(reviewId);

        if (!response || response.success === false) {
            throw new Error("Unable to load this review session.");
        }

        currentReviewId = reviewId;
        reviewIdDisplay.textContent = reviewId;
        reviewWorkspace.hidden = false;

        await refreshReviewSession();

        // The GET session endpoint does not contain the saved brief.
        // Load the latest brief from the version history endpoint.
        const versionsResponse = await getBriefVersions(reviewId);

        const versions = Array.isArray(versionsResponse.versions)
            ? versionsResponse.versions
            : [];

        if (versions.length) {
            const latestVersion = versions.reduce((latest, version) =>
                Number(version.version_number) > Number(latest.version_number)
                    ? version
                    : latest
            );

            if (typeof latestVersion.brief === "string") {
                briefEditor.value = latestVersion.brief;
            }
        }

        existingReviewIdInput.value = reviewId;

        showReviewMessage("Existing review loaded successfully.");

        reviewWorkspace.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (error) {
        console.error("Load review error:", error);

        showReviewMessage(
            error.message || "Unable to load the review session."
        );

    } finally {
        loadExistingReviewBtn.disabled = false;
        loadExistingReviewBtn.textContent = "Load Existing Review";
    }
}


// ------------------------------------------
// REFRESH REVIEW SESSION
// ------------------------------------------

async function refreshReviewSession() {
    if (!currentReviewId) return;

    const response = await getReviewSession(currentReviewId);
    const review = response.review || response;

    currentReviewRequirements = Array.isArray(response.requirements)
        ? response.requirements
        : Array.isArray(review.requirements)
            ? review.requirements
            : [];

    renderReviewRequirements(
        currentReviewRequirements,
        response.comments || review.comments || []
    );

    const versionNumber =
        review.current_version ||
        response.current_version ||
        1;

    reviewVersionDisplay.textContent = `Current version: ${versionNumber}`;

    await refreshReviewVersions();
}


// ------------------------------------------
// DISPLAY REQUIREMENTS AND COMMENTS
// ------------------------------------------

function renderReviewRequirements(requirements, allComments = []) {
    reviewRequirements.replaceChildren();
    reviewRequirementSelect.replaceChildren();

    const placeholder = createElement("option", "", "Select a requirement");
    placeholder.value = "";
    reviewRequirementSelect.appendChild(placeholder);

    if (!requirements.length) {
        showEmptyMessage(
            reviewRequirements,
            "No requirements were found in this review."
        );
        return;
    }

    requirements.forEach(item => {
        const requirementId = getReviewRequirementId(item);
        const requirementText = getReviewRequirementText(item);

        if (!requirementId) return;

        const card = createElement("article", "result-item");

        card.appendChild(createElement("h4", "", requirementText));
        card.appendChild(createElement(
            "small",
            "",
            `Category: ${item.category || "Not specified"}`
        ));

        const decision = item.decision || "pending";

        card.appendChild(createElement(
            "small",
            "",
            `Decision: ${decision.toUpperCase()}`
        ));

        const controls = createElement("div", "editor-actions");

        ["approved", "rejected", "pending"].forEach(value => {
            const button = createElement(
                "button",
                value === decision ? "primary-button" : "secondary-button",
                value.charAt(0).toUpperCase() + value.slice(1)
            );

            button.type = "button";
            button.dataset.reviewAction = "decision";
            button.dataset.requirementId = requirementId;
            button.dataset.decision = value;

            controls.appendChild(button);
        });

        card.appendChild(controls);

        const itemComments = [
            ...(Array.isArray(item.comments) ? item.comments : []),
            ...allComments.filter(comment =>
                (comment.requirement_id || comment.requirementId) === requirementId
            )
        ];

        const uniqueComments = Array.from(
            new Map(
                itemComments.map(comment => [
                    String(comment.comment || comment.text || "")
                        .trim()
                        .replace(/\\s+/g, " ")
                        .toLowerCase(),
                    comment
                ])
            ).values()
        );

        if (uniqueComments.length) {
            card.appendChild(createElement("h4", "", "Client Comments"));

            uniqueComments.forEach(comment => {
                card.appendChild(createElement(
                    "p",
                    "",
                    comment.comment || comment.text || ""
                ));
            });
        }

        reviewRequirements.appendChild(card);

        const option = createElement("option", "", requirementText);
        option.value = requirementId;
        reviewRequirementSelect.appendChild(option);
    });
}


// ------------------------------------------
// APPROVE / REJECT INDIVIDUAL REQUIREMENT
// ------------------------------------------

reviewRequirements.addEventListener("click", async event => {
    const button = event.target.closest(
        'button[data-review-action="decision"]'
    );

    if (!button || !currentReviewId) return;

    const requirementId = button.dataset.requirementId;
    const decision = button.dataset.decision;

    button.disabled = true;
    showReviewMessage(`Updating requirement decision to ${decision}...`);

    try {
        await updateRequirementDecision(
            currentReviewId,
            requirementId,
            decision
        );

        await refreshReviewSession();

        showReviewMessage(`Requirement successfully marked as ${decision}.`);

    } catch (error) {
        console.error("Requirement decision error:", error);
        showReviewMessage(error.message || "Unable to update the requirement decision.");

    } finally {
        button.disabled = false;
    }
});


// ------------------------------------------
// ADD CLIENT COMMENT
// ------------------------------------------

async function handleAddReviewComment() {
    if (!currentReviewId) {
        showReviewMessage("Load or create a review session first.");
        return;
    }

    const requirementId = reviewRequirementSelect.value;
    const comment = reviewCommentInput.value.trim();

    if (!requirementId) {
        showReviewMessage("Please select a requirement.");
        return;
    }

    if (!comment) {
        showReviewMessage("Please enter a comment.");
        reviewCommentInput.focus();
        return;
    }

    addReviewCommentBtn.disabled = true;
    addReviewCommentBtn.textContent = "Adding Comment...";

    try {
        await addRequirementComment(currentReviewId, requirementId, comment);

        reviewCommentInput.value = "";
        await refreshReviewSession();

        showReviewMessage("Client comment added successfully.");

    } catch (error) {
        console.error("Add comment error:", error);
        showReviewMessage(error.message || "Unable to add the comment.");

    } finally {
        addReviewCommentBtn.disabled = false;
        addReviewCommentBtn.textContent = "Add Comment";
    }
}


// ------------------------------------------
// SAVE NEW BRIEF VERSION
// ------------------------------------------

async function handleSaveReviewVersion() {
    if (!currentReviewId) {
        showReviewMessage("Load or create a review session first.");
        return;
    }

    const brief = briefEditor.value.trim();
    console.log("Brief being saved:", brief);
console.log(
    "Contains order history:",
    brief.includes("Students can view their order history")
);

    if (!brief) {
        showReviewMessage("The project brief cannot be empty.");
        return;
    }

    saveReviewVersionBtn.disabled = true;
    saveReviewVersionBtn.textContent = "Saving Version...";

    try {
        const response = await saveBriefVersion(
            currentReviewId,
            brief,
            reviewChangeNote.value.trim()
        );

        reviewChangeNote.value = "";

        await refreshReviewSession();

        showReviewMessage(
            `Version ${response.version_number || "new"} saved successfully.`
        );

    } catch (error) {
        console.error("Save version error:", error);
        showReviewMessage(error.message || "Unable to save the new version.");

    } finally {
        saveReviewVersionBtn.disabled = false;
        saveReviewVersionBtn.textContent = "Save New Version";
    }
}


// ------------------------------------------
// GET AND DISPLAY VERSION HISTORY
// ------------------------------------------

async function refreshReviewVersions() {
    const response = await getBriefVersions(currentReviewId);

    currentReviewVersions = Array.isArray(response.versions)
        ? [...response.versions].sort(
            (a, b) => Number(a.version_number) - Number(b.version_number)
        )
        : [];

    renderReviewVersions();
}

function renderReviewVersions() {
    reviewVersions.replaceChildren();
    compareFromVersion.replaceChildren();
    compareToVersion.replaceChildren();

    const fromPlaceholder = createElement("option", "", "Select version");
    const toPlaceholder = createElement("option", "", "Select version");

    fromPlaceholder.value = "";
    toPlaceholder.value = "";

    compareFromVersion.appendChild(fromPlaceholder);
    compareToVersion.appendChild(toPlaceholder);

    if (!currentReviewVersions.length) {
        showEmptyMessage(reviewVersions, "No saved versions found.");
        return;
    }

    currentReviewVersions.forEach(version => {
        const number = version.version_number;
        const card = createElement("article", "result-item");

        card.appendChild(createElement("h4", "", `Version ${number}`));
        card.appendChild(createElement(
            "p",
            "",
            version.change_note || "No change note provided."
        ));

        if (version.created_at) {
            card.appendChild(createElement("small", "", version.created_at));
        }

        reviewVersions.appendChild(card);

        const fromOption = createElement("option", "", `Version ${number}`);
        fromOption.value = number;
        compareFromVersion.appendChild(fromOption);

        const toOption = createElement("option", "", `Version ${number}`);
        toOption.value = number;
        compareToVersion.appendChild(toOption);
    });

    // Default comparison: earliest version to latest version.
    if (currentReviewVersions.length >= 2) {
        compareFromVersion.value =
            currentReviewVersions[0].version_number;

        compareToVersion.value =
            currentReviewVersions[currentReviewVersions.length - 1].version_number;
    }
}


// ------------------------------------------
// COMPARE TWO BRIEF VERSIONS
// ------------------------------------------

async function handleCompareReviewVersions() {
    if (!currentReviewId) {
        showReviewMessage("Load or create a review session first.");
        return;
    }

    const fromVersion = Number(compareFromVersion.value);
    const toVersion = Number(compareToVersion.value);

    if (!fromVersion || !toVersion) {
        showReviewMessage("Please select both versions.");
        return;
    }

    if (fromVersion === toVersion) {
        showReviewMessage("Please select two different versions.");
        return;
    }

    compareReviewVersionsBtn.disabled = true;
    compareReviewVersionsBtn.textContent = "Comparing...";
    reviewVersionComparison.replaceChildren();

    try {
        const response = await compareBriefVersions(
            currentReviewId,
            fromVersion,
            toVersion
        );

        reviewVersionComparison.appendChild(
            createElement(
                "h4",
                "",
                `Changes: Version ${fromVersion} → Version ${toVersion}`
            )
        );

        const changes = Array.isArray(response.changes)
            ? response.changes
            : [];

        const decisionChanges = Array.isArray(response.decision_changes)
            ? response.decision_changes
            : [];

        if (!changes.length && !decisionChanges.length) {
            showEmptyMessage(
                reviewVersionComparison,
                "No differences were found between these versions."
            );
        } else {
            changes.forEach(change => {
                const card = createElement("article", "result-item");

                card.appendChild(createElement(
                    "h4",
                    "",
                    `Brief change: ${change.type || "modified"}`
                ));

                (change.old || []).forEach(line => {
                    card.appendChild(createElement("p", "", `Previous: ${line}`));
                });

                (change.new || []).forEach(line => {
                    card.appendChild(createElement("p", "", `Updated: ${line}`));
                });

                reviewVersionComparison.appendChild(card);
            });

            decisionChanges.forEach(change => {
                const card = createElement("article", "result-item");
                card.appendChild(createElement("h4", "", `Decision changed: ${change.requirement_id}`));
                card.appendChild(createElement("p", "", `Previous: ${(change.old || "").toUpperCase()}`));
                card.appendChild(createElement("p", "", `Updated: ${(change.new || "").toUpperCase()}`));
                reviewVersionComparison.appendChild(card);
            });
        }

        showReviewMessage("Version comparison completed.");

    } catch (error) {
        console.error("Version comparison error:", error);
        showReviewMessage(error.message || "Unable to compare the selected versions.");

    } finally {
        compareReviewVersionsBtn.disabled = false;
        compareReviewVersionsBtn.textContent = "Compare Selected Versions";
    }
}


// ==========================================
// EVENT LISTENERS
// ==========================================

analyzeButton.addEventListener("click", handleAnalysis);

messagePreset.addEventListener("change", updateMessageDraft);
questionsEditor.addEventListener("input", updateMessageDraft);

copyBriefBtn.addEventListener("click", () => {
    copyText(briefEditor.value, "Project brief copied successfully.");
});

copyQuestionsBtn.addEventListener("click", () => {
    copyText(questionsEditor.value, "Clarification questions copied successfully.");
});

copyMessageBtn.addEventListener("click", () => {
    copyText(messageDraft.value, "Client message copied successfully.");
});

analyzeDocumentsBtn.addEventListener("click", handleDocumentAnalysis);

loadDependencyBtn.addEventListener("click", handleDependencyGraph);
simulateImpactBtn.addEventListener("click", handleImpactSimulation);

createReviewBtn.addEventListener("click", handleCreateReview);
loadExistingReviewBtn.addEventListener("click", handleLoadExistingReview);
addReviewCommentBtn.addEventListener("click", handleAddReviewComment);
saveReviewVersionBtn.addEventListener("click", handleSaveReviewVersion);
compareReviewVersionsBtn.addEventListener("click", handleCompareReviewVersions);
