/* ==========================================================================
   DEVELOPER DASHBOARD SCRIPTS & APPLICATION ENGINES
   Provides routing, interactive animations, and state management for tasks.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    // Current date initializations
    updateHeaderDate();
    
    // Core Application Setup
    initSPARouting();
    initColorPaletteGenerator();
    initCRUDTaskManager();
    initDynamicTableGenerator();
    initMobileNavigation();
});

/* ==========================================================================
   UTILITIES & GLOBAL HELPER FUNCTIONS
   ========================================================================== */

/**
 * Format and render the current system date inside the header
 */
function updateHeaderDate() {
    const dateEl = document.getElementById("date-display");
    if (!dateEl) return;
    
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const today = new Date();
    dateEl.textContent = today.toLocaleDateString('en-US', options);
}

/**
 * Creates and displays a sleek glassmorphic notification toast
 * @param {string} message - Text inside toast
 * @param {string} icon - Emoji or small symbol
 */
function showToast(message, icon = "ℹ️") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `<span class="toast-icon">${icon}</span> <span>${message}</span>`;
    
    container.appendChild(toast);

    // Fade out and remove after 2.5s
    setTimeout(() => {
        toast.classList.add("removing");
        toast.addEventListener("animationend", () => {
            toast.remove();
        });
    }, 2200);
}

/* ==========================================================================
   SPA ROUTING SYSTEM
   ========================================================================== */
function initSPARouting() {
    const menuItems = document.querySelectorAll(".menu-item");
    const sections = document.querySelectorAll(".view-section");
    const viewTitle = document.getElementById("current-view-title");

    const routeMap = {
        "#overview": "Dashboard Overview",
        "#palette-generator": "Color Palette Generator",
        "#task-manager": "CRUD Task Manager",
        "#table-generator": "Dynamic Table Generator"
    };

    function handleRouting() {
        let hash = window.location.hash;
        if (!hash || !routeMap[hash]) {
            hash = "#overview";
        }

        // Deactivate all sections & menu items
        sections.forEach(sec => sec.classList.remove("active-view"));
        menuItems.forEach(item => item.classList.remove("active"));

        // Activate matching section
        const targetSection = document.querySelector(hash);
        if (targetSection) {
            targetSection.classList.add("active-view");
        }

        // Highlight active nav item
        const targetNav = document.querySelector(`.menu-item[href="${hash}"]`);
        if (targetNav) {
            targetNav.classList.add("active");
        }

        // Update header text
        if (viewTitle) {
            viewTitle.textContent = routeMap[hash];
        }

        // Close mobile drawer on routing
        const sidebar = document.querySelector(".sidebar");
        if (sidebar) {
            sidebar.classList.remove("menu-open");
        }

        // Scroll to top of workspace
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Bind hash change triggers
    window.addEventListener("hashchange", handleRouting);
    
    // Run route handling on load
    handleRouting();
}

/**
 * Expose view swapper to global window context for the welcome cards
 */
window.switchView = function(viewId) {
    window.location.hash = `#${viewId}`;
};

/* Mobile Navigation Toggle Drawer */
function initMobileNavigation() {
    const mobileBtn = document.getElementById("mobile-toggle");
    const sidebar = document.querySelector(".sidebar");
    
    if (mobileBtn && sidebar) {
        mobileBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            sidebar.classList.toggle("menu-open");
        });
        
        // Close if click happens outside sidebar
        document.addEventListener("click", (e) => {
            if (!sidebar.contains(e.target) && sidebar.classList.contains("menu-open")) {
                sidebar.classList.remove("menu-open");
            }
        });
    }
}

/* ==========================================================================
   MINI-PROJECT 1: COLOR PALETTE GENERATOR
   ========================================================================== */
function initColorPaletteGenerator() {
    const previewContainer = document.getElementById("palette-live-preview");
    const triggerBtn = document.getElementById("btn-palette-trigger");
    
    if (!previewContainer) return;

    // Helper functions matching instructions
    function getRandomColor() {
        const r = Math.floor(Math.random() * 256);
        const g = Math.floor(Math.random() * 256);
        const b = Math.floor(Math.random() * 256);
        return `rgb(${r}, ${g}, ${b})`;
    }

    function rgbToHex(rgbStr) {
        // Parse rgb string to hex values
        const rgbValues = rgbStr.match(/\d+/g);
        if (!rgbValues) return "#000000";
        const r = parseInt(rgbValues[0]);
        const g = parseInt(rgbValues[1]);
        const b = parseInt(rgbValues[2]);
        return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
    }

    function createColorBox(color) {
        const hex = rgbToHex(color);
        const box = document.createElement("div");
        box.className = "color-bar";
        box.style.backgroundColor = color;
        
        // Display Text Container
        const span = document.createElement("span");
        span.className = "color-hex";
        span.textContent = hex;
        box.appendChild(span);
        
        // Add Copy Listener
        box.addEventListener("click", () => {
            copyColorToClipboard(hex);
        });
        
        return box;
    }

    function copyColorToClipboard(colorHex) {
        navigator.clipboard.writeText(colorHex).then(() => {
            showToast(`Copied to clipboard: ${colorHex}`, "📋");
        }).catch(err => {
            console.error("Clipboard copy failed: ", err);
        });
    }

    function generatePalette() {
        previewContainer.innerHTML = "";
        
        for (let i = 0; i < 5; i++) {
            const color = getRandomColor();
            const box = createColorBox(color);
            previewContainer.appendChild(box);
        }
    }

    // Trigger generate palette on trigger button click
    if (triggerBtn) {
        triggerBtn.addEventListener("click", generatePalette);
    }

    // Generate initial startup palette
    generatePalette();
}

