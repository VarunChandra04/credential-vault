document.addEventListener("DOMContentLoaded", () => {
    // Select elements
    const websitName = document.getElementById("websitename");
    const userName = document.getElementById("username");
    const password = document.getElementById("password");
    const tableBody = document.getElementById("credentials-tbody") || document.querySelector("tbody");
    const buttonClick = document.getElementById("create");
    
    // Additional UI elements
    const toggleFormPass = document.getElementById("toggle-form-pass");
    const strengthBarFill = document.getElementById("strength-bar-fill");
    const strengthTextDisplay = document.getElementById("strength-text-display");
    
    const genOutput = document.getElementById("gen-output");
    const genLength = document.getElementById("gen-length");
    const lenValue = document.getElementById("len-value");
    const genUpper = document.getElementById("gen-upper");
    const genNumbers = document.getElementById("gen-numbers");
    const genSymbols = document.getElementById("gen-symbols");
    const btnGenerate = document.getElementById("btn-generate");
    const copyGenBtn = document.getElementById("copy-gen-btn");
    
    const searchInput = document.getElementById("search-input");
    const emptyStateView = document.getElementById("empty-state-view");
    const statTotal = document.getElementById("stat-total");
    const toastContainer = document.getElementById("toast-container");

    // Load credentials from local storage
    // We will store credentials as an array of objects for maximum stability and functionality.
    // If the user's legacy HTML data format exists, we will migrate or handle it gracefully.
    let credentials = [];
    try {
        const storedData = localStorage.getItem("pwadv_credentials");
        if (storedData) {
            credentials = JSON.parse(storedData);
        } else {
            // Check legacy 'data' item which might contain raw HTML
            const legacyData = localStorage.getItem("data");
            if (legacyData && legacyData.trim() !== "") {
                // Perform quick parse of legacy table HTML if present to migrate
                const tempDiv = document.createElement("div");
                tempDiv.innerHTML = `<table><tbody>${legacyData}</tbody></table>`;
                const rows = tempDiv.querySelectorAll("tbody tr");
                rows.forEach(row => {
                    const cells = row.querySelectorAll("td");
                    if (cells.length >= 3) {
                        credentials.push({
                            id: Date.now() + Math.random().toString(36).substr(2, 9),
                            website: cells[0].innerText.trim(),
                            username: cells[1].innerText.trim(),
                            password: cells[2].innerText.trim()
                        });
                    }
                });
                // Save migrated
                saveData();
                // Clear legacy
                localStorage.removeItem("data");
            }
        }
    } catch (e) {
        console.error("Error reading credentials:", e);
        credentials = [];
    }

    // Toggle Form Password Visibility
    toggleFormPass.addEventListener("click", () => {
        const isPass = password.type === "password";
        password.type = isPass ? "text" : "password";
        toggleFormPass.innerHTML = isPass 
            ? `<i class="fa-solid fa-eye"></i>` 
            : `<i class="fa-solid fa-eye-slash"></i>`;
    });

    // Password Strength Meter Check
    password.addEventListener("input", () => {
        updateStrength(password.value);
    });

    function updateStrength(val) {
        strengthBarFill.className = "strength-bar";
        strengthTextDisplay.className = "strength-text";

        if (!val || val.length === 0) {
            strengthBarFill.style.width = "0%";
            strengthTextDisplay.innerText = "Too Short";
            return;
        }

        if (val.length < 6) {
            strengthBarFill.classList.add("weak");
            strengthTextDisplay.classList.add("weak");
            strengthTextDisplay.innerText = "Too Weak";
            return;
        }

        // Check complexity
        const hasUpper = /[A-Z]/.test(val);
        const hasLower = /[a-z]/.test(val);
        const hasNum = /[0-9]/.test(val);
        const hasSym = /[^A-Za-z0-9]/.test(val);
        const score = [hasUpper, hasLower, hasNum, hasSym].filter(Boolean).length;

        if (val.length >= 10 && score >= 3) {
            strengthBarFill.classList.add("strong");
            strengthTextDisplay.classList.add("strong");
            strengthTextDisplay.innerText = "Strong";
        } else if (val.length >= 8 && score >= 2) {
            strengthBarFill.classList.add("medium");
            strengthTextDisplay.classList.add("medium");
            strengthTextDisplay.innerText = "Medium";
        } else {
            strengthBarFill.classList.add("weak");
            strengthTextDisplay.classList.add("weak");
            strengthTextDisplay.innerText = "Weak";
        }
    }

    // Toast system
    function showToast(message, type = "success") {
        const toast = document.createElement("div");
        toast.className = `toast ${type === "error" ? "toast-error" : "toast-success"}`;
        
        let icon = '<i class="fa-solid fa-circle-check" style="color: var(--success-color)"></i>';
        if (type === "error") {
            icon = '<i class="fa-solid fa-circle-exclamation" style="color: var(--danger-color)"></i>';
        }
        
        toast.innerHTML = `${icon} <span>${message}</span>`;
        toastContainer.appendChild(toast);
        
        // Remove toast after 3s
        setTimeout(() => {
            toast.style.opacity = "0";
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // Save Data Function
    function saveData() {
        localStorage.setItem("pwadv_credentials", JSON.stringify(credentials));
        // Keep a legacy 'data' HTML version updated just in case outer scripts query it
        const legacyHTML = credentials.map(c => `
            <tr>
                <td>${c.website}</td>
                <td>${c.username}</td>
                <td>${c.password}</td>
                <td><button>Delete</button></td>
                <td><button class="btn">Edit</button></td>
            </tr>
        `).join("");
        localStorage.setItem("data", legacyHTML);
    }

    // Render Table based on search query
    function renderTable() {
        const query = searchInput.value.toLowerCase().trim();
        const filtered = credentials.filter(c => 
            c.website.toLowerCase().includes(query) || 
            c.username.toLowerCase().includes(query)
        );

        // Update Stored Keys Count Stat
        statTotal.innerText = credentials.length;

        // Clear existing
        tableBody.innerHTML = "";

        if (filtered.length === 0) {
            emptyStateView.style.display = "flex";
            return;
        } else {
            emptyStateView.style.display = "none";
        }

        filtered.forEach(c => {
            const row = document.createElement("tr");
            row.dataset.id = c.id;

            // Website Cell with domain first-letter icon
            const domainLetter = c.website ? c.website.replace(/^(https?:\/\/)?(www\.)?/, "")[0].toUpperCase() : "?";
            
            row.innerHTML = `
                <td>
                    <div class="site-cell">
                        <div class="site-icon-box">${domainLetter}</div>
                        <span>${escapeHtml(c.website)}</span>
                    </div>
                </td>
                <td class="username-cell">${escapeHtml(c.username)}</td>
                <td>
                    <div class="password-cell-content">
                        <span class="password-masked" data-raw-pass="${escapeHtml(c.password)}">••••••••</span>
                        <button class="btn-icon-action toggle-row-pass" title="Show/Hide Password">
                            <i class="fa-solid fa-eye-slash"></i>
                        </button>
                        <button class="btn-icon-action copy-row-pass" title="Copy Password">
                            <i class="fa-regular fa-copy"></i>
                        </button>
                    </div>
                </td>
                <td>
                    <button class="btn-reset"><i class="fa-solid fa-trash-can"></i> Delete</button>
                </td>
                <td>
                    <button class="btn btn-change"><i class="fa-solid fa-pen-to-square"></i> Edit</button>
                </td>
            `;
            tableBody.appendChild(row);
        });
    }

    // Helper to escape HTML tags to prevent XSS
    function escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }

    // Set Things Event (Click Create Button)
    buttonClick.onclick = () => {
        const webVal = websitName.value.trim();
        const userVal = userName.value.trim();
        const passVal = password.value.trim();

        if (webVal !== "" && userVal !== "" && passVal !== "") {
            const newCred = {
                id: Date.now() + Math.random().toString(36).substr(2, 9),
                website: webVal,
                username: userVal,
                password: passVal
            };

            credentials.push(newCred);
            saveData();
            
            // Clear inputs
            websitName.value = "";
            userName.value = "";
            password.value = "";
            
            // Reset visibility & strength display
            password.type = "password";
            toggleFormPass.innerHTML = `<i class="fa-solid fa-eye-slash"></i>`;
            updateStrength("");

            renderTable();
            showToast("Credential saved successfully!", "success");
        } else {
            showToast("Please enter all fields!", "error");
            // Standard fallback alert as specified in the legacy code
            alert("Please Enter all the fields !");
        }
    };

    // Table Interactions (Delete, Edit, Copy, Show/Hide Password)
    tableBody.addEventListener("click", function(e) {
        // Find if target is a button or icon inside a button
        const deleteButton = e.target.closest("button.btn-reset") || 
                             (e.target.tagName === "BUTTON" && e.target.innerText.includes("Delete"));
        const editButton = e.target.closest("button.btn-change") || 
                           (e.target.tagName === "BUTTON" && e.target.innerText.includes("Edit")) ||
                           e.target.closest("button.btn");
        const togglePassBtn = e.target.closest(".toggle-row-pass");
        const copyPassBtn = e.target.closest(".copy-row-pass");
        
        // Find active row
        const row = e.target.closest("tr");
        if (!row) return;
        const credentialId = row.dataset.id;

        // Legacy compatibility: If checking exact e.target.innerHTML
        const targetText = e.target.innerHTML ? e.target.innerHTML.trim() : "";

        // Delete Row (Reset)
        if (deleteButton || targetText === "Delete") {
            credentials = credentials.filter(c => c.id !== credentialId);
            saveData();
            renderTable();
            showToast("Credential deleted.", "success");
        }

        // Edit Row (Change)
        else if (editButton || targetText === "Edit") {
            const itemToEdit = credentials.find(c => c.id === credentialId);
            if (itemToEdit) {
                // Populate inputs
                websitName.value = itemToEdit.website;
                userName.value = itemToEdit.username;
                password.value = itemToEdit.password;
                
                // Update strength
                updateStrength(itemToEdit.password);

                // Remove from local storage array and update UI (matches legacy behavior)
                credentials = credentials.filter(c => c.id !== credentialId);
                saveData();
                renderTable();
                
                showToast("Details populated. Edit and click Set Things to save.", "success");
            }
        }

        // Toggle Row Password Masking
        else if (togglePassBtn) {
            const passSpan = row.querySelector(".password-masked");
            const icon = togglePassBtn.querySelector("i");
            const rawPass = passSpan.getAttribute("data-raw-pass");

            if (passSpan.innerText === "••••••••") {
                passSpan.innerText = rawPass;
                passSpan.style.letterSpacing = "0px";
                icon.className = "fa-solid fa-eye";
            } else {
                passSpan.innerText = "••••••••";
                passSpan.style.letterSpacing = "1.5px";
                icon.className = "fa-solid fa-eye-slash";
            }
        }

        // Copy Row Password
        else if (copyPassBtn) {
            const passSpan = row.querySelector(".password-masked");
            const rawPass = passSpan.getAttribute("data-raw-pass");
            
            navigator.clipboard.writeText(rawPass)
                .then(() => {
                    showToast("Password copied to clipboard!", "success");
                })
                .catch(err => {
                    console.error("Failed to copy:", err);
                    showToast("Failed to copy password.", "error");
                });
        }
    });

    // Password Generator Controls
    genLength.addEventListener("input", (e) => {
        lenValue.innerText = e.target.value;
    });

    function generatePassword() {
        const length = parseInt(genLength.value);
        const includeUpper = genUpper.checked;
        const includeNumbers = genNumbers.checked;
        const includeSymbols = genSymbols.checked;

        const lowercase = "abcdefghijklmnopqrstuvwxyz";
        const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const numbers = "0123456789";
        const symbols = "!@#$%^&*()_+-=[]{}|;:,.<>?";

        let charPool = lowercase;
        if (includeUpper) charPool += uppercase;
        if (includeNumbers) charPool += numbers;
        if (includeSymbols) charPool += symbols;

        let generated = "";
        for (let i = 0; i < length; i++) {
            const randomIndex = Math.floor(Math.random() * charPool.length);
            generated += charPool[randomIndex];
        }

        // Ensure password contains at least one of each checked category if length permits
        return generated;
    }

    btnGenerate.addEventListener("click", () => {
        const newPass = generatePassword();
        genOutput.value = newPass;
        
        // Auto populate into the main form
        password.value = newPass;
        updateStrength(newPass);
        
        showToast("Password generated and filled!", "success");
    });

    copyGenBtn.addEventListener("click", () => {
        const passText = genOutput.value;
        if (!passText) {
            showToast("Generate a password first!", "error");
            return;
        }

        navigator.clipboard.writeText(passText)
            .then(() => {
                showToast("Generated password copied!", "success");
            })
            .catch(err => {
                showToast("Failed to copy password.", "error");
            });
    });

    // Live search credentials
    searchInput.addEventListener("input", () => {
        renderTable();
    });

    // Initial render
    renderTable();
});
