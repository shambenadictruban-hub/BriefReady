
const API_BASE_URL =
    ["localhost", "127.0.0.1"].includes(window.location.hostname) ||
    window.location.protocol === "file:"
        ? "http://127.0.0.1:5000"
        : "https://briefready-1-1xpt.onrender.com";

const API_TIMEOUT = 15000;
const MAX_RETRIES = 1;


// ==========================================
// FETCH WITH TIMEOUT
// ==========================================

async function fetchWithTimeout(
    url,
    options = {},
    timeoutMs = API_TIMEOUT
) {
    const controller = new AbortController();

    const timeoutId = setTimeout(
        () => controller.abort(),
        timeoutMs
    );

    try {
        return await fetch(url, {
            ...options,
            signal: controller.signal
        });
    } finally {
        clearTimeout(timeoutId);
    }
}


// ==========================================
// BACKEND HEALTH CHECK
// ==========================================

async function checkBackendHealth() {
    const response = await fetchWithTimeout(
        `${API_BASE_URL}/api/health`
    );

    if (!response.ok) {
        throw new Error("Backend health check failed.");
    }

    return await response.json();
}


// ==========================================
// PROJECT ANALYSIS WITH ONE RETRY
// ==========================================

async function analyzeProjectRequest(projectRequest) {
    let lastError;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            const response = await fetchWithTimeout(
                `${API_BASE_URL}/api/analyze`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        request: projectRequest
                    })
                }
            );

            let data;

            try {
                data = await response.json();
            } catch {
                throw new Error(
                    "Invalid response received from the backend."
                );
            }

            if (!response.ok || data.success !== true) {
                throw new Error(
                    data.message ||
                    data.error ||
                    "Project analysis failed."
                );
            }

            if (!data.analysis) {
                throw new Error(
                    "Invalid response received from the backend."
                );
            }

            return data;

        } catch (error) {
            lastError = error;

            const retryable =
                error.name === "AbortError" ||
                error instanceof TypeError;

            console.error(
                `Analysis attempt ${attempt + 1} failed:`,
                error
            );

            if (!retryable || attempt === MAX_RETRIES) {
                break;
            }

            console.log("Retrying project analysis once...");
        }
    }

    if (lastError?.name === "AbortError") {
        throw new Error(
            "Analysis timed out after 15 seconds. One retry was attempted. Please try again."
        );
    }

    if (lastError instanceof TypeError) {
        throw new Error(
            "Unable to reach the backend after one retry. Check your internet connection."
        );
    }

    throw lastError || new Error("Project analysis failed.");
}


// ==========================================
// MULTI-DOCUMENT ANALYSIS
// ==========================================

async function analyzeMultipleDocuments(files) {

    if (!files || files.length < 2 || files.length > 5) {
        throw new Error(
            "Please select between 2 and 5 documents."
        );
    }

    const allowedExtensions = [".pdf", ".docx"];
    const MAX_FILE_SIZE = 5 * 1024 * 1024;

    for (const file of files) {

        const filename = file.name.toLowerCase();

        if (!allowedExtensions.some(ext => filename.endsWith(ext))) {
            throw new Error(
                `${file.name}: Only PDF and DOCX files are supported.`
            );
        }

        if (file.size === 0) {
            throw new Error(
                `${file.name}: This file is empty.`
            );
        }

        if (file.size > MAX_FILE_SIZE) {
            throw new Error(
                `${file.name}: File size must not exceed 5 MB.`
            );
        }
    }

    const formData = new FormData();

    for (const file of files) {
        formData.append("documents", file);
    }

    const response = await fetchWithTimeout(
        `${API_BASE_URL}/api/analyze-documents`,
        {
            method: "POST",
            body: formData
        },
        180000
    );

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error(
            "Invalid response received from the backend."
        );
    }

    if (!response.ok || data.success !== true) {
        throw new Error(
            data.error || "Multi-document analysis failed."
        );
    }

    return data;
}


// ==========================================
// DEPENDENCY GRAPH
// ==========================================

async function getDependencyGraph(analysis) {

    if (!analysis || typeof analysis !== "object") {
        throw new Error(
            "Valid project analysis is required."
        );
    }

    const response = await fetchWithTimeout(
        `${API_BASE_URL}/api/dependency-analysis`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                analysis: analysis
            })
        }
    );

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error(
            "Invalid dependency graph response."
        );
    }

    if (!response.ok || data.success !== true) {
        throw new Error(
            data.error || "Unable to generate dependency graph."
        );
    }

    return data;
}


// ==========================================
// DEPENDENCY IMPACT SIMULATION
// ==========================================

async function simulateDependencyImpact(
    analysis,
    requirementId,
    newStatus
) {

    if (!analysis || typeof analysis !== "object") {
        throw new Error(
            "Valid project analysis is required."
        );
    }

    if (!requirementId) {
        throw new Error(
            "Please select a requirement."
        );
    }

    const allowedStatuses = [
        "confirmed",
        "unclear",
        "missing"
    ];

    if (!allowedStatuses.includes(newStatus)) {
        throw new Error(
            "Invalid requirement status."
        );
    }

    const response = await fetchWithTimeout(
        `${API_BASE_URL}/api/dependency-analysis`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                analysis: analysis,
                changed_requirement_id: requirementId,
                new_status: newStatus
            })
        }
    );

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error(
            "Invalid impact analysis response."
        );
    }

    if (!response.ok || data.success !== true) {
        throw new Error(
            data.error || "Unable to simulate requirement impact."
        );
    }

    return data;
}
