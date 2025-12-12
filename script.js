// API Base URL - Change this when deploying
const API_BASE_URL = 'http://localhost:5000/api';

// State
let currentUser = null;
let allBooks = [];
let allCategories = [];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (token && user) {
        currentUser = JSON.parse(user);
        updateNavbar();
        showHome();
    } else {
        showHome();
    }

    // Load categories
    loadCategories();

    // Load initial books
    loadBooks();
});

// ==================== NAVIGATION ====================

function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');
}

function showHome() {
    showSection('homeSection');
}

function showLogin() {
    showSection('authSection');
    document.getElementById('authTitle').textContent = 'Login';
    document.getElementById('loginForm').classList.add('active');
    document.getElementById('registerForm').classList.remove('active');
}

function showBooks() {
    showSection('booksSection');
    loadBooks();
}

function showMyBooks() {
    if (!currentUser) {
        showLogin();
        return;
    }
    showSection('myBooksSection');
    loadBorrowedBooks();
}

function showAdmin() {
    if (!currentUser || currentUser.role !== 'admin') {
        alert('Access denied');
        return;
    }
    showSection('adminSection');
    loadAdminBooks();
}

function updateNavbar() {
    const authNav = document.getElementById('authNav');
    const logoutNav = document.getElementById('logoutNav');
    const myBooksNav = document.getElementById('myBooksNav');
    const adminNav = document.getElementById('adminNav');

    if (currentUser) {
        authNav.style.display = 'none';
        logoutNav.style.display = 'block';
        myBooksNav.style.display = 'block';
        
        if (currentUser.role === 'admin') {
            adminNav.style.display = 'block';
        } else {
            adminNav.style.display = 'none';
        }
    } else {
        authNav.style.display = 'block';
        logoutNav.style.display = 'none';
        myBooksNav.style.display = 'none';
        adminNav.style.display = 'none';
    }
}

// ==================== AUTHENTICATION ====================

function toggleAuthForm() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const authTitle = document.getElementById('authTitle');

    if (loginForm.classList.contains('active')) {
        loginForm.classList.remove('active');
        registerForm.classList.add('active');
        authTitle.textContent = 'Register';
    } else {
        loginForm.classList.add('active');
        registerForm.classList.remove('active');
        authTitle.textContent = 'Login';
    }
}

async function handleLogin(event) {
    event.preventDefault();

    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            currentUser = data.user;
            updateNavbar();
            showHome();
            showMessage('Login successful!', 'success');
            document.getElementById('loginForm').reset();
        } else {
            showMessage(data.error || 'Login failed', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showMessage('Login failed. Please check your connection.', 'error');
    }
}

async function handleRegister(event) {
    event.preventDefault();

    const full_name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;

    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ full_name, email, password, role: 'student' })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            currentUser = data.user;
            updateNavbar();
            showHome();
            showMessage('Registration successful!', 'success');
            document.getElementById('registerForm').reset();
        } else {
            showMessage(data.error || 'Registration failed', 'error');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showMessage('Registration failed. Please try again.', 'error');
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    currentUser = null;
    updateNavbar();
    showHome();
    showMessage('Logged out successfully', 'success');
}

// ==================== BOOKS ====================

async function loadBooks() {
    try {
        const response = await fetch(`${API_BASE_URL}/books`);
        allBooks = await response.json();
        displayBooks(allBooks);
    } catch (error) {
        console.error('Error loading books:', error);
        showMessage('Failed to load books', 'error');
    }
}

