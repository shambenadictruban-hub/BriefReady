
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

// Multi-document analysis controls
const documentUpload = document.getElementById("documentUpload");
const selectedDocuments = document.getElementById("selectedDocuments");
const documentCount = document.getElementById("documentCount");
const analyzeDocumentsBtn = document.getElementById("analyzeDocumentsBtn");
const documentStatus = document.getElementById("documentStatus");
const documentResults = document.getElementById("documentResults");

// Dependency and impact controls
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

// Store the latest project analysis for dependency analysis.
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
// RESET DEPENDENCY ANALYSIS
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

    dependencyRequirement.appendChild(
        createElement(
            "option",
            "",
            "Select a requirement"
        )
    );

    dependencyRequirement.firstElementChild.value = "";
}


// ==========================================
// DISPLAY DEPENDENCY GRAPH
// ==========================================

function displayDependencyGraph(graph) {
    dependencyGraph.replaceChildren();

    const nodes = Array.isArray(graph.nodes)
        ? graph.nodes
        : [];

    const edges = Array.isArray(graph.edges)
        ? graph.edges
        : [];

    if (!nodes.length) {
        showEmptyMessage(
            dependencyGraph,
            "No requirements were available to build a dependency graph."
        );

        impactPanel.hidden = true;
        return;
    }

    const nodeHeading = createElement(
        "h3",
        "",
        `Requirements (${nodes.length})`
    );

    dependencyGraph.appendChild(nodeHeading);

    const nodeContainer = createElement(
        "div",
        "dependency-nodes"
    );

    nodes.forEach(node => {
        const card = createElement(
            "article",
            "dependency-node"
        );

        card.appendChild(
            createElement("p", "", node.label)
        );

        card.appendChild(
            createElement(
                "small",
                "",
                `Category: ${node.category || "Not specified"}`
            )
        );

        card.appendChild(
            createElement(
                "small",
                "",
                `Status: ${node.status || "Not specified"}`
            )
        );

        card.appendChild(
            createElement(
                "small",
                "",
                `Risk: ${(node.risk || "med").toUpperCase()}`
            )
        );

        nodeContainer.appendChild(card);
    });

    dependencyGraph.appendChild(nodeContainer);

    const edgeHeading = createElement(
        "h3",
        "",
        `Dependencies (${edges.length})`
    );

    dependencyGraph.appendChild(edgeHeading);

    if (!edges.length) {
        dependencyGraph.appendChild(
            createElement(
                "p",
                "empty-result",
                "No dependency relationships were identified by the current matching rules."
            )
        );
    } else {
        const edgeContainer = createElement(
            "div",
            "dependency-edges"
        );

        const nodeLookup = new Map(
            nodes.map(node => [node.id, node.label])
        );

        edges.forEach(edge => {
            const edgeCard = createElement(
                "article",
                "dependency-edge"
            );

            const sourceLabel =
                nodeLookup.get(edge.source) || "Unknown requirement";

            const targetLabel =
                nodeLookup.get(edge.target) || "Unknown requirement";

            edgeCard.appendChild(
                createElement(
                    "p",
                    "",
                    `${sourceLabel} → ${targetLabel}`
                )
            );

            edgeCard.appendChild(
                createElement(
                    "small",
                    "",
                    edge.reason || "Related requirements."
                )
            );

            edgeContainer.appendChild(edgeCard);
        });

        dependencyGraph.appendChild(edgeContainer);
    }

    // Populate requirement selector.
    dependencyRequirement.replaceChildren();

    const placeholder = createElement(
        "option",
        "",
        "Select a requirement"
    );

    placeholder.value = "";
    dependencyRequirement.appendChild(placeholder);

    nodes.forEach(node => {
        const option = createElement(
            "option",
            "",
            node.label
        );

        option.value = node.id;
        dependencyRequirement.appendChild(option);
    });

    impactPanel.hidden = false;
}


// ==========================================
// GENERATE DEPENDENCY GRAPH
// ==========================================

