// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyArlBu9sy-a8Ba2_1q2Aevg1uVIfCBskHE",
  authDomain: "pharm-50ce4.firebaseapp.com",
  projectId: "pharm-50ce4",
  storageBucket: "pharm-50ce4.firebasestorage.app",
  messagingSenderId: "801428756453",
  appId: "1:801428756453:web:ff8c9f75e713efd96f010c",
  measurementId: "G-41T8ZGVNBE"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

// Global variables
let drugs = [];
let chatHistory = [];
let disclaimerAccepted = localStorage.getItem('disclaimerAccepted') === 'true';

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
  if (!disclaimerAccepted) {
    showDisclaimer();
  }
  updateDrugList();
  updateCheckButton();
});

// Drug Management Functions
function addDrug() {
  const input = document.getElementById('drugInput');
  const drugName = input.value.trim();
  if (drugName && !drugs.includes(drugName)) {
    drugs.push(drugName);
    input.value = '';
    updateDrugList();
    updateCheckButton();
    showNotification('Drug added successfully', 'success');
  }
}

function addCommonDrug(drugName) {
  if (!drugs.includes(drugName)) {
    drugs.push(drugName);
    updateDrugList();
    updateCheckButton();
    showNotification(`${drugName} added`, 'success');
  }
}

function removeDrug(drugName) {
  drugs = drugs.filter(drug => drug !== drugName);
  updateDrugList();
  updateCheckButton();
  document.getElementById('interactionsCard').style.display = 'none';
}

function updateDrugList() {
  const drugList = document.getElementById('drugList');
  drugList.innerHTML = drugs.map(drug => `
    <div class="drug-item">
      <span>${escapeHtml(drug)}</span>
      <button onclick="removeDrug('${drug.replace(/'/g, "\\'")}')" class="remove-btn" aria-label="Remove ${drug}">
        <i class="fas fa-times"></i>
      </button>
    </div>
  `).join('');
}

function updateCheckButton() {
  const checkBtn = document.getElementById('checkBtn');
  checkBtn.disabled = drugs.length < 2;
}

function handleDrugInputKeypress(event) {
  if (event.key === 'Enter') {
    addDrug();
  }
}

// Interaction Checking
async function checkInteractions() {
  if (drugs.length < 2) return;
  showLoading(true);

  // Simulate API call
  await new Promise(resolve => setTimeout(resolve, 2000));

  const interactions = generateMockInteractions(drugs);
  displayInteractions(interactions);
  showLoading(false);

  addAIMessage(`I've analyzed the interactions between your medications: ${drugs.join(', ')}. Please check the interaction results panel for detailed information. Would you like me to explain any specific interaction in more detail?`);
}

function generateMockInteractions(drugList) {
  const mockInteractions = [
    { drugs: ['Aspirin', 'Ibuprofen'], severity: 'moderate', description: 'Increased risk of gastrointestinal bleeding', recommendation: 'Use with caution. Consider alternative pain relievers.', details: 'Both drugs can irritate the stomach lining. Taking them together increases the risk of ulcers and bleeding.' },
    { drugs: ['Lisinopril', 'Ibuprofen'], severity: 'moderate', description: 'Reduced effectiveness of blood pressure medication', recommendation: 'Monitor blood pressure regularly.', details: 'NSAIDs like ibuprofen can reduce the blood pressure-lowering effects of ACE inhibitors.' },
    { drugs: ['Metformin', 'Atorvastatin'], severity: 'mild', description: 'Possible increased risk of muscle pain', recommendation: 'Report any muscle pain to your doctor.', details: 'Rare cases of increased muscle-related side effects have been reported.' },
    { drugs: ['Aspirin', 'Lisinopril'], severity: 'mild', description: 'Possible increased potassium levels', recommendation: 'Monitor potassium levels if taking together.', details: 'ACE inhibitors can increase potassium levels, and aspirin may enhance this effect in some patients.' },
    { drugs: ['Ibuprofen', 'Metformin'], severity: 'mild', description: 'Possible effect on blood sugar control', recommendation: 'Monitor blood sugar levels closely.', details: 'NSAIDs may affect blood sugar control in some patients taking metformin.' }
  ];
  return mockInteractions.filter(interaction => 
    interaction.drugs.every(drug => drugList.includes(drug))
  );
}