/* ==========================================================================
   MINI-PROJECT 2: CRUD TASK MANAGER
   ========================================================================== */
function initCRUDTaskManager() {
    const form = document.getElementById("todo-form");
    const input = document.getElementById("todo-input");
    const listContainer = document.getElementById("todo-list-container");

    if (!listContainer) return;

    // Load from local storage or set default seed values
    let tasks = [];
    try {
        const stored = localStorage.getItem("devsandbox_tasks");
        if (stored) {
            tasks = JSON.parse(stored);
        } else {
            // Seed defaults matching the todo UI in screenshot
            tasks = [
                { id: 1, text: "Buy groceries" },
                { id: 2, text: "Walk the dog" },
                { id: 3, text: "Read book" }
            ];
            saveTasks();
        }
    } catch (e) {
        console.error("Error reading localStorage: ", e);
    }

    function saveTasks() {
        localStorage.setItem("devsandbox_tasks", JSON.stringify(tasks));
    }

    function renderTasks() {
        listContainer.innerHTML = "";
        
        if (tasks.length === 0) {
            const emptyMsg = document.createElement("div");
            emptyMsg.style.textAlign = "center";
            emptyMsg.style.color = "var(--text-muted)";
            emptyMsg.style.padding = "20px";
            emptyMsg.style.fontSize = "0.85rem";
            emptyMsg.textContent = "No tasks listed. Add one above!";
            listContainer.appendChild(emptyMsg);
            return;
        }

        tasks.forEach(task => {
            const item = document.createElement("div");
            item.className = "todo-item";
            item.setAttribute("data-id", task.id);

            // Item Text element
            const textSpan = document.createElement("span");
            textSpan.className = "todo-item-text";
            textSpan.textContent = task.text;
            item.appendChild(textSpan);

            // Item Actions Panel
            const actionsDiv = document.createElement("div");
            actionsDiv.className = "todo-item-actions";

            // Edit button
            const editBtn = document.createElement("button");
            editBtn.className = "todo-btn edit";
            editBtn.textContent = "Edit";
            editBtn.addEventListener("click", () => {
                enterEditMode(item, task, textSpan, editBtn);
            });
            actionsDiv.appendChild(editBtn);

            // Delete button
            const deleteBtn = document.createElement("button");
            deleteBtn.className = "todo-btn delete";
            deleteBtn.textContent = "Delete";
            deleteBtn.addEventListener("click", () => {
                deleteTask(task.id);
            });
            actionsDiv.appendChild(deleteBtn);

            item.appendChild(actionsDiv);
            listContainer.appendChild(item);
        });
    }

    function enterEditMode(itemNode, taskObj, textSpanNode, editBtnNode) {
        // Toggle inline editing state
        if (itemNode.classList.contains("editing")) return;
        itemNode.classList.add("editing");

        const editInput = document.createElement("input");
        editInput.type = "text";
        editInput.className = "todo-item-edit-input";
        editInput.value = taskObj.text;
        
        // Swap node
        itemNode.replaceChild(editInput, textSpanNode);
        editBtnNode.textContent = "Save";
        editInput.focus();

        // Save actions
        function saveInlineEdit() {
            const updatedText = editInput.value.trim();
            if (updatedText !== "") {
                editTask(taskObj.id, updatedText);
                showToast("Task updated successfully", "✏️");
            } else {
                renderTasks(); // reset back to original state
            }
        }

        editInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                saveInlineEdit();
            } else if (e.key === "Escape") {
                renderTasks();
            }
        });

        // Toggle button click re-triggers save
        // We replace event listener dynamically by recreating
        const newEditBtn = editBtnNode.cloneNode(true);
        newEditBtn.textContent = "Save";
        editBtnNode.parentNode.replaceChild(newEditBtn, editBtnNode);
        
        newEditBtn.addEventListener("click", () => {
            saveInlineEdit();
        });
    }

    function editTask(id, newText) {
        tasks = tasks.map(task => 
            task.id === id ? { ...task, text: newText } : task
        );
        saveTasks();
        renderTasks();
    }

    function deleteTask(id) {
        const itemElement = listContainer.querySelector(`.todo-item[data-id="${id}"]`);
        if (itemElement) {
            itemElement.style.animation = "toastOut 0.2s cubic-bezier(0.6, -0.28, 0.735, 0.045) forwards";
            itemElement.addEventListener("animationend", () => {
                tasks = tasks.filter(task => task.id !== id);
                saveTasks();
                renderTasks();
                showToast("Task deleted", "🗑️");
            });
        } else {
            tasks = tasks.filter(task => task.id !== id);
            saveTasks();
            renderTasks();
        }
    }

    // Form submission
    if (form) {
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const val = input.value.trim();
            if (val !== "") {
                const newTask = {
                    id: Date.now(),
                    text: val
                };
                tasks.push(newTask);
                saveTasks();
                renderTasks();
                input.value = "";
                showToast("Task added successfully", "✅");
            }
        });
    }

    // Load initial tasks
    renderTasks();
}

