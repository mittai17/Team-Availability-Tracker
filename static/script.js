document.addEventListener('DOMContentLoaded', () => {
    
    // --- Toast Notification System ---
    const toastContainer = document.getElementById('toastContainer');
    
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        toastContainer.appendChild(toast);
        
        // Trigger animation
        setTimeout(() => toast.classList.add('show'), 10);
        
        // Remove after 3 seconds
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // --- Search & Filter Logic ---
    const searchInput = document.getElementById('searchInput');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const userGrid = document.getElementById('userGrid');

    function filterUsers() {
        const searchTerm = searchInput.value.toLowerCase();
        const activeFilter = document.querySelector('.filter-btn.active').dataset.filter;
        const userCards = document.querySelectorAll('.user-card');

        userCards.forEach(card => {
            const name = card.querySelector('h2').textContent.toLowerCase();
            const role = card.querySelector('.role').textContent.toLowerCase();
            const isAvailable = card.querySelector('.availability-toggle').checked;
            
            const matchesSearch = name.includes(searchTerm) || role.includes(searchTerm);
            let matchesFilter = true;
            
            if (activeFilter === 'available') matchesFilter = isAvailable;
            if (activeFilter === 'unavailable') matchesFilter = !isAvailable;

            if (matchesSearch && matchesFilter) {
                card.style.display = 'flex';
            } else {
                card.style.display = 'none';
            }
        });
    }

    searchInput.addEventListener('input', filterUsers);

    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            filterBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            filterUsers();
        });
    });

    // --- Toggle Logic ---
    function attachToggleListeners(container = document) {
        const toggles = container.querySelectorAll('.availability-toggle:not(.bound)');

        toggles.forEach(toggle => {
            toggle.classList.add('bound'); // Prevent double binding
            toggle.addEventListener('change', async (event) => {
                const checkbox = event.target;
                const userId = checkbox.dataset.userId;
                const label = checkbox.closest('.toggle-switch');
                const card = checkbox.closest('.user-card');
                const statusText = card.querySelector('.status-text');
                const timeText = card.querySelector('.time-text');
                const userName = card.querySelector('h2').textContent;

                label.classList.add('loading');
                checkbox.disabled = true;

                try {
                    const response = await fetch(`/api/toggle/${userId}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' }
                    });

                    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                    const data = await response.json();

                    // Update UI
                    if (data.is_available) {
                        checkbox.checked = true;
                        statusText.textContent = 'Available';
                        statusText.classList.replace('unavailable', 'available');
                        showToast(`${userName} is now Available`, 'success');
                    } else {
                        checkbox.checked = false;
                        statusText.textContent = 'Unavailable';
                        statusText.classList.replace('available', 'unavailable');
                        showToast(`${userName} is now Unavailable`, 'error'); // Using error style just for red color
                    }
                    
                    if (timeText && data.last_updated) {
                        timeText.textContent = data.last_updated;
                    }

                    // Re-run filter in case the current filter hides this user now
                    filterUsers();

                } catch (error) {
                    console.error("Error toggling availability:", error);
                    checkbox.checked = !checkbox.checked; // Revert
                    showToast("Failed to update availability", 'error');
                } finally {
                    label.classList.remove('loading');
                    checkbox.disabled = false;
                }
            });
        });
    }

    // Initialize listeners for existing toggles
    attachToggleListeners();

    // --- Add Member Modal Logic ---
    const addMemberBtn = document.getElementById('addMemberBtn');
    const modal = document.getElementById('addMemberModal');
    const closeBtn = document.getElementById('closeModalBtn');
    const addMemberForm = document.getElementById('addMemberForm');

    function openModal() { modal.classList.add('active'); }
    function closeModal() { modal.classList.remove('active'); addMemberForm.reset(); }

    addMemberBtn.addEventListener('click', openModal);
    closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    addMemberForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const submitBtn = addMemberForm.querySelector('.submit-btn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Adding...';

        const name = document.getElementById('memberName').value;
        const role = document.getElementById('memberRole').value;
        const isAvailable = document.getElementById('memberAvailable').checked;

        try {
            const response = await fetch('/api/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, role, is_available: isAvailable })
            });

            if (!response.ok) throw new Error('Failed to add user');
            
            const newUser = await response.json();
            
            // Create new card HTML
            const cardHTML = `
                <div class="user-info">
                    <div class="avatar">${newUser.name.charAt(0).toUpperCase()}</div>
                    <div class="details">
                        <h2>${newUser.name}</h2>
                        <p class="role">${newUser.role}</p>
                        <p class="last-updated">
                            <small>Updated: <span class="time-text">${newUser.last_updated || 'Just now'}</span></small>
                        </p>
                    </div>
                </div>
                <div class="status-container">
                    <span class="status-text ${newUser.is_available ? 'available' : 'unavailable'}">
                        ${newUser.is_available ? 'Available' : 'Unavailable'}
                    </span>
                    <label class="toggle-switch">
                        <input type="checkbox" class="availability-toggle" data-user-id="${newUser.id}" ${newUser.is_available ? 'checked' : ''}>
                        <span class="slider"></span>
                    </label>
                </div>
            `;
            
            const newCard = document.createElement('div');
            newCard.className = 'user-card';
            newCard.dataset.userId = newUser.id;
            newCard.innerHTML = cardHTML;
            
            // Add to DOM
            userGrid.appendChild(newCard);
            
            // Bind listeners to the new toggle
            attachToggleListeners(newCard);
            
            showToast(`${newUser.name} added successfully!`);
            closeModal();
            filterUsers(); // Re-apply filters
            
        } catch (error) {
            console.error(error);
            showToast("Failed to add team member", 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Add Member';
        }
    });

});
