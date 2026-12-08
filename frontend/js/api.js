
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

async function fetchWithTimeout(url, options = {}) {
    const controller = new AbortController();

    const timeoutId = setTimeout(
        () => controller.abort(),
        API_TIMEOUT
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
