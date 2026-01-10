// Airtable Configuration
const AIRTABLE_BASE_ID = "appZFt4tS0VvwRoQS";
const AIRTABLE_TABLE_ID = "tbljpDPCUHuwDxxPd";
const AIRTABLE_API_KEY = ""; // Placeholder for security. Use environment variables in production.


let allUsers = [];
let currentUser = null;
let selectedFile = null;
let currentTextarea = null;

// Load User Data from Airtable
async function loadUserData() {
  const loading = document.getElementById("loading");
  const userGrid = document.getElementById("userGrid");
  const emptyState = document.getElementById("emptyState");

  loading.style.display = "block";
  userGrid.innerHTML = "";
  emptyState.style.display = "none";

  try {
    const response = await fetch(
      `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${AIRTABLE_TABLE_ID}`,
      {
        headers: {
          Authorization: `Bearer ${AIRTABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch data from Airtable");
    }

    const data = await response.json();
    allUsers = data.records || [];

    displayUsers(allUsers);
    updateStats();
  } catch (error) {
    console.error("Error loading data from Airtable:", error);
    emptyState.style.display = "block";
    document.querySelector("#emptyState h3").textContent = "Error Loading Data";
    document.querySelector("#emptyState p").textContent =
      "Failed to load candidate data from Airtable. Please check your connection and try again.";
  }

  loading.style.display = "none";
}

// Display Users in Grid
function displayUsers(users) {
  const userGrid = document.getElementById("userGrid");
  const emptyState = document.getElementById("emptyState");

  if (users.length === 0) {
    userGrid.innerHTML = "";
    emptyState.style.display = "block";
    document.querySelector("#emptyState h3").textContent =
      "No Candidates Found";
    document.querySelector("#emptyState p").textContent =
      "No candidate data available yet.";
    return;
  }

  emptyState.style.display = "none";
  userGrid.innerHTML = users.map((user) => createUserCard(user)).join("");

  // Attach event listeners
  userGrid.querySelectorAll(".user-card").forEach((card) => {
    const userId = card.getAttribute("data-userid");
    const user = allUsers.find((u) => u.id === userId);
    if (!user) return;

    const viewBtn = card.querySelector("[data-action='view-details']");
    if (viewBtn) {
      viewBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        viewDetails(user);
      });
    }

    const editBtn = card.querySelector("[data-action='edit']");
    if (editBtn) {
      editBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        editUser(user);
      });
    }

    const deleteBtn = card.querySelector("[data-action='delete']");
    if (deleteBtn) {
      deleteBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        deleteUser(user);
      });
    }

    const checkbox = card.querySelector(".select-user-checkbox");
    if (checkbox) {
      checkbox.addEventListener("click", (e) => {
        e.stopPropagation();
      });
    }

    card.addEventListener("click", () => {
      viewDetails(user);
    });
  });
}

// Create User Card HTML
function createUserCard(user) {
  const fields = user.fields || user;
  const name = fields.Name || "Unknown";
  const email = fields.email || "N/A";
  const phone = fields.number || "N/A";
  const profession = fields.profession || "N/A";
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .substring(0, 2);

  return `
        <div class="user-card" data-userid="${user.id}">
            <input type="checkbox" class="select-user-checkbox" data-id="${user.id}">
            <div class="user-header">
                <div class="avatar">${initials}</div>
                <div class="user-info">
                    <h3>${name}</h3>
                    <div class="user-profession">${profession}</div>
                </div>
            </div>
            <div class="info-row">
                <span class="info-icon">📧</span>
                <span>${email}</span>
            </div>
            <div class="info-row">
                <span class="info-icon">📱</span>
                <span>${phone}</span>
            </div>
            <button class="view-details-btn" data-action="view-details">View Full Details</button>
            <div class="action-buttons">
                <button class="edit-btn" data-action="edit">Edit</button>
                <button class="delete-btn" data-action="delete">Delete</button>
            </div>
        </div>
    `;
}

// View User Details
function viewDetails(user) {
  currentUser = user;
  const fields = user.fields || user;
  const modal = document.getElementById("modal");
  const modalTitle = document.getElementById("modalTitle");
  const modalBody = document.getElementById("modalBody");

  modalTitle.textContent = fields.Name || "Candidate Details";

  let html = `
        <div class="detail-section">
            <h3>📋 Basic Information</h3>
            <div class="detail-content">
                <p><strong>Email:</strong> ${fields.email || "N/A"}</p>
                <p><strong>Phone:</strong> ${fields.number || "N/A"}</p>
                <p><strong>Profession:</strong> ${
                  fields.profession || "N/A"
                }</p>
            </div>
        </div>
        <div class="detail-section">
            <h3>🎓 Education</h3>
            <div class="detail-content">
                <p>${fields.education || "N/A"}</p>
            </div>
        </div>
        <div class="detail-section">
            <h3>💼 Experience</h3>
            <div class="detail-content">
                <p>${fields.Experience || "N/A"}</p>
            </div>
        </div>
        <div class="detail-section">
            <h3>🛠️ Skills</h3>
            <div class="detail-content">
                ${
                  fields.skills
                    ? fields.skills
                        .split(",")
                        .map(
                          (skill) => `<span class="tag">${skill.trim()}</span>`
                        )
                        .join("")
                    : "N/A"
                }
            </div>
        </div>
        <div class="detail-section">
            <h3>🚀 Projects</h3>
            <div class="detail-content">
                <p>${fields.Project || "N/A"}</p>
            </div>
        </div>
        <div class="detail-section">
            <h3>🎤 Interview URL</h3>
            <div class="detail-content">
                ${
                  fields.Interview_url
                    ? `<a href="${fields.Interview_url}" target="_blank" style="color: #667eea; text-decoration: none; font-weight: 600;">${fields.Interview_url}</a>`
                    : "<p>N/A</p>"
                }
            </div>
        </div>
    `;

  if (fields.PrimarySkillsQuestions) {
    html += createQuestionSection(
      "Primary Skills Questions",
      fields.PrimarySkillsQuestions
    );
  }
  if (fields.SecondarySkillsQuestions) {
    html += createQuestionSection(
      "Secondary Skills Questions",
      fields.SecondarySkillsQuestions
    );
  }
  if (fields.ProjectBasedQuestions) {
    html += createQuestionSection(
      "Project-Based Questions",
      fields.ProjectBasedQuestions
    );
  }
  if (fields.ScenarioBasedQuestions) {
    html += createQuestionSection(
      "Scenario-Based Questions",
      fields.ScenarioBasedQuestions
    );
  }
  if (fields.DebuggingQuestions) {
    html += createQuestionSection(
      "Debugging Questions",
      fields.DebuggingQuestions
    );
  }

  // Add regenerate button at the bottom
  html += `
        <div class="modal-actions">
            <button class="regenerate-interview-btn" onclick="openRegenerateModal(currentUser)">
                🔄 Regenerate Interview Questions
            </button>
        </div>
    `;

  modalBody.innerHTML = html;
  modal.classList.add("show");
}

// Create Question Section
function createQuestionSection(title, questions) {
  const questionList = questions.split(/\d+\.\s/).filter((q) => q.trim());

  return `
        <div class="detail-section">
            <h3>❓ ${title}</h3>
            <div class="detail-content">
                <div class="question-list">
                    ${questionList
                      .map(
                        (q, i) =>
                          `<div class="question-item"><strong>Q${
                            i + 1
                          }:</strong> ${q.trim()}</div>`
                      )
                      .join("")}
                </div>
            </div>
        </div>
    `;
}

// Close Modal
function closeModal() {
  document.getElementById("modal").classList.remove("show");
}

// Update Statistics
function updateStats() {
  document.getElementById("totalUsers").textContent = allUsers.length;

  let totalQuestions = 0;
  allUsers.forEach((user) => {
    const fields = user.fields || user;
    [
      "PrimarySkillsQuestions",
      "SecondarySkillsQuestions",
      "ProjectBasedQuestions",
      "ScenarioBasedQuestions",
      "DebuggingQuestions",
    ].forEach((key) => {
      if (fields[key]) {
        totalQuestions += fields[key]
          .split(/\d+\.\s/)
          .filter((q) => q.trim()).length;
      }
    });
  });
  document.getElementById("totalQuestions").textContent = totalQuestions;
}

// Search Functionality
document.getElementById("searchInput").addEventListener("input", (e) => {
  const searchTerm = e.target.value.toLowerCase();
  const filtered = allUsers.filter((user) => {
    const fields = user.fields || user;
    return (
      (fields.Name || "").toLowerCase().includes(searchTerm) ||
      (fields.email || "").toLowerCase().includes(searchTerm) ||
      (fields.skills || "").toLowerCase().includes(searchTerm) ||
      (fields.profession || "").toLowerCase().includes(searchTerm)
    );
  });
  displayUsers(filtered);
});

// Export Data to CSV
function exportData() {
  const csv = convertToCSV(allUsers);
  const blob = new Blob([csv], { type: "text/csv" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `candidates_${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
}

function convertToCSV(data) {
  const headers = [
    "Name",
    "Email",
    "Phone",
    "Profession",
    "Education",
    "Experience",
    "Skills",
  ];
  let csv = headers.join(",") + "\n";

  data.forEach((user) => {
    const fields = user.fields || user;
    const row = [
      fields.Name || "",
      fields.email || "",
      fields.number || "",
      fields.profession || "",
      (fields.education || "").replace(/,/g, ";"),
      (fields.Experience || "").replace(/,/g, ";"),
      (fields.skills || "").replace(/,/g, ";"),
    ];
    csv += row.map((field) => `"${field}"`).join(",") + "\n";
  });

  return csv;
}

// Delete User
async function deleteUser(user) {
  const name = (user.fields && user.fields.Name) || "Unknown";
  if (
    confirm(
      `Are you sure you want to delete candidate "${name}"? This action cannot be undone.`
    )
  ) {
    try {
      const response = await fetch(
        `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${AIRTABLE_TABLE_ID}/${user.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${AIRTABLE_API_KEY}`,
          },
        }
      );
      if (!response.ok) {
        throw new Error("Failed to delete candidate: " + response.statusText);
      }
      alert(`Candidate "${name}" deleted successfully.`);
      await loadUserData();
    } catch (error) {
      alert("Error deleting candidate: " + error.message);
      console.error("Delete error:", error);
    }
  }
}

async function deleteUserById(id) {
  try {
    await fetch(
      `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${AIRTABLE_TABLE_ID}/${id}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${AIRTABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error deleting user:", error);
  }
}

async function deleteSelected() {
  const checkedBoxes = document.querySelectorAll(
    ".select-user-checkbox:checked"
  );

  if (checkedBoxes.length === 0) {
    alert("âš  No users selected.");
    return;
  }

  if (
    !confirm(
      `Are you sure you want to delete ${checkedBoxes.length} selected users?`
    )
  )
    return;

  for (const box of checkedBoxes) {
    await deleteUserById(box.dataset.id);
  }

  alert("âœ“ Selected users deleted.");
  loadUserData();
}

async function deleteAll() {
  if (!confirm("âš ï¸  This will delete ALL users. Proceed?")) return;

  const allBoxes = document.querySelectorAll(".select-user-checkbox");

  for (const box of allBoxes) {
    await deleteUserById(box.dataset.id);
  }

  alert("ðŸ—‘ï¸  All users deleted.");
  loadUserData();
}

// Edit User
function editUser(user) {
  currentUser = user;
  const fields = user.fields || {};

  document.getElementById("editName").value = fields.Name || "";
  document.getElementById("editEmail").value = fields.email || "";
  document.getElementById("editPhone").value = fields.number || "";
  document.getElementById("editProfession").value = fields.profession || "";
  document.getElementById("editEducation").value = fields.education || "";
  document.getElementById("editExperience").value = fields.Experience || "";
  document.getElementById("editSkills").value = fields.skills || "";
  document.getElementById("editProjects").value = fields.Project || "";
  document.getElementById("editInterviewURL").value =
    fields.Interview_url || "";

  document.getElementById("editError").textContent = "";
  document.getElementById("editError").classList.remove("show");

  document.getElementById("editModal").classList.add("show");
}

function closeEditModal() {
  document.getElementById("editModal").classList.remove("show");
}

document
  .getElementById("editForm")
  .addEventListener("submit", async function (e) {
    e.preventDefault();

    const errorElement = document.getElementById("editError");
    errorElement.textContent = "";
    errorElement.classList.remove("show");

    const formData = {
      fields: {
        Name: document.getElementById("editName").value.trim(),
        email: document.getElementById("editEmail").value.trim(),
        number: document.getElementById("editPhone").value.trim(),
        profession: document.getElementById("editProfession").value.trim(),
        education: document.getElementById("editEducation").value.trim(),
        Experience: document.getElementById("editExperience").value.trim(),
        skills: document.getElementById("editSkills").value.trim(),
        Project: document.getElementById("editProjects").value.trim(),
        Interview_url: document.getElementById("editInterviewURL").value.trim(),
      },
    };

    if (!formData.fields.Name) {
      errorElement.textContent = "Name is required.";
      errorElement.classList.add("show");
      return;
    }
    if (!formData.fields.email) {
      errorElement.textContent = "Email is required.";
      errorElement.classList.add("show");
      return;
    }

    try {
      const response = await fetch(
        `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${AIRTABLE_TABLE_ID}/${currentUser.id}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${AIRTABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Failed to update candidate: ${errorText || response.statusText}`
        );
      }

      alert("Candidate updated successfully.");
      closeEditModal();
      await loadUserData();
    } catch (error) {
      errorElement.textContent = error.message || "Error updating candidate.";
      errorElement.classList.add("show");
      console.error("Update error:", error);
    }
  });

// Upload Modal Functions
function openUploadModal() {
  document.getElementById("uploadModal").classList.add("show");
  resetUploadForm();
}

function closeUploadModal() {
  document.getElementById("uploadModal").classList.remove("show");
  resetUploadForm();
}

function resetUploadForm() {
  selectedFile = null;
  document.getElementById("fileInputModal").value = "";
  document.getElementById("fileInfoModal").classList.remove("show");
  document.getElementById("generateBtnModal").classList.remove("show");
  document.getElementById("loadingModal").classList.remove("show");
  document.getElementById("successMessage").classList.remove("show");
  document.getElementById("errorMessage").classList.remove("show");
}

const uploadAreaModal = document.getElementById("uploadAreaModal");
const fileInputModal = document.getElementById("fileInputModal");
const fileInfoModal = document.getElementById("fileInfoModal");
const fileNameModal = document.getElementById("fileNameModal");
const removeBtnModal = document.getElementById("removeBtnModal");
const generateBtnModal = document.getElementById("generateBtnModal");

uploadAreaModal.addEventListener("click", () => fileInputModal.click());

uploadAreaModal.addEventListener("dragover", (e) => {
  e.preventDefault();
  uploadAreaModal.classList.add("dragover");
});

uploadAreaModal.addEventListener("dragleave", () => {
  uploadAreaModal.classList.remove("dragover");
});

uploadAreaModal.addEventListener("drop", (e) => {
  e.preventDefault();
  uploadAreaModal.classList.remove("dragover");
  const files = e.dataTransfer.files;
  if (files.length > 0) {
    handleFileUpload(files[0]);
  }
});

fileInputModal.addEventListener("change", (e) => {
  if (e.target.files.length > 0) {
    handleFileUpload(e.target.files[0]);
  }
});

removeBtnModal.addEventListener("click", () => {
  selectedFile = null;
  fileInputModal.value = "";
  fileInfoModal.classList.remove("show");
  generateBtnModal.classList.remove("show");
  document.getElementById("errorMessage").classList.remove("show");
});

function handleFileUpload(file) {
  const validTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];
  const maxSize = 10 * 1024 * 1024;

  if (!validTypes.includes(file.type)) {
    showUploadError("Please upload a PDF, DOC, or DOCX file.");
    return;
  }

  if (file.size > maxSize) {
    showUploadError("File size must be less than 10MB.");
    return;
  }

  selectedFile = file;
  fileNameModal.textContent = file.name;
  fileInfoModal.classList.add("show");
  generateBtnModal.classList.add("show");
  document.getElementById("errorMessage").classList.remove("show");
}

generateBtnModal.addEventListener("click", async () => {
  if (!selectedFile) return;

  const formData = new FormData();
  formData.append("file", selectedFile);

  const loadingModalElement = document.getElementById("loadingModal");
  const successMessageElement = document.getElementById("successMessage");
  const errorMessageElement = document.getElementById("errorMessage");

  loadingModalElement.classList.add("show");
  generateBtnModal.disabled = true;
  errorMessageElement.classList.remove("show");
  successMessageElement.classList.remove("show");

  try {
    const webhookPromise = fetch(
      "https://n8n.intelligens.app/webhook/Resume_extract_copy",
      {
        method: "POST",
        body: formData,
        mode: "cors",
        credentials: "omit",
      }
    );

    const minWaitPromise = new Promise((resolve) => setTimeout(resolve, 30000));

    const [response] = await Promise.all([webhookPromise, minWaitPromise]);

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      throw new Error(
        `Server error (${response.status}): ${
          errorText || "Failed to process resume"
        }`
      );
    }

    let data;
    try {
      data = await response.json();
    } catch (e) {
      data = { success: true };
    }

    console.log("Resume processed successfully:", data);

    loadingModalElement.classList.remove("show");
    successMessageElement.classList.add("show");

    setTimeout(async () => {
      successMessageElement.classList.remove("show");
      await loadUserData();
      setTimeout(() => {
        closeUploadModal();
      }, 500);
    }, 2000);
  } catch (err) {
    console.error("Error details:", err);
    loadingModalElement.classList.remove("show");
    showUploadError(
      err.message ||
        "An error occurred while processing the resume. Please check your connection and try again."
    );
  } finally {
    generateBtnModal.disabled = false;
  }
});

function showUploadError(message) {
  const errorElement = document.getElementById("errorMessage");
  errorElement.textContent = message;
  errorElement.classList.add("show");
}

// Fullscreen Textarea Functions
function expandTextarea(id) {
  currentTextarea = document.getElementById(id);
  const overlay = document.getElementById("fullscreenOverlay");
  const overlayTextarea = document.getElementById("fullscreenTextarea");

  overlayTextarea.value = currentTextarea.value;
  overlay.style.display = "block";

  overlayTextarea.focus();
  overlayTextarea.selectionStart = overlayTextarea.selectionEnd =
    overlayTextarea.value.length;

  document.body.style.overflow = "hidden";
}

function closeFullscreen() {
  const overlay = document.getElementById("fullscreenOverlay");
  const overlayTextarea = document.getElementById("fullscreenTextarea");

  if (currentTextarea) {
    currentTextarea.value = overlayTextarea.value;
  }

  overlay.style.display = "none";
  currentTextarea = null;

  document.body.style.overflow = "";
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeFullscreen();
});

// Modal Click Outside to Close
window.onclick = (e) => {
  const modal = document.getElementById("modal");
  if (e.target === modal) {
    closeModal();
  }
  const uploadModal = document.getElementById("uploadModal");
  if (e.target === uploadModal) {
    closeUploadModal();
  }
  const loginCodeModal = document.getElementById("loginCodeModal");
  if (e.target === loginCodeModal) {
    closeLoginCodeModal();
  }
  const regenerateModal = document.getElementById("regenerateModal");
  if (e.target === regenerateModal) {
    closeRegenerateModal();
  }
};

// Regenerate Interview Questions Functions
function openRegenerateModal(user) {
  currentUser = user;
  const modal = document.getElementById("regenerateModal");
  const currentQuestionsDiv = document.getElementById("currentQuestions");

  // Display current questions
  let html = '<div class="questions-container">';
  const fields = user.fields || user;
  const questionTypes = [
    { key: "PrimarySkillsQuestions", title: "Primary Skills Questions" },
    { key: "SecondarySkillsQuestions", title: "Secondary Skills Questions" },
    { key: "ProjectBasedQuestions", title: "Project-Based Questions" },
    { key: "ScenarioBasedQuestions", title: "Scenario-Based Questions" },
    { key: "DebuggingQuestions", title: "Debugging Questions" },
  ];

  questionTypes.forEach((type) => {
    if (fields[type.key]) {
      const questions = fields[type.key]
        .split(/\d+\.\s/)
        .filter((q) => q.trim());
      html += `
                <div class="question-type-section">
                    <h4>${type.title}</h4>
                    <div class="question-list">
                        ${questions
                          .map(
                            (q, i) =>
                              `<div class="question-item"><strong>Q${
                                i + 1
                              }:</strong> ${q.trim()}</div>`
                          )
                          .join("")}
                    </div>
                </div>
            `;
    }
  });
  html += "</div>";
  currentQuestionsDiv.innerHTML = html;

  // Reset form
  document.getElementById("regeneratePrompt").value = "";
  document.getElementById("regenerateError").textContent = "";
  document.getElementById("regenerateError").classList.remove("show");
  document.getElementById("regenerateLoading").classList.remove("show");
  document.getElementById("regenerateSuccess").classList.remove("show");

  modal.classList.add("show");
}

function closeRegenerateModal() {
  document.getElementById("regenerateModal").classList.remove("show");
}

document.getElementById("regenerateBtn").addEventListener("click", async () => {
  const prompt = document.getElementById("regeneratePrompt").value.trim();
  if (!prompt) {
    showRegenerateError("Please enter a prompt for regenerating questions.");
    return;
  }

  const loadingElement = document.getElementById("regenerateLoading");
  const successElement = document.getElementById("regenerateSuccess");
  const errorElement = document.getElementById("regenerateError");

  loadingElement.classList.add("show");
  document.getElementById("regenerateBtn").disabled = true;
  errorElement.classList.remove("show");
  successElement.classList.remove("show");

  try {
    const formData = new FormData();
    formData.append("user_id", currentUser.id);
    formData.append("prompt", prompt);

    const response = await fetch(
      "https://n8n.intelligens.app/webhook/regenerate-questions",
      {
        method: "POST",
        body: formData,
        mode: "cors",
        credentials: "omit",
      }
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      throw new Error(
        `Server error (${response.status}): ${
          errorText || "Failed to regenerate questions"
        }`
      );
    }

    let data;
    try {
      data = await response.json();
    } catch (e) {
      data = { success: true };
    }

    console.log("Questions regenerated successfully:", data);

    loadingElement.classList.remove("show");
    successElement.classList.add("show");

    // Wait for success message
    await new Promise((resolve) => setTimeout(resolve, 2000));
    successElement.classList.remove("show");

    // Close regenerate modal
    closeRegenerateModal();

    // Show loading in main modal
    const mainModal = document.getElementById("modal");
    const modalBody = document.getElementById("modalBody");
    if (mainModal.classList.contains("show")) {
      modalBody.innerHTML = `
                <div style="text-align: center; padding: 40px;">
                    <div class="spinner"></div>
                    <p style="margin-top: 20px; color: #667eea; font-weight: 600;">Refreshing updated questions...</p>
                </div>
            `;
    }

    // Wait for Airtable to update (increase this if needed)
    await new Promise((resolve) => setTimeout(resolve, 3000));

    // Reload data from Airtable
    await loadUserData();

    // Find the updated user in the new data
    const updatedUser = allUsers.find((u) => u.id === currentUser.id);

    // Update the details modal with new questions
    if (mainModal.classList.contains("show") && updatedUser) {
      currentUser = updatedUser;
      viewDetails(updatedUser);
    }
  } catch (err) {
    console.error("Error regenerating questions:", err);
    loadingElement.classList.remove("show");
    showRegenerateError(
      err.message ||
        "An error occurred while regenerating questions. Please check your connection and try again."
    );
  } finally {
    document.getElementById("regenerateBtn").disabled = false;
  }
});

function showRegenerateError(message) {
  const errorElement = document.getElementById("regenerateError");
  errorElement.textContent = message;
  errorElement.classList.add("show");
}

// Login Code Modal Functions
function openLoginCodeModal() {
  document.getElementById("loginCodeModal").classList.add("show");
  document.getElementById("candidateName").value = "";
  document.getElementById("generatedCodeContainer").style.display = "none";
  document.getElementById("loginCodeError").textContent = "";
  document.getElementById("loginCodeError").classList.remove("show");
}

function closeLoginCodeModal() {
  document.getElementById("loginCodeModal").classList.remove("show");
}

async function generateLoginCode() {
  const candidateName = document.getElementById("candidateName").value.trim();
  const generateBtn = document.getElementById("generateCodeBtn");
  const errorElement = document.getElementById("loginCodeError");
  const codeContainer = document.getElementById("generatedCodeContainer");
  const displayCode = document.getElementById("displayCode");

  generateBtn.disabled = true;
  generateBtn.textContent = "Generating...";
  errorElement.textContent = "";
  errorElement.classList.remove("show");
  codeContainer.style.display = "none";

  try {
    const response = await fetch(`http://localhost:8000/api/code/generate-code`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ candidate_name: candidateName || "Candidate" }),
    });

    if (!response.ok) {
      throw new Error("Failed to generate login code");
    }

    const data = await response.json();
    displayCode.textContent = data.code;
    codeContainer.style.display = "block";
  } catch (error) {
    console.error("Error generating code:", error);
    errorElement.textContent = error.message || "Error generating code";
    errorElement.classList.add("show");
  } finally {
    generateBtn.disabled = false;
    generateBtn.textContent = "Generate Code";
  }
}

function copyCode() {
  const code = document.getElementById("displayCode").textContent;
  navigator.clipboard.writeText(code).then(() => {
    const copyBtn = document.querySelector("#generatedCodeContainer button");
    const originalText = copyBtn.textContent;
    copyBtn.textContent = "Copied!";
    setTimeout(() => {
      copyBtn.textContent = originalText;
    }, 2000);
  });
}

// Load data on page load
loadUserData();

// Load Recordings from Backend
async function loadRecordings() {
  const recordingsGrid = document.getElementById("recordingsGrid");
  
  if (!recordingsGrid) {
    return; // Grid not present on this page
  }
  
  try {
    const response = await fetch(`/api/recordings`);
    
    if (!response.ok) {
      throw new Error("Failed to fetch recordings");
    }
    
    const data = await response.json();
    const recordings = data.recordings || [];
    
    if (recordings.length === 0) {
      recordingsGrid.innerHTML = `
        <div class="empty-state" style="grid-column: 1/-1;">
          <div class="empty-state-icon">🎥</div>
          <h3>No Recordings Yet</h3>
          <p>Interview recordings will appear here once candidates complete their sessions.</p>
        </div>
      `;
      return;
    }
    
    recordingsGrid.innerHTML = recordings.map(rec => createRecordingCard(rec)).join("");
  } catch (error) {
    console.error("Error loading recordings:", error);
    recordingsGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1/-1;">
        <div class="empty-state-icon">⚠️</div>
        <h3>Error Loading Recordings</h3>
        <p>Failed to load recordings. Please refresh the page.</p>
      </div>
    `;
  }
}

// Create Recording Card HTML
function createRecordingCard(recording) {
  const date = recording.created_at 
    ? new Date(recording.created_at).toLocaleString() 
    : "Unknown date";
  
  const candidateName = recording.candidate_name || "Unknown Candidate";
  const initials = candidateName
    .split(" ")
    .map(n => n[0])
    .join("")
    .toUpperCase()
    .substring(0, 2);
  
  return `
    <div class="user-card recording-card" data-recording-id="${recording.id}">
      <div class="user-header">
        <div class="avatar">${initials}</div>
        <div class="user-info">
          <h3>${candidateName}</h3>
          <div class="user-profession">Interview Recording</div>
        </div>
      </div>
      <div class="info-row">
        <span class="info-icon">📅</span>
        <span>${date}</span>
      </div>
      <div class="info-row">
        <span class="info-icon">📁</span>
        <span>${recording.filename}</span>
      </div>
      <div id="video-container-${recording.id}" style="margin-top: 15px; position: relative; min-height: 200px; background: #1e293b; border-radius: 12px; display: flex; align-items: center; justify-content: center;">
        <button 
          class="play-preview-btn" 
          onclick="loadAndPlayRecording('${recording.id}')"
          style="background: linear-gradient(135deg, #667eea, #764ba2); border: none; color: white; width: 60px; height: 60px; border-radius: 50%; font-size: 1.8rem; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4); transition: all 0.3s ease;">
          <span>▶️</span>
        </button>
      </div>
      <div class="action-buttons" style="margin-top: 15px;">
        <button class="delete-btn" onclick="deleteRecording('${recording.id}', '${recording.filename}')">Delete</button>
      </div>
    </div>
  `;
}

// Load and Play Recording on Demand
async function loadAndPlayRecording(recordingId) {
  const container = document.getElementById(`video-container-${recordingId}`);
  
  if (!container) {
    console.error(`Container not found for recording ${recordingId}`);
    return;
  }
  
  // Show loading state
  container.innerHTML = `
    <div style="color: white; text-align: center;">
      <div class="spinner" style="border: 4px solid rgba(255,255,255,0.3); border-top-color: #667eea; width: 40px; height: 40px; margin: 0 auto 10px;"></div>
      <p>Loading recording...</p>
    </div>
  `;
  
  // Construct the recording URL directly (backend streams the video)
  const recordingUrl = `/api/recordings/${recordingId}`;
  
  // Replace loading state with video player
  // The browser will handle loading the video naturally
  container.innerHTML = `
    <video 
      controls 
      preload="metadata"
      style="width: 100%; border-radius: 12px; background: #000; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);"
      src="${recordingUrl}"
      onloadeddata="this.play()"
      onerror="handleVideoError('${recordingId}')">
      Your browser does not support video playback.
    </video>
  `;
}

// Handle video loading errors
function handleVideoError(recordingId) {
  const container = document.getElementById(`video-container-${recordingId}`);
  if (!container) return;
  
  container.innerHTML = `
    <div style="color: #ef4444; text-align: center; padding: 20px;">
      <p style="margin-bottom: 15px;">❌ Failed to load recording</p>
      <button 
        class="play-preview-btn" 
        onclick="loadAndPlayRecording('${recordingId}')"
        style="background: linear-gradient(135deg, #667eea, #764ba2); border: none; color: white; padding: 15px 30px; border-radius: 50px; cursor: pointer;">
        🔄 Try Again
      </button>
    </div>
  `;
}

// Call loadRecordings on page load
loadRecordings();

// Delete Recording Function
async function deleteRecording(recordingId, filename) {
  if (!confirm(`Are you sure you want to delete this recording?\n\nFilename: ${filename}\n\nThis action cannot be undone.`)) {
    return;
  }
  
  try {
    const response = await fetch(`/api/recordings/${recordingId}`, {
      method: 'DELETE'
    });
    
    if (!response.ok) {
      throw new Error('Failed to delete recording');
    }
    
    const data = await response.json();
    alert(`✅ Recording deleted successfully!\n\n${data.filename}`);
    
    // Reload recordings
    loadRecordings();
  } catch (error) {
    console.error('Error deleting recording:', error);
    alert('❌ Error deleting recording. Please try again.');
  }
}