function displayBooks(books) {
    const booksGrid = document.getElementById('booksGrid');
    
    if (books.length === 0) {
        booksGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center;">No books found</p>';
        return;
    }

    booksGrid.innerHTML = books.map(book => `
        <div class="book-card">
            <div class="book-cover">📚</div>
            <div class="book-content">
                <div class="book-title">${escapeHtml(book.title)}</div>
                <div class="book-author">by ${escapeHtml(book.author)}</div>
                <div class="book-category">${book.category || 'General'}</div>
                <div class="book-isbn"><strong>ISBN:</strong> ${book.isbn}</div>
                <div class="book-availability ${book.available ? 'available' : 'unavailable'}">
                    ${book.available ? '✓ Available' : '✗ Unavailable'}
                </div>
                <div class="book-actions">
                    ${currentUser && currentUser.role === 'student' && book.available ? 
                        `<button class="btn btn-primary btn-small" onclick="borrowBook(${book.id})">Borrow</button>` : ''
                    }
                    ${!book.available ? 
                        `<button class="btn btn-secondary btn-small" disabled>Borrowed</button>` : ''
                    }
                </div>
            </div>
        </div>
    `).join('');
}

function searchBooks() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const categoryFilter = document.getElementById('categoryFilter').value;

    const filtered = allBooks.filter(book => {
        const matchesSearch = book.title.toLowerCase().includes(searchTerm) || 
                            book.author.toLowerCase().includes(searchTerm);
        const matchesCategory = !categoryFilter || book.category === categoryFilter;
        return matchesSearch && matchesCategory;
    });

    displayBooks(filtered);
}

function filterBooks() {
    searchBooks();
}

