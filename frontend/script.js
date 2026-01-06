const API_BASE = 'http://localhost:8000/api';

let currentSection = 'formateurs';
let formateurs = [];
let promotions = [];
let etudiants = [];
let espaces = [];
let editingId = null;

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    loadAllData();
});

function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const section = item.getAttribute('data-section');
            switchSection(section);
        });
    });
}

function switchSection(sectionName) {
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    document.querySelectorAll('.section').forEach(section => section.classList.remove('active'));
    
    const activeNav = document.querySelector(`[data-section="${sectionName}"]`);
    const activeSection = document.getElementById(`${sectionName}-section`);
    
    if (activeNav) activeNav.classList.add('active');
    if (activeSection) activeSection.classList.add('active');
    
    currentSection = sectionName;

    if (sectionName === 'assign-formateurs') {
        populateAssignEspaceSelects();
        populateAssignFormateurSelect();
    } else if (sectionName === 'assign-etudiants') {
        populateAssignEtudiantEspaceSelects();
        populateAssignPromotionSelects();
    }
}

async function fetchAPI(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: { 'Content-Type': 'application/json' }
    };
    if (body) options.body = JSON.stringify(body);
    
    const response = await fetch(`${API_BASE}${endpoint}`, options);
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Une erreur est survenue');
    }
    return response.json();
}