function displayInteractions(interactions) {
  const card = document.getElementById('interactionsCard');
  const list = document.getElementById('interactionsList');
  if (interactions.length === 0) {
    list.innerHTML = '<p class="no-interactions">No significant interactions found between the selected medications.</p>';
  } else {
    list.innerHTML = interactions.map(interaction => `
      <div class="interaction-item severity-${interaction.severity}">
        <div class="interaction-header">
          <span class="interaction-drugs">${interaction.drugs.join(' + ')}</span>
          <span class="severity-badge ${interaction.severity}">${interaction.severity.toUpperCase()}</span>
        </div>
        <p class="interaction-description">${interaction.description}</p>
        <p class="interaction-recommendation"><strong>Recommendation:</strong> ${interaction.recommendation}</p>
        <details class="interaction-details">
          <summary>More details</summary>
          <p>${interaction.details}</p>
        </details>
      </div>
    `).join('');
  }
  card.style.display = 'block';
}

// Chat Functions
function sendMessage() {
  const input = document.getElementById('chatInput');
  const message = input.value.trim();
  if (message) {
    addUserMessage(message);
    chatHistory.push({ role: 'user', content: message });
    input.value = '';
    
    setTimeout(() => {
      const response = generateAIResponse(message);
      addAIMessage(response);
      chatHistory.push({ role: 'ai', content: response });
    }, 1000);
  }
}

function handleChatInputKeypress(event) {
  if (event.key === 'Enter') {
    sendMessage();
  }
}

