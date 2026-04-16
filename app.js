// Initial Setup & Data Arrays
const initialBooks = [
    { id: 1, title: "The Pragmatic Programmer", author: "Andy Hunt", category: "Technology", qty: 3, available: true },
    { id: 2, title: "Clean Code", author: "Robert C. Martin", category: "Technology", qty: 5, available: true },
    { id: 3, title: "Design Patterns", author: "Erich Gamma", category: "Technology", qty: 0, available: false },
    { id: 4, title: "The Hobbit", author: "J.R.R. Tolkien", category: "Fiction", qty: 2, available: true },
    { id: 5, title: "1984", author: "George Orwell", category: "Fiction", qty: 10, available: true },
    { id: 6, title: "A Brief History of Time", author: "Stephen Hawking", category: "Science", qty: 4, available: true }
];

const BORROW_DAYS = 14;
const FINE_PER_DAY = 1;

// DB Initialization
function initDB() {
    if (!localStorage.getItem('lib_books')) localStorage.setItem('lib_books', JSON.stringify(initialBooks));
    if (!localStorage.getItem('lib_students')) {
        localStorage.setItem('lib_students', JSON.stringify([
            { id: 1, name: "Sample Student", email: "student@university.edu", registeredDate: new Date().toISOString() }
        ]));
    }
    if (!localStorage.getItem('lib_transactions')) localStorage.setItem('lib_transactions', JSON.stringify([]));
    if (!localStorage.getItem('lib_totalFines')) localStorage.setItem('lib_totalFines', "0");
}

initDB();

// Getters & Setters
function getBooks() { return JSON.parse(localStorage.getItem('lib_books')); }
function saveBooks(data) { localStorage.setItem('lib_books', JSON.stringify(data)); }
function getStudents() { return JSON.parse(localStorage.getItem('lib_students')); }
function saveStudents(data) { localStorage.setItem('lib_students', JSON.stringify(data)); }
function getTransactions() { return JSON.parse(localStorage.getItem('lib_transactions')); }
function saveTransactions(data) { localStorage.setItem('lib_transactions', JSON.stringify(data)); }
function getTotalFines() { return parseInt(localStorage.getItem('lib_totalFines') || "0"); }
function addFine(amount) { localStorage.setItem('lib_totalFines', (getTotalFines() + amount).toString()); }

// Navigation & Auth Logic
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        window.location.href = 'home.html';
    });
}
function logout() { window.location.href = 'index.html'; }

// Utility to Add Days to Date
function addDays(date, days) {
    let result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

// ------ STUDENTS PAGE (`students.html`) ------
const studentForm = document.getElementById('studentForm');
if (studentForm) {
    studentForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('studentName').value;
        const email = document.getElementById('studentEmail').value;
        const students = getStudents();
        const newId = students.length > 0 ? Math.max(...students.map(s => s.id)) + 1 : 1;
        
        students.push({ id: newId, name, email, registeredDate: new Date().toISOString() });
        saveStudents(students);
        studentForm.reset();
        renderStudentsTable();
    });
}