function showNotification(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<div class="toast-message">${message}</div>`;
    container.appendChild(toast);
    
    setTimeout(() => toast.remove(), 4000);
}

function showModal(content) {
    const modal = document.getElementById('modal');
    const overlay = document.getElementById('modal-overlay');
    modal.innerHTML = content;
    modal.classList.add('active');
    overlay.classList.add('active');
}

function closeModal() {
    const modal = document.getElementById('modal');
    const overlay = document.getElementById('modal-overlay');
    modal.classList.remove('active');
    overlay.classList.remove('active');
    editingId = null;
}

function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePassword(password) {
    return password.length >= 6;
}

async function loadAllData() {
    try {
        await Promise.all([
            loadFormateurs(),
            loadPromotions(),
            loadEtudiants(),
            loadEspaces()
        ]);
    } catch (error) {
        showNotification('Erreur lors du chargement des données', 'error');
        console.error(error);
    }
}

async function loadFormateurs() {
    try {
        formateurs = await fetchAPI('/formateurs');
        renderFormateursList();
    } catch (error) {
        showNotification('Erreur lors du chargement des formateurs', 'error');
        console.error(error);
    }
}

function renderFormateursList() {
    const tbody = document.getElementById('formateurs-tbody');
    tbody.innerHTML = '';
    
    formateurs.forEach(f => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${f.nom_complet}</td>
            <td>${f.email}</td>
            <td>${f.telephone || '-'}</td>
            <td>${f.specialite || '-'}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-secondary btn-small" onclick="editFormateur('${f.id}')">Modifier</button>
                    <button class="btn btn-danger btn-small" onclick="deleteFormateur('${f.id}')">Supprimer</button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function filterFormateurs() {
    const search = document.getElementById('formateurs-search').value.toLowerCase();
    const rows = document.querySelectorAll('#formateurs-tbody tr');
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(search) ? '' : 'none';
    });
}

function openFormateurModal() {
    editingId = null;
    showModal(`
        <div class="modal-header">
            <h2>Nouveau Formateur</h2>
        </div>
        <form onsubmit="saveFormateur(event)">
            <div class="form-group">
                <label>Nom Complet *</label>
                <input type="text" id="formateur-nom" required>
            </div>
            <div class="form-group">
                <label>Email *</label>
                <input type="email" id="formateur-email" required>
            </div>
            <div class="form-group">
                <label>Téléphone</label>
                <input type="tel" id="formateur-tel">
            </div>
            <div class="form-group">
                <label>Spécialité</label>
                <input type="text" id="formateur-specialite">
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Annuler</button>
                <button type="submit" class="btn btn-primary">Enregistrer</button>
            </div>
        </form>
    `);
}

async function editFormateur(id) {
    const formateur = formateurs.find(f => f.id === id);
    if (!formateur) return;
    
    editingId = id;
    showModal(`
        <div class="modal-header">
            <h2>Modifier Formateur</h2>
        </div>
        <form onsubmit="saveFormateur(event)">
            <div class="form-group">
                <label>Nom Complet *</label>
                <input type="text" id="formateur-nom" value="${formateur.nom_complet}" required>
            </div>
            <div class="form-group">
                <label>Email *</label>
                <input type="email" id="formateur-email" value="${formateur.email}" required>
            </div>
            <div class="form-group">
                <label>Téléphone</label>
                <input type="tel" id="formateur-tel" value="${formateur.telephone || ''}">
            </div>
            <div class="form-group">
                <label>Spécialité</label>
                <input type="text" id="formateur-specialite" value="${formateur.specialite || ''}">
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Annuler</button>
                <button type="submit" class="btn btn-primary">Enregistrer</button>
            </div>
        </form>
    `);
}

async function saveFormateur(event) {
    event.preventDefault();
    
    const nom = document.getElementById('formateur-nom').value;
    const email = document.getElementById('formateur-email').value;
    const tel = document.getElementById('formateur-tel').value;
    const specialite = document.getElementById('formateur-specialite').value;
    
    if (!validateEmail(email)) {
        showNotification('Email invalide', 'error');
        return;
    }
    
    const data = {
        nom_complet: nom,
        email: email,
        telephone: tel || null,
        specialite: specialite || null
    };
    
    try {
        if (editingId) {
            await fetchAPI(`/formateurs/${editingId}`, 'PUT', data);
            showNotification('Formateur modifié avec succès');
        } else {
            await fetchAPI('/formateurs', 'POST', data);
            showNotification('Formateur créé avec succès');
        }
        closeModal();
        await loadFormateurs();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function deleteFormateur(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce formateur ?')) return;
    
    try {
        await fetchAPI(`/formateurs/${id}`, 'DELETE');
        showNotification('Formateur supprimé avec succès');
        await loadFormateurs();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function loadPromotions() {
    try {
        promotions = await fetchAPI('/promotions');
        renderPromotionsList();
    } catch (error) {
        showNotification('Erreur lors du chargement des promotions', 'error');
        console.error(error);
    }
}

function renderPromotionsList() {
    const tbody = document.getElementById('promotions-tbody');
    tbody.innerHTML = '';
    
    promotions.forEach(p => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${p.nom}</td>
            <td>${p.annee_debut}</td>
            <td>${p.filiere}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-secondary btn-small" onclick="editPromotion('${p.id}')">Modifier</button>
                    <button class="btn btn-danger btn-small" onclick="deletePromotion('${p.id}')">Supprimer</button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function filterPromotions() {
    const search = document.getElementById('promotions-search').value.toLowerCase();
    const rows = document.querySelectorAll('#promotions-tbody tr');
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(search) ? '' : 'none';
    });
}

function openPromotionModal() {
    editingId = null;
    showModal(`
        <div class="modal-header">
            <h2>Nouvelle Promotion</h2>
        </div>
        <form onsubmit="savePromotion(event)">
            <div class="form-group">
                <label>Nom *</label>
                <input type="text" id="promotion-nom" required>
            </div>
            <div class="form-group">
                <label>Année Début *</label>
                <input type="number" id="promotion-annee" required min="2000" max="2100">
            </div>
            <div class="form-group">
                <label>Filière *</label>
                <input type="text" id="promotion-filiere" required>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Annuler</button>
                <button type="submit" class="btn btn-primary">Enregistrer</button>
            </div>
        </form>
    `);
}

async function editPromotion(id) {
    const promotion = promotions.find(p => p.id === id);
    if (!promotion) return;
    
    editingId = id;
    showModal(`
        <div class="modal-header">
            <h2>Modifier Promotion</h2>
        </div>
        <form onsubmit="savePromotion(event)">
            <div class="form-group">
                <label>Nom *</label>
                <input type="text" id="promotion-nom" value="${promotion.nom}" required>
            </div>
            <div class="form-group">
                <label>Année Début *</label>
                <input type="number" id="promotion-annee" value="${promotion.annee_debut}" required>
            </div>
            <div class="form-group">
                <label>Filière *</label>
                <input type="text" id="promotion-filiere" value="${promotion.filiere}" required>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Annuler</button>
                <button type="submit" class="btn btn-primary">Enregistrer</button>
            </div>
        </form>
    `);
}

async function savePromotion(event) {
    event.preventDefault();
    
    const data = {
        nom: document.getElementById('promotion-nom').value,
        annee_debut: parseInt(document.getElementById('promotion-annee').value),
        filiere: document.getElementById('promotion-filiere').value
    };
    
    try {
        if (editingId) {
            await fetchAPI(`/promotions/${editingId}`, 'PUT', data);
            showNotification('Promotion modifiée avec succès');
        } else {
            await fetchAPI('/promotions', 'POST', data);
            showNotification('Promotion créée avec succès');
        }
        closeModal();
        await loadPromotions();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function deletePromotion(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette promotion ?')) return;
    
    try {
        await fetchAPI(`/promotions/${id}`, 'DELETE');
        showNotification('Promotion supprimée avec succès');
        await loadPromotions();
        await loadEtudiants();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function loadEtudiants() {
    try {
        etudiants = await fetchAPI('/etudiants');
        renderEtudiantsList();
    } catch (error) {
        showNotification('Erreur lors du chargement des étudiants', 'error');
        console.error(error);
    }
}

function renderEtudiantsList() {
    const tbody = document.getElementById('etudiants-tbody');
    tbody.innerHTML = '';
    
    etudiants.forEach(e => {
        const promoNames = e.promotions.map(pid => {
            const promo = promotions.find(p => p.id === pid);
            return promo ? promo.nom : pid;
        });
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${e.nom_complet}</td>
            <td>${e.email}</td>
            <td>${e.matricule}</td>
            <td>${e.telephone || '-'}</td>
            <td>
                ${promoNames.map(name => `<span class="badge badge-primary">${name}</span>`).join('')}
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-secondary btn-small" onclick="editEtudiant('${e.id}')">Modifier</button>
                    <button class="btn btn-danger btn-small" onclick="deleteEtudiant('${e.id}')">Supprimer</button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function filterEtudiants() {
    const search = document.getElementById('etudiants-search').value.toLowerCase();
    const rows = document.querySelectorAll('#etudiants-tbody tr');
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(search) ? '' : 'none';
    });
}

function openEtudiantModal() {
    editingId = null;
    const promosCheckboxes = promotions.map(p => 
        `<div class="checkbox-item">
            <input type="checkbox" id="promo-${p.id}" value="${p.id}">
            <label for="promo-${p.id}">${p.nom}</label>
        </div>`
    ).join('');
    
    showModal(`
        <div class="modal-header">
            <h2>Nouvel Étudiant</h2>
        </div>
        <form onsubmit="saveEtudiant(event)">
            <div class="form-group">
                <label>Nom Complet *</label>
                <input type="text" id="etudiant-nom" required>
            </div>
            <div class="form-group">
                <label>Email *</label>
                <input type="email" id="etudiant-email" required>
            </div>
            <div class="form-group">
                <label>Matricule *</label>
                <input type="text" id="etudiant-matricule" required>
            </div>
            <div class="form-group">
                <label>Téléphone</label>
                <input type="tel" id="etudiant-tel">
            </div>
            <div class="form-group">
                <label>Mot de Passe * (min. 6 caractères)</label>
                <input type="password" id="etudiant-password" required minlength="6">
            </div>
            <div class="form-group">
                <label>Confirmer Mot de Passe *</label>
                <input type="password" id="etudiant-password-confirm" required minlength="6">
            </div>
            <div class="form-group">
                <label>Promotions</label>
                <div class="checkbox-group">
                    ${promosCheckboxes}
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Annuler</button>
                <button type="submit" class="btn btn-primary">Enregistrer</button>
            </div>
        </form>
    `);
}

async function editEtudiant(id) {
    const etudiant = etudiants.find(e => e.id === id);
    if (!etudiant) return;
    
    editingId = id;
    
    const promosCheckboxes = promotions.map(p => {
        const checked = etudiant.promotions.includes(p.id) ? 'checked' : '';
        return `<div class="checkbox-item">
            <input type="checkbox" id="promo-${p.id}" value="${p.id}" ${checked}>
            <label for="promo-${p.id}">${p.nom}</label>
        </div>`;
    }).join('');
    
    showModal(`
        <div class="modal-header">
            <h2>Modifier Étudiant</h2>
        </div>
        <form onsubmit="saveEtudiant(event)">
            <div class="form-group">
                <label>Nom Complet *</label>
                <input type="text" id="etudiant-nom" value="${etudiant.nom_complet}" required>
            </div>
            <div class="form-group">
                <label>Email *</label>
                <input type="email" id="etudiant-email" value="${etudiant.email}" required>
            </div>
            <div class="form-group">
                <label>Matricule *</label>
                <input type="text" id="etudiant-matricule" value="${etudiant.matricule}" required>
            </div>
            <div class="form-group">
                <label>Téléphone</label>
                <input type="tel" id="etudiant-tel" value="${etudiant.telephone || ''}">
            </div>
            <div class="form-group">
                <label>Nouveau Mot de Passe (laisser vide pour ne pas changer)</label>
                <input type="password" id="etudiant-password" minlength="6">
            </div>
            <div class="form-group">
                <label>Confirmer Nouveau Mot de Passe</label>
                <input type="password" id="etudiant-password-confirm" minlength="6">
            </div>
            <div class="form-group">
                <label>Promotions</label>
                <div class="checkbox-group">
                    ${promosCheckboxes}
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Annuler</button>
                <button type="submit" class="btn btn-primary">Enregistrer</button>
            </div>
        </form>
    `);
}

async function saveEtudiant(event) {
    event.preventDefault();
    
    const nom = document.getElementById('etudiant-nom').value;
    const email = document.getElementById('etudiant-email').value;
    const matricule = document.getElementById('etudiant-matricule').value;
    const tel = document.getElementById('etudiant-tel').value;
    const password = document.getElementById('etudiant-password').value;
    const passwordConfirm = document.getElementById('etudiant-password-confirm').value;
    
    if (!validateEmail(email)) {
        showNotification('Email invalide', 'error');
        return;
    }
    
    if (!editingId && !password) {
        showNotification('Le mot de passe est requis', 'error');
        return;
    }
    
    if (password && password !== passwordConfirm) {
        showNotification('Les mots de passe ne correspondent pas', 'error');
        return;
    }
    
    if (password && !validatePassword(password)) {
        showNotification('Le mot de passe doit contenir au moins 6 caractères', 'error');
        return;
    }
    
    const selectedPromos = [];
    promotions.forEach(p => {
        const checkbox = document.getElementById(`promo-${p.id}`);
        if (checkbox && checkbox.checked) {
            selectedPromos.push(p.id);
        }
    });
    
    const data = {
        nom_complet: nom,
        email: email,
        matricule: matricule,
        telephone: tel || null,
        promotions: selectedPromos
    };
    
    if (password) {
        data.mot_de_passe = password;
    }
    
    try {
        if (editingId) {
            await fetchAPI(`/etudiants/${editingId}`, 'PUT', data);
            showNotification('Étudiant modifié avec succès');
        } else {
            await fetchAPI('/etudiants', 'POST', data);
            showNotification('Étudiant créé avec succès');
        }
        closeModal();
        await loadEtudiants();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function deleteEtudiant(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet étudiant ?')) return;
    
    try {
        await fetchAPI(`/etudiants/${id}`, 'DELETE');
        showNotification('Étudiant supprimé avec succès');
        await loadEtudiants();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function loadEspaces() {
    try {
        espaces = await fetchAPI('/espaces');
        renderEspacesList();
    } catch (error) {
        showNotification('Erreur lors du chargement des espaces', 'error');
        console.error(error);
    }
}

function renderEspacesList() {
    const tbody = document.getElementById('espaces-tbody');
    tbody.innerHTML = '';
    
    espaces.forEach(e => {
        const formateurNames = e.formateurs.map(fid => {
            const formateur = formateurs.find(f => f.id === fid);
            return formateur ? formateur.nom_complet : fid;
        });
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${e.nom_matiere}</td>
            <td>${e.code_matiere || '-'}</td>
            <td>${e.coefficient || '-'}</td>
            <td>
                ${formateurNames.slice(0, 2).map(name => `<span class="badge badge-primary">${name}</span>`).join('')}
                ${formateurNames.length > 2 ? `<span class="badge">+${formateurNames.length - 2}</span>` : ''}
            </td>
            <td>${e.promotions.length}</td>
            <td>${e.etudiants.length}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-secondary btn-small" onclick="viewEspaceDetails('${e.id}')">Détails</button>
                    <button class="btn btn-secondary btn-small" onclick="editEspace('${e.id}')">Modifier</button>
                    <button class="btn btn-danger btn-small" onclick="deleteEspace('${e.id}')">Supprimer</button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function filterEspaces() {
    const search = document.getElementById('espaces-search').value.toLowerCase();
    const rows = document.querySelectorAll('#espaces-tbody tr');
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(search) ? '' : 'none';
    });
}

function openEspaceModal() {
    editingId = null;
    showModal(`
        <div class="modal-header">
            <h2>Nouvel Espace Pédagogique</h2>
        </div>
        <form onsubmit="saveEspace(event)">
            <div class="form-group">
                <label>Nom de la Matière *</label>
                <input type="text" id="espace-nom" required>
            </div>
            <div class="form-group">
                <label>Code Matière</label>
                <input type="text" id="espace-code">
            </div>
            <div class="form-group">
                <label>Description</label>
                <textarea id="espace-description"></textarea>
            </div>
            <div class="form-group">
                <label>Coefficient</label>
                <input type="number" step="0.1" id="espace-coef">
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Annuler</button>
                <button type="submit" class="btn btn-primary">Enregistrer</button>
            </div>
        </form>
    `);
}

async function editEspace(id) {
    const espace = espaces.find(e => e.id === id);
    if (!espace) return;
    
    editingId = id;
    showModal(`
        <div class="modal-header">
            <h2>Modifier Espace Pédagogique</h2>
        </div>
        <form onsubmit="saveEspace(event)">
            <div class="form-group">
                <label>Nom de la Matière *</label>
                <input type="text" id="espace-nom" value="${espace.nom_matiere}" required>
            </div>
            <div class="form-group">
                <label>Code Matière</label>
                <input type="text" id="espace-code" value="${espace.code_matiere || ''}">
            </div>
            <div class="form-group">
                <label>Description</label>
                <textarea id="espace-description">${espace.description || ''}</textarea>
            </div>
            <div class="form-group">
                <label>Coefficient</label>
                <input type="number" step="0.1" id="espace-coef" value="${espace.coefficient || ''}">
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Annuler</button>
                <button type="submit" class="btn btn-primary">Enregistrer</button>
            </div>
        </form>
    `);
}

async function saveEspace(event) {
    event.preventDefault();
    
    const coefValue = document.getElementById('espace-coef').value;
    
    const data = {
        nom_matiere: document.getElementById('espace-nom').value,
        code_matiere: document.getElementById('espace-code').value || null,
        description: document.getElementById('espace-description').value || null,
        coefficient: coefValue ? parseFloat(coefValue) : null
    };
    
    try {
        if (editingId) {
            await fetchAPI(`/espaces/${editingId}`, 'PUT', data);
            showNotification('Espace modifié avec succès');
        } else {
            await fetchAPI('/espaces', 'POST', data);
            showNotification('Espace créé avec succès');
        }
        closeModal();
        await loadEspaces();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function deleteEspace(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet espace ?')) return;
    
    try {
        await fetchAPI(`/espaces/${id}`, 'DELETE');
        showNotification('Espace supprimé avec succès');
        await loadEspaces();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function viewEspaceDetails(id) {
    const espace = espaces.find(e => e.id === id);
    if (!espace) return;
    
    const formateursList = espace.formateurs.map(fid => {
        const formateur = formateurs.find(f => f.id === fid);
        return formateur ? `<li>${formateur.nom_complet}</li>` : '';
    }).join('');
    
    const promotionsList = espace.promotions.map(pid => {
        const promotion = promotions.find(p => p.id === pid);
        return promotion ? `<li>${promotion.nom}</li>` : '';
    }).join('');
    
    const etudiantsList = espace.etudiants.map(eid => {
        const etudiant = etudiants.find(e => e.id === eid);
        return etudiant ? `<li>${etudiant.nom_complet} (${etudiant.matricule})</li>` : '';
    }).join('');
    
    showModal(`
        <div class="modal-header">
            <h2>Détails de l'Espace</h2>
        </div>
        <div class="form-group">
            <label>Nom de la Matière</label>
            <p>${espace.nom_matiere}</p>
        </div>
        <div class="form-group">
            <label>Code Matière</label>
            <p>${espace.code_matiere || '-'}</p>
        </div>
        <div class="form-group">
            <label>Description</label>
            <p>${espace.description || '-'}</p>
        </div>
        <div class="form-group">
            <label>Coefficient</label>
            <p>${espace.coefficient || '-'}</p>
        </div>
        <div class="form-group">
            <label>Formateurs (${espace.formateurs.length})</label>
            <ul>${formateursList || '<li>Aucun formateur</li>'}</ul>
        </div>
        <div class="form-group">
            <label>Promotions (${espace.promotions.length})</label>
            <ul>${promotionsList || '<li>Aucune promotion</li>'}</ul>
        </div>
        <div class="form-group">
            <label>Étudiants (${espace.etudiants.length})</label>
            <ul style="max-height: 200px; overflow-y: auto;">${etudiantsList || '<li>Aucun étudiant</li>'}</ul>
        </div>
        <div class="modal-footer">
            <button type="button" class="btn btn-primary" onclick="closeModal()">Fermer</button>
        </div>
    `);
}

function populateAssignEspaceSelects() {
    const select1 = document.getElementById('assign-espace-select');
    select1.innerHTML = '<option value="">-- Sélectionner un espace --</option>';
    espaces.forEach(e => {
        select1.innerHTML += `<option value="${e.id}">${e.nom_matiere}</option>`;
    });
}

function populateAssignFormateurSelect() {
    const select = document.getElementById('assign-formateur-select');
    select.innerHTML = '<option value="">-- Sélectionner un formateur --</option>';
    formateurs.forEach(f => {
        select.innerHTML += `<option value="${f.id}">${f.nom_complet}</option>`;
    });
}

async function loadAssignedFormateurs() {
    const espaceId = document.getElementById('assign-espace-select').value;
    const listDiv = document.getElementById('assigned-formateurs-list');
    
    if (!espaceId) {
        listDiv.innerHTML = '<p>Sélectionnez un espace</p>';
        return;
    }
    
    const espace = espaces.find(e => e.id === espaceId);
    if (!espace) return;
    
    listDiv.innerHTML = '';
    if (espace.formateurs.length === 0) {
        listDiv.innerHTML = '<p>Aucun formateur assigné</p>';
        return;
    }
    
    espace.formateurs.forEach(fid => {
        const formateur = formateurs.find(f => f.id === fid);
        if (formateur) {
            const item = document.createElement('div');
            item.className = 'assigned-item';
            item.innerHTML = `
                <span>${formateur.nom_complet}</span>
                <button class="btn btn-danger btn-small" onclick="removeFormateurFromEspace('${espaceId}', '${fid}')">Retirer</button>
            `;
            listDiv.appendChild(item);
        }
    });
}

async function addFormateurToEspace() {
    const espaceId = document.getElementById('assign-espace-select').value;
    const formateurId = document.getElementById('assign-formateur-select').value;
    
    if (!espaceId || !formateurId) {
        showNotification('Veuillez sélectionner un espace et un formateur', 'error');
        return;
    }
    
    try {
        await fetchAPI(`/espaces/${espaceId}/formateur`, 'POST', { formateur_id: formateurId });
        showNotification('Formateur ajouté avec succès');
        await loadEspaces();
        await loadAssignedFormateurs();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function removeFormateurFromEspace(espaceId, formateurId) {
    if (!confirm('Retirer ce formateur de l\'espace ?')) return;
    
    try {
        await fetchAPI(`/espaces/${espaceId}/formateur/${formateurId}`, 'DELETE');
        showNotification('Formateur retiré avec succès');
        await loadEspaces();
        await loadAssignedFormateurs();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

function populateAssignEtudiantEspaceSelects() {
    const select1 = document.getElementById('assign-espace-promo-select');
    const select2 = document.getElementById('assign-espace-etudiant-select');
    
    select1.innerHTML = '<option value="">-- Sélectionner un espace --</option>';
    select2.innerHTML = '<option value="">-- Sélectionner un espace --</option>';
    
    espaces.forEach(e => {
        select1.innerHTML += `<option value="${e.id}">${e.nom_matiere}</option>`;
        select2.innerHTML += `<option value="${e.id}">${e.nom_matiere}</option>`;
    });
}

function populateAssignPromotionSelects() {
    const select1 = document.getElementById('assign-promotion-select');
    const select2 = document.getElementById('filter-promotion-select');
    
    select1.innerHTML = '<option value="">-- Sélectionner une promotion --</option>';
    select2.innerHTML = '<option value="">-- Toutes les promotions --</option>';
    
    promotions.forEach(p => {
        select1.innerHTML += `<option value="${p.id}">${p.nom}</option>`;
        select2.innerHTML += `<option value="${p.id}">${p.nom}</option>`;
    });
}

async function loadAssignedPromotions() {
    const espaceId = document.getElementById('assign-espace-promo-select').value;
    const listDiv = document.getElementById('assigned-promotions-list');
    
    if (!espaceId) {
        listDiv.innerHTML = '<p>Sélectionnez un espace</p>';
        return;
    }
    
    const espace = espaces.find(e => e.id === espaceId);
    if (!espace) return;
    
    listDiv.innerHTML = '';
    if (espace.promotions.length === 0) {
        listDiv.innerHTML = '<p>Aucune promotion inscrite</p>';
        return;
    }
    
    espace.promotions.forEach(pid => {
        const promotion = promotions.find(p => p.id === pid);
        if (promotion) {
            const item = document.createElement('div');
            item.className = 'assigned-item';
            item.innerHTML = `
                <span>${promotion.nom}</span>
                <button class="btn btn-danger btn-small" onclick="removePromotionFromEspace('${espaceId}', '${pid}')">Retirer</button>
            `;
            listDiv.appendChild(item);
        }
    });
}

async function addPromotionToEspace() {
    const espaceId = document.getElementById('assign-espace-promo-select').value;
    const promotionId = document.getElementById('assign-promotion-select').value;
    
    if (!espaceId || !promotionId) {
        showNotification('Veuillez sélectionner un espace et une promotion', 'error');
        return;
    }
    
    try {
        await fetchAPI(`/espaces/${espaceId}/promotion`, 'POST', { promotion_id: promotionId });
        showNotification('Promotion ajoutée avec succès');
        await loadEspaces();
        await loadAssignedPromotions();
        await loadAssignedEtudiants();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function removePromotionFromEspace(espaceId, promotionId) {
    if (!confirm('Retirer cette promotion de l\'espace ?')) return;
    
    try {
        await fetchAPI(`/espaces/${espaceId}/promotion/${promotionId}`, 'DELETE');
        showNotification('Promotion retirée avec succès');
        await loadEspaces();
        await loadAssignedPromotions();
        await loadAssignedEtudiants();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function loadEtudiantsByPromotion() {
    const promotionId = document.getElementById('filter-promotion-select').value;
    const checkboxDiv = document.getElementById('etudiants-checkboxes');
    
    const filteredEtudiants = promotionId 
        ? etudiants.filter(e => e.promotions.includes(promotionId))
        : etudiants;
    
    checkboxDiv.innerHTML = '';
    if (filteredEtudiants.length === 0) {
        checkboxDiv.innerHTML = '<p>Aucun étudiant</p>';
        return;
    }
    
    filteredEtudiants.forEach(e => {
        const item = document.createElement('div');
        item.className = 'checkbox-item';
        item.innerHTML = `
            <input type="checkbox" id="etud-${e.id}" value="${e.id}">
            <label for="etud-${e.id}">${e.nom_complet} (${e.matricule})</label>
        `;
        checkboxDiv.appendChild(item);
    });
}

async function loadAssignedEtudiants() {
    const espaceId = document.getElementById('assign-espace-etudiant-select').value;
    const listDiv = document.getElementById('assigned-etudiants-list');
    
    if (!espaceId) {
        listDiv.innerHTML = '<p>Sélectionnez un espace</p>';
        return;
    }
    
    await loadEtudiantsByPromotion();
    
    const espace = espaces.find(e => e.id === espaceId);
    if (!espace) return;
    
    listDiv.innerHTML = '';
    if (espace.etudiants.length === 0) {
        listDiv.innerHTML = '<p>Aucun étudiant inscrit</p>';
        return;
    }
    
    espace.etudiants.forEach(eid => {
        const etudiant = etudiants.find(e => e.id === eid);
        if (etudiant) {
            const item = document.createElement('div');
            item.className = 'assigned-item';
            item.innerHTML = `
                <span>${etudiant.nom_complet} (${etudiant.matricule})</span>
                <button class="btn btn-danger btn-small" onclick="removeEtudiantFromEspace('${espaceId}', '${eid}')">Retirer</button>
            `;
            listDiv.appendChild(item);
        }
    });
}

async function addEtudiantsToEspace() {
    const espaceId = document.getElementById('assign-espace-etudiant-select').value;
    
    if (!espaceId) {
        showNotification('Veuillez sélectionner un espace', 'error');
        return;
    }
    
    const selectedIds = [];
    const checkboxes = document.querySelectorAll('#etudiants-checkboxes input[type="checkbox"]:checked');
    checkboxes.forEach(cb => selectedIds.push(cb.value));
    
    if (selectedIds.length === 0) {
        showNotification('Veuillez sélectionner au moins un étudiant', 'error');
        return;
    }
    
    try {
        await fetchAPI(`/espaces/${espaceId}/etudiants`, 'POST', { etudiant_ids: selectedIds });
        showNotification('Étudiants ajoutés avec succès');
        await loadEspaces();
        await loadAssignedEtudiants();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function removeEtudiantFromEspace(espaceId, etudiantId) {
    if (!confirm('Retirer cet étudiant de l\'espace ?')) return;
    
    try {
        await fetchAPI(`/espaces/${espaceId}/etudiant/${etudiantId}`, 'DELETE');
        showNotification('Étudiant retiré avec succès');
        await loadEspaces();
        await loadAssignedEtudiants();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}