async function loadCategories() {
    try {
        const response = await fetch(`${API_BASE_URL}/categories`);
        allCategories = await response.json();
        
        const categoryFilter = document.getElementById('categoryFilter');
        allCategories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            categoryFilter.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

async function borrowBook(bookId) {
    if (!currentUser) {
        showLogin();
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/borrowed`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ book_id: bookId })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Book borrowed successfully! Due in 14 days.', 'success');
            loadBooks();
        } else {
            showMessage(data.error || 'Failed to borrow book', 'error');
        }
    } catch (error) {
        console.error('Borrow error:', error);
        showMessage('Failed to borrow book', 'error');
    }
}

// ==================== BORROWED BOOKS ====================

async function loadBorrowedBooks() {
    try {
        const response = await fetch(`${API_BASE_URL}/borrowed`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        const borrowed = await response.json();
        displayBorrowedBooks(borrowed);
    } catch (error) {
        console.error('Error loading borrowed books:', error);
        showMessage('Failed to load borrowed books', 'error');
    }
}

function displayBorrowedBooks(borrowed) {
    const borrowedBooks = document.getElementById('borrowedBooks');

    if (borrowed.length === 0) {
        borrowedBooks.innerHTML = '<p style="text-align: center; grid-column: 1/-1;">You haven\'t borrowed any books yet</p>';
        return;
    }

    borrowedBooks.innerHTML = borrowed.map(record => {
        const dueDate = new Date(record.due_date);
        const today = new Date();
        const isOverdue = dueDate < today && !record.returned;
        const statusClass = record.returned ? 'returned' : (isOverdue ? 'overdue' : 'pending');
        const statusText = record.returned ? 'Returned' : (isOverdue ? 'Overdue' : 'Active');

        return `
            <div class="borrowed-book-card">
                <h3>${escapeHtml(record.title)}</h3>
                <div class="book-detail"><strong>Author:</strong> ${escapeHtml(record.author)}</div>
                <div class="book-detail"><strong>ISBN:</strong> ${record.isbn}</div>
                <div class="book-detail"><strong>Category:</strong> ${record.category}</div>
                <div class="book-detail"><strong>Borrowed:</strong> ${new Date(record.borrowed_date).toLocaleDateString()}</div>
                <div class="due-date ${statusClass}">
                    <strong>Due Date:</strong> ${dueDate.toLocaleDateString()} (${statusText})
                </div>
                ${!record.returned ? 
                    `<button class="btn btn-secondary btn-small" onclick="returnBook(${record.id})">Return Book</button>` : 
                    `<button class="btn btn-secondary btn-small" disabled>Returned</button>`
                }
            </div>
        `;
    }).join('');
}

async function returnBook(borrowId) {
    try {
        const response = await fetch(`${API_BASE_URL}/borrowed/${borrowId}/return`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Book returned successfully!', 'success');
            loadBorrowedBooks();
            loadBooks();
        } else {
            showMessage(data.error || 'Failed to return book', 'error');
        }
    } catch (error) {
        console.error('Return error:', error);
        showMessage('Failed to return book', 'error');
    }
}

// ==================== ADMIN ====================

async function loadAdminBooks() {
    try {
        const response = await fetch(`${API_BASE_URL}/books`);
        const books = await response.json();
        displayAdminBooks(books);
    } catch (error) {
        console.error('Error loading admin books:', error);
        showMessage('Failed to load books', 'error');
    }
}

function displayAdminBooks(books) {
    const adminBooksList = document.getElementById('adminBooksList');
    
    if (books.length === 0) {
        adminBooksList.innerHTML = '<p>No books found</p>';
        return;
    }

    adminBooksList.innerHTML = books.map(book => `
        <div class="admin-book-item">
            <div class="admin-book-info">
                <h4>${escapeHtml(book.title)}</h4>
                <p><strong>Author:</strong> ${escapeHtml(book.author)}</p>
                <p><strong>ISBN:</strong> ${book.isbn}</p>
                <p><strong>Category:</strong> ${book.category}</p>
                <p><strong>Status:</strong> ${book.available ? 'Available' : 'Borrowed'}</p>
            </div>
            <div class="admin-book-actions">
                <button class="btn btn-secondary btn-small" onclick="editBook(${book.id})">Edit</button>
                <button class="btn btn-danger btn-small" onclick="deleteBook(${book.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

async function handleAddBook(event) {
    event.preventDefault();

    const title = document.getElementById('bookTitle').value;
    const author = document.getElementById('bookAuthor').value;
    const isbn = document.getElementById('bookISBN').value;
    const category = document.getElementById('bookCategory').value;

    try {
        const response = await fetch(`${API_BASE_URL}/books`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ title, author, isbn, category })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Book added successfully!', 'success');
            document.getElementById('addBookForm').reset();
            loadAdminBooks();
            loadBooks();
        } else {
            showMessage(data.error || 'Failed to add book', 'error');
        }
    } catch (error) {
        console.error('Add book error:', error);
        showMessage('Failed to add book', 'error');
    }
}

function editBook(bookId) {
    const book = allBooks.find(b => b.id === bookId);
    if (!book) return;

    const newTitle = prompt('Edit Title:', book.title);
    if (newTitle === null) return;

    const newAuthor = prompt('Edit Author:', book.author);
    if (newAuthor === null) return;

    const newCategory = prompt('Edit Category:', book.category);

    updateBook(bookId, newTitle, newAuthor, newCategory);
}

async function updateBook(bookId, title, author, category) {
    try {
        const response = await fetch(`${API_BASE_URL}/books/${bookId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ title, author, category })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Book updated successfully!', 'success');
            loadAdminBooks();
            loadBooks();
        } else {
            showMessage(data.error || 'Failed to update book', 'error');
        }
    } catch (error) {
        console.error('Update book error:', error);
        showMessage('Failed to update book', 'error');
    }
}

async function deleteBook(bookId) {
    if (!confirm('Are you sure you want to delete this book?')) return;

    try {
        const response = await fetch(`${API_BASE_URL}/books/${bookId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Book deleted successfully!', 'success');
            loadAdminBooks();
            loadBooks();
        } else {
            showMessage(data.error || 'Failed to delete book', 'error');
        }
    } catch (error) {
        console.error('Delete book error:', error);
        showMessage('Failed to delete book', 'error');
    }
}

// ==================== UTILITIES ====================

function showMessage(message, type = 'success') {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;

    // Add to top of main content
    const mainContent = document.querySelector('.main-content');
    mainContent.insertBefore(messageDiv, mainContent.firstChild);

    // Auto remove after 5 seconds
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