window.renderStudentsTable = function() {
    const tbody = document.getElementById('studentsTbody');
    if (!tbody) return;
    const students = getStudents();
    tbody.innerHTML = '';
    students.forEach(s => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${s.id}</td>
            <td style="font-weight: 500;">${s.name}</td>
            <td style="color: var(--text-muted);">${s.email}</td>
            <td>${new Date(s.registeredDate).toLocaleDateString()}</td>
            <td><button class="btn btn-danger" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;" onclick="deleteStudent(${s.id})">Delete</button></td>
        `;
        tbody.appendChild(tr);
    });
}

window.deleteStudent = function(id) {
    if(confirm("Are you sure you want to delete this student?")) {
        let students = getStudents();
        students = students.filter(s => s.id !== id);
        saveStudents(students);
        renderStudentsTable();
    }
}

// ------ BOOKS PAGE (`books.html`) ------
window.renderBooksList = function() {
    const grid = document.getElementById('booksGrid');
    const noResults = document.getElementById('noResults');
    if (!grid) return;

    const searchTerm = (document.getElementById('searchInput')?.value || '').toLowerCase();
    const catFilter = document.getElementById('categoryFilter')?.value || 'All';

    let books = getBooks();
    
    // Filter
    if (searchTerm) {
        books = books.filter(b => b.title.toLowerCase().includes(searchTerm) || b.author.toLowerCase().includes(searchTerm));
    }
    if (catFilter !== 'All') {
        books = books.filter(b => b.category === catFilter);
    }

    grid.innerHTML = '';
    if (books.length === 0) {
        grid.style.display = 'none';
        noResults.style.display = 'block';
        return;
    }

    grid.style.display = 'grid';
    noResults.style.display = 'none';

    books.forEach(book => {
        const isAvail = book.qty > 0;
        const statusBadge = isAvail 
            ? `<span class="badge available">Available (${book.qty})</span>` 
            : `<span class="badge unavailable">Out of Stock</span>`;

        const card = document.createElement('div');
        card.className = 'glass-panel book-card';
        card.innerHTML = `
            <div class="book-cover-placeholder">📘</div>
            <div class="book-info">
                <h3>${book.title}</h3>
                <p class="author">${book.author} &bull; ${book.category}</p>
            </div>
            <div class="book-meta">
                ${statusBadge}
                <button class="btn btn-primary" style="padding: 0.3rem 0.8rem; font-size: 0.85rem;" 
                    ${!isAvail ? 'disabled' : ''} 
                    onclick="openBorrowModal(${book.id})">Borrow</button>
            </div>
        `;
        grid.appendChild(card);
    });
}

// Borrow Modal Logic
window.openBorrowModal = function(bookId) {
    const modal = document.getElementById('borrowModal');
    const studentSelect = document.getElementById('studentSelect');
    if (!modal || !studentSelect) return;
    
    // Populate dropdown with students
    const students = getStudents();
    
    if (students && students.length > 0) {
        studentSelect.innerHTML = '<option value="">-- Choose Student --</option>';
        students.forEach(s => {
            studentSelect.innerHTML += `<option value="${s.id}">${s.name} (${s.email})</option>`;
        });
    } else {
        studentSelect.innerHTML = '<option value="">-- No students found. Please register one first! --</option>';
    }

    // Store current working book hidden input
    document.getElementById('modalBookId').value = bookId;

    modal.style.display = 'flex';
}

window.closeBorrowModal = function() {
    const modal = document.getElementById('borrowModal');
    if (modal) modal.style.display = 'none';
}

const borrowForm = document.getElementById('borrowForm');
if (borrowForm) {
    borrowForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const bookId = parseInt(document.getElementById('modalBookId').value, 10);
        const studentId = parseInt(document.getElementById('studentSelect').value, 10);
        
        if (!studentId || !bookId) return;

        let books = getBooks();
        let bIdx = books.findIndex(b => b.id === bookId);
        if (books[bIdx].qty <= 0) { alert("Book out of stock!"); return; }
        
        books[bIdx].qty -= 1; // Decrement qty
        saveBooks(books);

        // Create transaction
        let transactions = getTransactions();
        let newTId = transactions.length > 0 ? Math.max(...transactions.map(t => t.id)) + 1 : 1;
        let today = new Date();
        let dueDate = addDays(today, BORROW_DAYS);

        transactions.push({
            id: newTId,
            bookId,
            studentId,
            issueDate: today.toISOString(),
            dueDate: dueDate.toISOString(),
            status: "Active"
        });
        saveTransactions(transactions);

        closeBorrowModal();
        renderBooksList();
        alert("Book successfully issued limit is 14 days!");
    });
}

// ------ MANAGE BOOKS (`manage-books.html`) ------
const addBookForm = document.getElementById('addBookForm');
if (addBookForm) {
    addBookForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('addTitle').value;
        const author = document.getElementById('addAuthor').value;
        const category = document.getElementById('addCategory').value || 'General';
        const qty = parseInt(document.getElementById('addQty').value, 10);

        const books = getBooks();
        const newId = books.length > 0 ? Math.max(...books.map(b => b.id)) + 1 : 1;

        books.push({ id: newId, title, author, category, qty, available: qty > 0 });
        saveBooks(books);
        addBookForm.reset();
        renderInventoryTable();
    });
}

window.renderInventoryTable = function() {
    const tbody = document.getElementById('inventoryTbody');
    if (!tbody) return;

    const books = getBooks();
    tbody.innerHTML = '';

    books.forEach(book => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="font-weight: 500;">${book.title}</td>
            <td style="color: var(--text-muted);">${book.author}</td>
            <td style="color: var(--text-muted);">${book.category}</td>
            <td>
                <div class="qty-control">
                    <button class="qty-btn" onclick="updateQty(${book.id}, -1)">-</button>
                    <span>${book.qty}</span>
                    <button class="qty-btn" onclick="updateQty(${book.id}, 1)">+</button>
                </div>
            </td>
            <td>
                <button class="btn btn-danger" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;" onclick="deleteBook(${book.id})">Delete</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

window.updateQty = function(id, change) {
    const books = getBooks();
    const bookIndex = books.findIndex(b => b.id === id);
    if (bookIndex > -1) {
        let newQty = books[bookIndex].qty + change;
        if (newQty < 0) newQty = 0;
        books[bookIndex].qty = newQty;
        books[bookIndex].available = newQty > 0;
        saveBooks(books);
        renderInventoryTable();
    }
}
window.deleteBook = function(id) {
    if(confirm("Delete this book?")) {
        let books = getBooks();
        books = books.filter(b => b.id !== id);
        saveBooks(books);
        renderInventoryTable();
    }
}

// ------ ISSUE & RETURN / FINES (`issue-return.html`) ------
window.renderTransactions = function() {
    const tbody = document.getElementById('transactionsTbody');
    if (!tbody) return;
    
    const transactions = getTransactions();
    const books = getBooks();
    const students = getStudents();
    
    tbody.innerHTML = '';
    
    transactions.forEach(t => {
        const book = books.find(b => b.id === t.bookId) || {title: "Deleted Book"};
        const student = students.find(s => s.id === t.studentId) || {name: "Deleted Student"};
        let dueDate = new Date(t.dueDate);
        let today = new Date();
        
        let isLate = false;
        let diffDays = 0;
        if (t.status === "Active" && today > dueDate) {
            isLate = true;
            let diffTime = Math.abs(today - dueDate);
            diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
        }

        const currFine = isLate ? diffDays * FINE_PER_DAY : 0;
        const statusClass = t.status === "Active" ? "warning" : "success";

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${t.id}</td>
            <td style="font-weight: 500;">${book.title}</td>
            <td style="color: var(--text-muted);">${student.name}</td>
            <td>${new Date(t.issueDate).toLocaleDateString()}</td>
            <td style="${isLate ? 'color: var(--danger); font-weight: bold;' : ''}">${dueDate.toLocaleDateString()}</td>
            <td><span class="badge ${statusClass}">${t.status}</span></td>
            <td style="${currFine > 0 ? 'color: var(--danger); font-weight: bold;' : ''}">$${currFine}</td>
            <td>
                ${t.status === "Active" ? `<button class="btn btn-primary" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;" onclick="returnBook(${t.id}, ${t.bookId}, ${currFine})">Return Book</button>` : `<span style="color:var(--text-muted); font-size:0.8rem;">Returned</span>`}
            </td>
        `;
        tbody.appendChild(tr);
    });
}

window.returnBook = function(transId, bookId, fineAmt) {
    if(confirm(fineAmt > 0 ? `Late return! Student must pay $${fineAmt} fine. Confirm return?` : "Confirm return?")) {
        // Update Transaction
        let transactions = getTransactions();
        let idx = transactions.findIndex(t => t.id === transId);
        transactions[idx].status = "Returned";
        transactions[idx].returnDate = new Date().toISOString();
        saveTransactions(transactions);

        // Update Fine Pool
        if (fineAmt > 0) addFine(fineAmt);

        // Restore Book Qty
        let books = getBooks();
        let bIdx = books.findIndex(b => b.id === bookId);
        if(bIdx > -1) {
            books[bIdx].qty += 1;
            saveBooks(books);
        }
        
        renderTransactions();
        updateDashboardStats(); // Exists in context but doesn't crash if element missing
    }
}

// ------ DASHBOARD (`home.html`) ------
window.updateDashboardStats = function() {
    const totalStatEl = document.getElementById('totalBooksStat');
    const studentsStatEl = document.getElementById('totalStudentsStat');
    const activeIssueEl = document.getElementById('activeIssuesStat');
    const finesEl = document.getElementById('totalFinesStat');
    
    if (totalStatEl) {
        totalStatEl.textContent = getBooks().reduce((sum, b) => sum + b.qty, 0);
    }
    if (studentsStatEl) {
        studentsStatEl.textContent = getStudents().length;
    }
    if (activeIssueEl) {
        activeIssueEl.textContent = getTransactions().filter(t => t.status === "Active").length;
    }
    if (finesEl) {
        finesEl.textContent = "$" + getTotalFines();
    }
}

// Global execution hooks
if(document.getElementById('studentsTbody')) renderStudentsTable();
if(document.getElementById('transactionsTbody')) renderTransactions();
updateDashboardStats();
