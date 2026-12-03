/* ==========================================
   QUOTEFLOW - JAVASCRIPT
   ========================================== */

const API = "";

let currentQuote = {
    quote: "",
    author: ""
};

let activeFilter = "all";
let deleteQuoteId = null;
let toastTimer;


// DOM ELEMENTS

const quoteContent = document.getElementById("quoteContent");
const quoteAuthor = document.getElementById("quoteAuthor");
const generateBtn = document.getElementById("generateBtn");
const generateText = document.getElementById("generateText");

const historyGrid = document.getElementById("historyGrid");
const searchInput = document.getElementById("searchInput");

const totalQuotes = document.getElementById("totalQuotes");
const favoriteCount = document.getElementById("favoriteCount");

const copyBtn = document.getElementById("copyBtn");
const shareBtn = document.getElementById("shareBtn");

const toast = document.getElementById("toast");
const toastMessage = document.getElementById("toastMessage");
const toastIcon = document.getElementById("toastIcon");

const deleteModal = document.getElementById("deleteModal");
const cancelDelete = document.getElementById("cancelDelete");
const confirmDelete = document.getElementById("confirmDelete");


// ==========================================
// TOAST NOTIFICATION
// ==========================================

function showToast(message, icon = "✓") {

    toastMessage.textContent = message;
    toastIcon.textContent = icon;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}


// ==========================================
// PARTICLE BACKGROUND
// ==========================================

function createParticles() {

    const container = document.getElementById("particles");

    for (let i = 0; i < 35; i++) {

        const particle = document.createElement("span");

        particle.className = "particle";

        particle.style.left = Math.random() * 100 + "%";
        particle.style.animationDuration = (8 + Math.random() * 15) + "s";
        particle.style.animationDelay = (Math.random() * 12) + "s";

        const size = 2 + Math.random() * 3;

        particle.style.width = size + "px";
        particle.style.height = size + "px";

        container.appendChild(particle);
    }
}


// ==========================================
// GENERATE RANDOM QUOTE
// ==========================================

async function generateQuote() {

    generateBtn.disabled = true;

    generateText.textContent = "Finding inspiration...";

    generateBtn.querySelector(".arrow").innerHTML =
        '<span class="loading-spinner"></span>';

    quoteContent.classList.add("changing");

    try {

        const response = await fetch(`${API}/api/quote`);

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to fetch quote.");
        }

        currentQuote = {
            quote: data.quote,
            author: data.author
        };

        setTimeout(() => {

            quoteContent.textContent = data.quote;
            quoteAuthor.textContent = data.author;

            quoteContent.classList.remove("changing");

        }, 250);

        document.getElementById("quoteNumber").textContent =
            "A MOMENT TO REMEMBER";

        await Promise.all([
            loadHistory(),
            loadStats()
        ]);

        showToast("A new quote has arrived!", "✦");

    } catch (error) {

        quoteContent.classList.remove("changing");

        showToast(
            error.message || "Could not fetch quote. Try again.",
            "!"
        );

    } finally {

        generateBtn.disabled = false;

        generateText.textContent = "Discover a Quote";

        generateBtn.querySelector(".arrow").textContent = "→";
    }
}


// ==========================================
// LOAD QUOTE HISTORY
// ==========================================

async function loadHistory() {

    const search = searchInput.value.trim();

    const params = new URLSearchParams();

    if (search) {
        params.append("search", search);
    }

    if (activeFilter === "favorites") {
        params.append("favorites", "true");
    }

    try {

        const response = await fetch(
            `${API}/api/history?${params.toString()}`
        );

        if (!response.ok) {
            throw new Error("Unable to load history.");
        }

        const quotes = await response.json();

        renderHistory(quotes);

    } catch (error) {

        historyGrid.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">!</div>
                <h3>Unable to load collection</h3>
                <p>Please refresh and try again.</p>
            </div>
        `;
    }
}


// ==========================================
// RENDER HISTORY CARDS
// ==========================================

function renderHistory(quotes) {

    historyGrid.innerHTML = "";

    if (!quotes.length) {

        historyGrid.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">✧</div>
                <h3>No quotes found</h3>
                <p>Discover a new quote or try another search.</p>
            </div>
        `;

        return;
    }

    quotes.forEach((quote, index) => {

        const card = document.createElement("article");

        card.className = "history-card";

        card.style.animationDelay = `${index * 0.06}s`;

        const date = quote.created_at
            ? new Date(
                quote.created_at.replace(" ", "T")
              ).toLocaleDateString()
            : "Recently";

        card.innerHTML = `
            <div class="history-card-top">

                <span class="history-tag">✦ SAVED THOUGHT</span>

                <span class="history-date">
                    ${date}
                </span>

            </div>

            <p class="history-quote"></p>

            <p class="history-author"></p>

            <div class="history-card-bottom">

                <span class="history-tag">QUOTEFLOW COLLECTION</span>

                <div class="card-actions">

                    <button
                        class="card-action favorite ${quote.is_favorite ? "active" : ""}"
                        data-action="favorite"
                        data-id="${quote.id}"
                        title="Toggle favorite"
                    >
                        ${quote.is_favorite ? "♥" : "♡"}
                    </button>

                    <button
                        class="card-action"
                        data-action="copy"
                        data-id="${quote.id}"
                        title="Copy quote"
                    >
                        ⧉
                    </button>

                    <button
                        class="card-action delete"
                        data-action="delete"
                        data-id="${quote.id}"
                        title="Delete quote"
                    >
                        ×
                    </button>

                </div>

            </div>
        `;

        card.querySelector(".history-quote").textContent =
            `“${quote.quote}”`;

        card.querySelector(".history-author").textContent =
            `— ${quote.author}`;

        historyGrid.appendChild(card);
    });
}