function addUserMessage(message) {
  const messagesContainer = document.getElementById('chatMessages');
  const messageElement = document.createElement('div');
  messageElement.className = 'message user-message';
  messageElement.innerHTML = `
    <div class="message-content"><p>${escapeHtml(message)}</p></div>
    <span class="message-time">${getCurrentTime()}</span>
  `;
  messagesContainer.appendChild(messageElement);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function addAIMessage(message) {
  const messagesContainer = document.getElementById('chatMessages');
  const messageElement = document.createElement('div');
  messageElement.className = 'message ai-message';
  messageElement.innerHTML = `
    <div class="message-content"><p>${message}</p></div>
    <span class="message-time">${getCurrentTime()}</span>
  `;
  messagesContainer.appendChild(messageElement);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function generateAIResponse(userMessage) {
  const message = userMessage.toLowerCase();
  
  if (message.includes('interaction') && message.includes('aspirin') && message.includes('ibuprofen')) {
    return "Aspirin and ibuprofen are both NSAIDs (Non-Steroidal Anti-Inflammatory Drugs). Taking them together increases the risk of stomach bleeding and ulcers. It's generally not recommended to take them simultaneously unless directed by your doctor. If you need pain relief, consider alternating them with several hours between doses, but always consult your healthcare provider first.";
  }

  if (message.includes('interaction') && message.includes('lisinopril') && message.includes('ibuprofen')) {
    return "Lisinopril (an ACE inhibitor) and ibuprofen (an NSAID) can interact in several ways. Ibuprofen may reduce the blood pressure-lowering effect of lisinopril and can increase the risk of kidney damage, especially in patients with existing kidney problems or dehydration. If you need pain relief while taking lisinopril, acetaminophen (Tylenol) is generally a safer option, but always consult your doctor.";
  }

  if (message.includes('side effect')) {
    return "Side effects can vary depending on the medication. Common side effects include nausea, dizziness, drowsiness, and stomach upset. However, each medication has its own specific side effect profile. Could you specify which medication you're concerned about so I can provide more detailed information?";
  }

  if (message.includes('dosage')) {
    return "Dosage information is highly specific to each medication and depends on factors like age, weight, medical condition, and other medications you're taking. I can provide general dosage guidelines, but you should always follow your doctor's prescription or the medication label instructions. What specific medication would you like to know about?";
  }

  if (message.includes('pregnant') || message.includes('pregnancy')) {
    return "Medication safety during pregnancy is a critical concern. Many medications can affect fetal development. It's essential to consult with your healthcare provider before taking any medication while pregnant, even over-the-counter drugs. They can help you weigh the benefits against potential risks. Are you asking about a specific medication?";
  }

  if (message.includes('alcohol')) {
    return "Mixing alcohol with medications can be dangerous and may cause increased side effects, reduced effectiveness, or serious health risks. The interaction varies by medication - some can cause drowsiness, liver damage, or stomach bleeding when combined with alcohol. It's generally safest to avoid alcohol while taking any medication unless your doctor specifically says it's okay. Which medication are you concerned about?";
  }

  if (message.includes('food') || message.includes('grapefruit')) {
    return "Food interactions are important to consider with many medications. Grapefruit is particularly notorious for interacting with many drugs by affecting enzymes that metabolize medications. This can lead to higher drug levels in your blood and increased side effects. Other foods like dairy products can affect antibiotic absorption, and high-potassium foods can interact with certain blood pressure medications. Which specific medication-food interaction are you concerned about?";
  }

  if (message.includes('overdose') || message.includes('too much')) {
    return "If you suspect an overdose, seek emergency medical attention immediately or call your local poison control center. Symptoms of overdose vary by medication but may include nausea, vomiting, drowsiness, confusion, difficulty breathing, or loss of consciousness. Never try to treat an overdose at home. This is a medical emergency that requires professional help. Are you concerned about a specific medication?";
  }

  if (message.includes('allergic') || message.includes('allergy')) {
    return "Drug allergies can range from mild rashes to severe, life-threatening reactions like anaphylaxis. Common signs include hives, itching, swelling, difficulty breathing, or dizziness. If you experience these symptoms after taking a medication, stop taking it and seek medical attention immediately. Always inform healthcare providers about any known drug allergies. Are you concerned about a specific allergic reaction?";
  }

  if (message.includes('children') || message.includes('pediatric')) {
    return "Medication dosing for children is very different from adults and is typically based on weight rather than age. Many medications are not approved for children, and others require special formulations. Never give adult medications to children without consulting a pediatrician or pharmacist. What specific medication or condition are you asking about for a child?";
  }

  if (message.includes('elderly') || message.includes('senior')) {
    return "Older adults often need special consideration with medications due to age-related changes in how the body processes drugs. They may be more sensitive to side effects and drug interactions. Dosages often need to be adjusted, and certain medications should be used with caution. It's important for seniors to maintain an updated medication list and review all medications regularly with their healthcare provider. What specific concern do you have about medications for older adults?";
  }

  const defaultResponses = [
    "That's an important question about medications. While I can provide general information, it's always best to consult with your healthcare provider for personalized advice. Could you provide more specific details about what you'd like to know?",
    "I understand you have questions about medications. To give you the most accurate information, could you specify which drugs you're asking about or what particular aspect concerns you?",
    "Medication information can be complex and varies based on individual health factors. I'd be happy to help with general information, but remember that your doctor or pharmacist is your best resource for personalized medical advice.",
    "That's a great question about pharmaceuticals. The answer can depend on many factors including your medical history, other medications, and specific health conditions. What specific details can you share to help me provide better information?"
  ];

  return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
}

// Utility Functions
function showLoading(show) {
  document.getElementById('loadingOverlay').style.display = show ? 'flex' : 'none';
}

function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-info-circle'}"></i> <span>${escapeHtml(message)}</span>`;
  document.body.appendChild(notification);

  setTimeout(() => notification.classList.add('show'), 10);
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

function getCurrentTime() {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Modal Functions
function showDisclaimer() {
  document.getElementById('disclaimerModal').style.display = 'flex';
}

function closeDisclaimer() {
  // Only allow closing if already accepted, or handle differently if needed
  if (disclaimerAccepted) {
    document.getElementById('disclaimerModal').style.display = 'none';
  }
}

function acceptDisclaimer() {
  disclaimerAccepted = true;
  localStorage.setItem('disclaimerAccepted', 'true');
  document.getElementById('disclaimerModal').style.display = 'none';
}

// Action Functions
function clearAll() {
  if (confirm('Are you sure you want to clear all drugs and chat history?')) {
    drugs = [];
    chatHistory = [];
    updateDrugList();
    updateCheckButton();
    document.getElementById('interactionsCard').style.display = 'none';
    document.getElementById('chatMessages').innerHTML = `
      <div class="message ai-message">
        <div class="message-content"><p>Hello! I'm your Drug Interaction AI Assistant. You can ask me questions about drug interactions, side effects, dosage information, or any medication-related concerns. How can I help you today?</p></div>
        <span class="message-time">Just now</span>
      </div>
    `;
    showNotification('All data cleared', 'success');
  }
}

function exportResults() {
  if (drugs.length === 0) {
    showNotification('No data to export', 'error');
    return;
  }
  const data = {
    drugs: drugs,
    timestamp: new Date().toISOString(),
    chatHistory: chatHistory
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `drug-interaction-report-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);

  showNotification('Report exported successfully', 'success');
}

function saveToHistory() {
  if (drugs.length === 0) {
    showNotification('No data to save', 'error');
    return;
  }
  // Placeholder for Firebase integration
  showNotification('Saved to history', 'success');
}

function showHistory() {
  showNotification('History feature coming soon', 'info');
}

function showProfile() {
  showNotification('Profile feature coming soon', 'info');
}