async function handleDependencyGraph() {
    if (!currentAnalysis) {
        dependencyStatus.textContent =
            "Please analyze a project request first.";
        return;
    }

    loadDependencyBtn.disabled = true;
    loadDependencyBtn.textContent = "Generating Graph...";

    dependencyStatus.textContent =
        "Finding relationships between project requirements...";

    impactPanel.hidden = true;
    riskSummary.hidden = true;

    try {
        const response = await getDependencyGraph(currentAnalysis);

        if (!response.graph) {
            throw new Error(
                "The backend did not return a dependency graph."
            );
        }

        displayDependencyGraph(response.graph);

        dependencyStatus.textContent =
            `Graph generated: ${response.graph.requirement_count} requirements and ${response.graph.dependency_count} dependencies.`;

    } catch (error) {
        console.error("Dependency graph error:", error);

        dependencyStatus.textContent =
            error.message || "Unable to generate dependency graph.";

    } finally {
        loadDependencyBtn.disabled = false;
        loadDependencyBtn.textContent = "Generate Dependency Graph";
    }
}


// ==========================================
// DISPLAY IMPACT RESULTS
// ==========================================

function displayImpactResults(data) {
    impactResults.replaceChildren();

    const changed = data.changed_requirement || {};

    const changedCard = createElement(
        "article",
        "result-item"
    );

    changedCard.appendChild(
        createElement(
            "h3",
            "",
            "Requirement Status Changed (Simulation)"
        )
    );

    changedCard.appendChild(
        createElement(
            "p",
            "",
            changed.label || "Selected requirement"
        )
    );

    changedCard.appendChild(
        createElement(
            "small",
            "",
            `Previous status: ${changed.old_status || "Unknown"}`
        )
    );

    changedCard.appendChild(
        createElement(
            "small",
            "",
            `Simulated status: ${changed.new_status || "Unknown"}`
        )
    );

    impactResults.appendChild(changedCard);

    const affected = Array.isArray(data.affected_requirements)
        ? data.affected_requirements
        : [];

    impactResults.appendChild(
        createElement(
            "h3",
            "",
            `Affected Requirements (${affected.length})`
        )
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
            const card = createElement(
                "article",
                "result-item"
            );

            card.appendChild(
                createElement("p", "", item.label)
            );

            card.appendChild(
                createElement(
                    "small",
                    "",
                    item.reason || "Connected dependency."
                )
            );

            impactResults.appendChild(card);
        });
    }
}


// ==========================================
// DISPLAY SIMULATED RISK SUMMARY
// ==========================================

function displayRiskSummary(summary) {
    riskSummaryContent.replaceChildren();

    const riskLevels = [
        ["High", summary.high || 0],
        ["Medium", summary.med || 0],
        ["Low", summary.low || 0]
    ];

    riskLevels.forEach(([level, count]) => {
        const item = createElement(
            "div",
            "result-item"
        );

        item.appendChild(
            createElement(
                "p",
                "",
                `${level} risk missing requirements: ${count}`
            )
        );

        riskSummaryContent.appendChild(item);
    });

    riskSummary.hidden = false;
}


// ==========================================
// SIMULATE REQUIREMENT IMPACT
// ==========================================