// ==========================================
// LOAD STATISTICS
// ==========================================

async function loadStats() {

    try {

        const response = await fetch(`${API}/api/stats`);

        const data = await response.json();

        totalQuotes.textContent = data.total;
        favoriteCount.textContent = data.favorites;

    } catch (error) {

        console.error("Statistics error:", error);
    }
}


// ==========================================
// FAVORITE QUOTE
// ==========================================

async function toggleFavorite(id) {

    try {

        const response = await fetch(
            `${API}/api/favorite/${id}`,
            {
                method: "POST"
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to update favorite.");
        }

        showToast(
            data.is_favorite
                ? "Added to favorites!"
                : "Removed from favorites!",
            data.is_favorite ? "♥" : "♡"
        );

        await Promise.all([
            loadHistory(),
            loadStats()
        ]);

    } catch (error) {

        showToast(error.message, "!");
    }
}


// ==========================================
// COPY QUOTE
// ==========================================

async function copyText(text) {

    try {

        await navigator.clipboard.writeText(text);

        showToast("Quote copied to clipboard!", "✓");

    } catch (error) {

        const textarea = document.createElement("textarea");

        textarea.value = text;

        document.body.appendChild(textarea);

        textarea.select();

        document.execCommand("copy");

        textarea.remove();

        showToast("Quote copied!", "✓");
    }
}


// ==========================================
// SHARE QUOTE
// ==========================================

async function shareQuote(quote, author) {

    const text = `“${quote}”\n— ${author}\n\nShared via QuoteFlow ✦`;

    if (navigator.share) {

        try {

            await navigator.share({
                title: "QuoteFlow Inspiration",
                text: text
            });

        } catch (error) {

            if (error.name !== "AbortError") {
                showToast("Unable to share quote.", "!");
            }
        }

    } else {

        await copyText(text);

        showToast("Sharing unavailable. Quote copied instead!", "✓");
    }
}


// ==========================================
// DELETE MODAL
// ==========================================

function openDeleteModal(id) {

    deleteQuoteId = id;

    deleteModal.classList.add("show");
}


function closeDeleteModal() {

    deleteModal.classList.remove("show");

    deleteQuoteId = null;
}


// ==========================================
// DELETE QUOTE
// ==========================================

async function deleteQuote() {

    if (!deleteQuoteId) {
        return;
    }

    try {

        const response = await fetch(
            `${API}/api/delete/${deleteQuoteId}`,
            {
                method: "DELETE"
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to delete quote.");
        }

        closeDeleteModal();

        showToast("Quote removed from collection.", "✓");

        await Promise.all([
            loadHistory(),
            loadStats()
        ]);

    } catch (error) {

        closeDeleteModal();

        showToast(error.message, "!");
    }
}


// ==========================================
// HISTORY CARD EVENTS
// ==========================================

historyGrid.addEventListener("click", async (event) => {

    const button = event.target.closest("[data-action]");

    if (!button) {
        return;
    }

    const action = button.dataset.action;

    const id = Number(button.dataset.id);

    if (action === "favorite") {

        await toggleFavorite(id);

    } else if (action === "delete") {

        openDeleteModal(id);

    } else if (action === "copy") {

        const card = button.closest(".history-card");

        const quote = card.querySelector(".history-quote").textContent;

        const author = card.querySelector(".history-author").textContent;

        await copyText(`${quote}\n${author}`);
    }
});


// ==========================================
// SEARCH WITH DEBOUNCE
// ==========================================

let searchTimer;

searchInput.addEventListener("input", () => {

    clearTimeout(searchTimer);

    searchTimer = setTimeout(() => {

        loadHistory();

    }, 350);
});


// ==========================================
// FILTER BUTTONS
// ==========================================

document.querySelectorAll(".filter-btn").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".filter-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        activeFilter = button.dataset.filter;

        loadHistory();
    });
});


// ==========================================
// MAIN BUTTON EVENTS
// ==========================================

generateBtn.addEventListener("click", generateQuote);


copyBtn.addEventListener("click", async () => {

    if (!currentQuote.quote) {
        showToast("Generate a quote first!", "!");
        return;
    }

    await copyText(
        `“${currentQuote.quote}”\n— ${currentQuote.author}`
    );
});


shareBtn.addEventListener("click", async () => {

    if (!currentQuote.quote) {
        showToast("Generate a quote first!", "!");
        return;
    }

    await shareQuote(
        currentQuote.quote,
        currentQuote.author
    );
});


// ==========================================
// DELETE MODAL EVENTS
// ==========================================

cancelDelete.addEventListener("click", closeDeleteModal);

confirmDelete.addEventListener("click", deleteQuote);


deleteModal.addEventListener("click", (event) => {

    if (event.target === deleteModal) {
        closeDeleteModal();
    }
});


document.addEventListener("keydown", (event) => {

    if (event.key === "Escape") {
        closeDeleteModal();
    }
});


// ==========================================
// NAVIGATION ACTIVE STATE
// ==========================================

document.querySelectorAll(".nav-link").forEach(link => {

    link.addEventListener("click", () => {

        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");
    });
});


// ==========================================
// INITIALIZE APPLICATION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    createParticles();

    loadHistory();

    loadStats();

});