/* ==========================================================================
   MINI-PROJECT 3: DYNAMIC TABLE GENERATOR
   ========================================================================== */
function initDynamicTableGenerator() {
    const tableBody = document.getElementById("live-table-body");
    const rowForm = document.getElementById("table-row-form");
    const resetBtn = document.getElementById("btn-reset-table");

    if (!tableBody) return;

    // Seed defaults matching the table generator UI
    const defaultData = [
        { id: 1, name: "John Doe", role: "Developer", status: "Active" },
        { id: 2, name: "Jane Smith", role: "Designer", status: "Pending" },
        { id: 3, name: "Bob Johnson", role: "Manager", status: "Active" },
        { id: 4, name: "Alice Brown", role: "QA Engineer", status: "Inactive" }
    ];

    let currentTableData = [];
    
    // Load from memory
    resetTableToDefault();

    function resetTableToDefault() {
        currentTableData = JSON.parse(JSON.stringify(defaultData));
        renderTable();
    }

    function renderTable() {
        tableBody.innerHTML = "";

        if (currentTableData.length === 0) {
            const emptyTr = document.createElement("tr");
            emptyTr.innerHTML = `<td colspan="5" style="text-align: center; color: var(--text-muted);">No data in table. Add items above!</td>`;
            tableBody.appendChild(emptyTr);
            return;
        }

        currentTableData.forEach(item => {
            const tr = document.createElement("tr");
            
            // Generate columns dynamically
            const tdId = document.createElement("td");
            tdId.textContent = item.id;
            tr.appendChild(tdId);

            const tdName = document.createElement("td");
            tdName.textContent = item.name;
            tr.appendChild(tdName);

            const tdRole = document.createElement("td");
            tdRole.textContent = item.role;
            tr.appendChild(tdRole);

            const tdStatus = document.createElement("td");
            const statusSpan = document.createElement("span");
            statusSpan.className = `status-pill ${item.status.toLowerCase()}`;
            statusSpan.textContent = item.status;
            tdStatus.appendChild(statusSpan);
            tr.appendChild(tdStatus);

            // Table Delete Button
            const tdActions = document.createElement("td");
            const deleteBtn = document.createElement("button");
            deleteBtn.className = "tbl-btn delete";
            deleteBtn.textContent = "Remove";
            deleteBtn.addEventListener("click", () => {
                deleteTableRow(item.id);
            });
            tdActions.appendChild(deleteBtn);
            tr.appendChild(tdActions);

            tableBody.appendChild(tr);
        });
    }

    function deleteTableRow(id) {
        currentTableData = currentTableData.filter(item => item.id !== id);
        renderTable();
        showToast("Table row removed", "📊");
    }

    // Hook Form Submission
    if (rowForm) {
        rowForm.addEventListener("submit", (e) => {
            e.preventDefault();
            
            const nameInput = document.getElementById("tbl-name");
            const roleInput = document.getElementById("tbl-role");
            const statusSelect = document.getElementById("tbl-status");

            if (nameInput && roleInput && statusSelect) {
                // Find next max ID
                const maxId = currentTableData.reduce((max, item) => item.id > max ? item.id : max, 0);
                
                const newRow = {
                    id: maxId + 1,
                    name: nameInput.value.trim(),
                    role: roleInput.value.trim(),
                    status: statusSelect.value
                };

                currentTableData.push(newRow);
                renderTable();
                
                // Clear fields
                nameInput.value = "";
                roleInput.value = "";
                statusSelect.value = "Active";
                
                showToast("New row appended to table!", "📊");
            }
        });
    }

    // Reset Trigger
    if (resetBtn) {
        resetBtn.addEventListener("click", () => {
            resetTableToDefault();
            showToast("Table reset to default structure", "🔄");
        });
    }
}