async function handleImpactSimulation() {
    if (!currentAnalysis) {
        dependencyStatus.textContent =
            "Please analyze a project request first.";
        return;
    }

    const requirementId = dependencyRequirement.value;
    const newStatus = dependencyNewStatus.value;

    if (!requirementId) {
        impactResults.replaceChildren();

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

        // Display the graph with the simulated status.
        if (response.graph) {
            displayDependencyGraph(response.graph);

            // Keep the selected requirement available.
            dependencyRequirement.value = requirementId;
        }

        dependencyStatus.textContent =
            "Impact simulation completed. Your original analysis has not been changed.";

    } catch (error) {
        console.error("Impact simulation error:", error);

        impactResults.replaceChildren();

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

    // Save the latest analysis for Feature 2.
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
// MULTI-DOCUMENT ANALYSIS DISPLAY
// ==========================================

function displayMultiDocumentResults(data) {
    documentResults.replaceChildren();

    const heading = createElement(
        "h2",
        "",
        `Analysis of ${data.document_count} Documents`
    );

    documentResults.appendChild(heading);

    (data.documents || []).forEach(documentResult => {
        const card = createElement("article", "result-card");

        card.appendChild(
            createElement("h3", "", documentResult.filename)
        );

        const analysis = documentResult.analysis || {};

        const groups = [
            {
                title: "Confirmed Requirements",
                items: analysis.confirmed || [],
                field: "item"
            },
            {
                title: "Unclear Requirements",
                items: analysis.unclear || [],
                field: "item"
            },
            {
                title: "Missing Information",
                items: analysis.missing || [],
                field: "field"
            },
            {
                title: "Excluded Items",
                items: analysis.excluded || [],
                field: "item"
            }
        ];

        groups.forEach(group => {
            const section = createElement("div", "result-item");

            section.appendChild(
                createElement("h4", "", group.title)
            );

            if (!group.items.length) {
                section.appendChild(
                    createElement("p", "", "None identified.")
                );
            }

            group.items.forEach(item => {
                section.appendChild(
                    createElement(
                        "p",
                        "",
                        item[group.field] || "Not available"
                    )
                );

                if (item.source_quote) {
                    section.appendChild(
                        createElement(
                            "small",
                            "",
                            `Evidence: "${item.source_quote}"`
                        )
                    );
                }
            });

            card.appendChild(section);
        });

        documentResults.appendChild(card);
    });

    // Display potential cross-document conflicts.
    const conflicts = data.cross_document_conflicts || [];

    const conflictCard = createElement(
        "article",
        "result-card"
    );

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

            item.appendChild(
                createElement("p", "", conflict.message)
            );

            item.appendChild(
                createElement(
                    "small",
                    "",
                    `Document 1: ${conflict.document_1}`
                )
            );

            item.appendChild(
                createElement(
                    "p",
                    "",
                    `Evidence: "${conflict.evidence_1}"`
                )
            );

            item.appendChild(
                createElement(
                    "small",
                    "",
                    `Document 2: ${conflict.document_2}`
                )
            );

            item.appendChild(
                createElement(
                    "p",
                    "",
                    `Evidence: "${conflict.evidence_2}"`
                )
            );

            item.appendChild(
                createElement(
                    "small",
                    "",
                    `Severity: ${conflict.severity} | Status: ${conflict.status}`
                )
            );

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


// ==========================================
// HANDLE DOCUMENT SELECTION
// ==========================================

let selectedDocumentFiles = [];

documentUpload.addEventListener("change", () => {
    const newlySelectedFiles = Array.from(documentUpload.files);

    documentUpload.value = "";

    newlySelectedFiles.forEach(file => {
        const alreadyExists = selectedDocumentFiles.some(
            existing =>
                existing.name === file.name &&
                existing.size === file.size &&
                existing.lastModified === file.lastModified
        );

        if (alreadyExists) {
            documentStatus.textContent =
                `${file.name} is already selected.`;
            return;
        }

        if (selectedDocumentFiles.length >= 5) {
            documentStatus.textContent =
                "Maximum 5 documents allowed.";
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

    documentCount.textContent =
        `${selectedDocumentFiles.length} / 5 documents`;

    if (selectedDocumentFiles.length >= 2) {
        documentStatus.textContent =
            "Documents ready for comparison.";
    } else {
        documentStatus.textContent =
            "Select at least one more document.";
    }

    documentResults.hidden = true;
});


// ==========================================
// HANDLE MULTI-DOCUMENT ANALYSIS
// ==========================================

async function handleDocumentAnalysis() {
    const files = selectedDocumentFiles;

    if (files.length < 2 || files.length > 5) {
        documentStatus.textContent =
            "Please select between 2 and 5 documents.";
        return;
    }

    analyzeDocumentsBtn.disabled = true;

    analyzeDocumentsBtn.querySelector("span").textContent =
        "Analyzing Documents...";

    documentStatus.textContent =
        "Extracting and comparing document requirements. This may take a few minutes.";

    documentResults.hidden = true;

    try {
        const response = await analyzeMultipleDocuments(files);

        displayMultiDocumentResults(response);

        documentStatus.textContent =
            "Document analysis completed successfully.";

    } catch (error) {
        console.error("Multi-document analysis error:", error);

        documentStatus.textContent =
            error.message || "Document analysis failed. Please try again.";

    } finally {
        analyzeDocumentsBtn.disabled = false;

        analyzeDocumentsBtn.querySelector("span").textContent =
            "Compare Documents";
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

analyzeDocumentsBtn.addEventListener(
    "click",
    handleDocumentAnalysis
);

// Feature 2 event listeners.
loadDependencyBtn.addEventListener(
    "click",
    handleDependencyGraph
);

simulateImpactBtn.addEventListener(
    "click",
    handleImpactSimulation
);
