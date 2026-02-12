// --- DATA & STATE MANAGEMENT ---

// Initial Seed Data (Simulating a DB)
const initialData = {
    users: [
        { id: 1, name: "Super Admin", username: "admin", password: "admin123", role: "admin", bio: "System Administrator" },
        { id: 2, name: "Jane Doe", username: "jane", password: "pass123", role: "instructor", bio: "PhD in Computer Science, 10 years exp." },
        { id: 3, name: "John Smith", username: "john", password: "pass123", role: "student", bio: "Eager learner" }
    ],
    courses: [
        {
            id: 101,
            title: "Web Development Bootcamp",
            description: "Learn HTML, CSS, and JS from scratch.",
            instructorId: 2,
            instructorName: "Jane Doe",
            lessons: [
                { id: 'l1', title: "Full Web Development Course - 10 Hours", type: "video", content: "https://youtu.be/HVjjoMvutj4?si=7uQ1HcduRrrbgCke",
                    quiz: [
                        { question: "What does HTML stand for?", options: ["Hyper Text Markup Language", "Home Tool Markup Language", "Hyperlinks and Text Markup Language"], correct: 0 },
                        { question: "Which HTML tag is used to define an internal style sheet?", options: ["<script>", "<style>", "<css>"], correct: 1 },
                        { question: "Which property is used to change the background color?", options: ["color", "bgcolor", "background-color"], correct: 2 }
                    ]
                }
            ],
            students: [3]
        }
    ],
    enrollments: [
        { userId: 3, courseId: 101, completedLessons: ['l1'], progress: 33, lastAccessed: '2023-10-25' }
    ]
    ,reviews: [
        { id: 1, courseId: 101, userId: 3, rating: 5, comment: "Great course!", date: "2023-10-26" }
    ]
};

// Load data from LocalStorage or initialize
let db = JSON.parse(localStorage.getItem('lmsDB')) || initialData;
if (!db.notifications) db.notifications = [];
if (!db.reviews) db.reviews = [];

// Force update the Web Development course to use the specific video and remove old sections
const course101 = db.courses.find(c => c.id === 101);
if (course101) {
    course101.lessons = [{
        id: 'l1', 
        title: "Full Web Development Course - 10 Hours", 
        type: "video", 
        content: "https://youtu.be/tVzUXW6siu0?si=hl_VI5CE2AXyRlNM",
        quiz: [
            { question: "What does HTML stand for?", options: ["Hyper Text Markup Language", "Home Tool Markup Language", "Hyperlinks and Text Markup Language"], correct: 0 },
            { question: "Which HTML tag is used to define an internal style sheet?", options: ["<script>", "<style>", "<css>"], correct: 1 },
            { question: "Which property is used to change the background color?", options: ["color", "bgcolor", "background-color"], correct: 2 }
        ]
    }];
    localStorage.setItem('lmsDB', JSON.stringify(db));
}

let currentUser = JSON.parse(localStorage.getItem('lmsUser')) || null;

// Helper: Save DB
const saveDB = () => localStorage.setItem('lmsDB', JSON.stringify(db));

// --- AUTHENTICATION ---

function init() {
    customizeUI();
    if (currentUser) {
        showApp();
    } else {
        document.getElementById('auth-view').classList.remove('hidden');
        document.getElementById('app-view').classList.add('hidden');
    }
}

function toggleAuth(mode) {
    if (mode === 'signup') {
        document.getElementById('login-form').classList.add('hidden');
        document.getElementById('signup-form').classList.remove('hidden');
    } else {
        document.getElementById('signup-form').classList.add('hidden');
        document.getElementById('login-form').classList.remove('hidden');
    }
}

// Show instructor bio field if role is instructor
document.getElementById('signup-role').addEventListener('change', (e) => {
    const bioField = document.getElementById('instructor-fields');
    if (e.target.value === 'instructor') bioField.classList.remove('hidden');
    else bioField.classList.add('hidden');
});

function handleLogin() {
    const u = document.getElementById('login-username').value;
    const p = document.getElementById('login-password').value;

    const user = db.users.find(user => user.username === u && user.password === p);

    if (user) {
        currentUser = user;
        localStorage.setItem('lmsUser', JSON.stringify(currentUser));
        showApp();
    } else {
        alert("Invalid credentials!");
    }
}

function handleSignup() {
    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value; // Just for display
    const user = document.getElementById('signup-username').value;
    const pass = document.getElementById('signup-password').value;
    const role = document.getElementById('signup-role').value;
    const bio = document.getElementById('signup-bio').value;

    if(!user || !pass) return alert("Fill all fields");

    const newUser = {
        id: Date.now(),
        name: name,
        username: user,
        password: pass,
        role: role,
        email: email,
        bio: bio || "Student"
    };

    db.users.push(newUser);
    saveDB();
    alert("Account created! Please log in.");
    toggleAuth('login');
}

function logout() {
    currentUser = null;
    localStorage.removeItem('lmsUser');
    location.reload();
}

// --- NAVIGATION & UI ---

function showApp() {
    document.getElementById('auth-view').classList.add('hidden');
    document.getElementById('app-view').classList.remove('hidden');
    
    // Role based nav
    if (currentUser.role === 'admin' || currentUser.role === 'instructor') {
        document.getElementById('admin-tab').classList.remove('hidden');
    }

    updateNotificationBadge();
    navTo('home');
}

function navTo(page) {
    // Update Bottom Nav UI
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    // Find the clicked nav item based on text or icon (simplified for this demo)
    // In a real app, map IDs better.
    
    const content = document.getElementById('main-content');
    content.innerHTML = ''; // Clear content

    const title = document.getElementById('page-title');

    if (page === 'home') {
        title.innerText = "Browse Courses";
        renderHome(content);
    } else if (page === 'my-courses') {
        title.innerText = "My Learning";
        renderMyCourses(content);
    } else if (page === 'dashboard') {
        title.innerText = currentUser.role === 'admin' ? "Admin Dashboard" : "Instructor Panel";
        renderDashboard(content);
    } else if (page === 'profile') {
        title.innerText = "My Profile";
        renderProfile(content);
    }
}

// --- RENDER FUNCTIONS ---

function renderHome(container) {
    // Search Bar
    const searchDiv = document.createElement('div');
    searchDiv.className = 'form-group';
    searchDiv.innerHTML = `<input type="text" id="course-search" placeholder="Search courses by title..." style="margin-bottom: 20px;">`;
    container.appendChild(searchDiv);

    const listDiv = document.createElement('div');
    container.appendChild(listDiv);

    const renderList = (query) => {
        listDiv.innerHTML = '';
        const filtered = db.courses.filter(c => c.title.toLowerCase().includes(query.toLowerCase()));
        
        if(filtered.length === 0) {
            listDiv.innerHTML = '<p style="text-align:center; color: #888;">No courses found matching your search.</p>';
            return;
        }

        filtered.forEach(course => {
            const isEnrolled = db.enrollments.find(e => e.userId === currentUser.id && e.courseId === course.id);
            const reviews = db.reviews.filter(r => r.courseId === course.id);
            const avg = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) : 0;
            const stars = '★'.repeat(Math.round(avg)) + '☆'.repeat(5 - Math.round(avg));
            
            const card = document.createElement('div');
            card.className = 'card';
            card.innerHTML = `
                <div class="course-img" style="background-color: ${getRandomColor()}"></div>
                <span class="instructor-badge">${course.instructorName}</span>
                <h3>${course.title}</h3>
                <p>${course.description}</p>
                <p><small>${course.lessons.length} Lessons • <span style="color:#f1c40f">${stars}</span> (${reviews.length})</small></p>
                ${isEnrolled 
                    ? `<button class="btn btn-outline" onclick="navTo('my-courses')">Go to Course</button>` 
                    : `<button class="btn btn-primary" onclick="enroll(${course.id})">Enroll Now</button>`
                }
            `;
            listDiv.appendChild(card);
        });
    };

    renderList('');
    document.getElementById('course-search').addEventListener('keyup', (e) => renderList(e.target.value));
}

function renderMyCourses(container) {
    const myEnrollments = db.enrollments.filter(e => e.userId === currentUser.id);
    
    if(myEnrollments.length === 0) {
        container.innerHTML = `<p style="text-align:center; color:#999; margin-top:50px;">You haven't enrolled in any courses yet.</p>`;
        return;
    }

    myEnrollments.forEach(enrollment => {
        const course = db.courses.find(c => c.id === enrollment.courseId);
        if(!course) return;

        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <h3>${course.title}</h3>
            <div class="progress-track">
                <div class="progress-fill" style="width: ${enrollment.progress}%"></div>
            </div>
            <p><small>${enrollment.progress}% Complete</small></p>
            ${enrollment.progress === 100 
                ? `<button class="btn btn-primary" onclick="viewCertificate(${course.id})">View Certificate</button>`
                : `<button class="btn btn-primary" onclick="openCourseView(${course.id})">Resume Learning</button>`
            }
        `;
        container.appendChild(card);
    });
}

function renderProfile(container) {
    const profileImg = currentUser.profilePic 
        ? `<img src="${currentUser.profilePic}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`
        : `<i class="fas fa-user"></i>`;

    const completed = db.enrollments.filter(e => e.userId === currentUser.id && e.progress === 100);
    let certsHTML = '';
    if (completed.length > 0) {
        certsHTML = `<div class="card"><h3>My Certificates</h3>`;
        completed.forEach(e => {
             const c = db.courses.find(course => course.id === e.courseId);
             if(c) {
                 certsHTML += `
                    <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom: 1px solid #334155;">
                        <span style="font-weight:bold;">${c.title}</span>
                        <button class="btn btn-primary" style="width:auto; margin:0; padding:5px 15px; font-size:0.8rem;" onclick="viewCertificate(${c.id})">View</button>
                    </div>`;
             }
        });
        certsHTML += `</div>`;
    }

    container.innerHTML = `
        <div class="card" style="text-align:center;">
            <div style="width:100px; height:100px; background:#334155; border-radius:50%; margin:0 auto 10px; display:flex; align-items:center; justify-content:center; font-size:3rem; overflow:hidden; border: 2px solid var(--primary);">
                ${profileImg}
            </div>
            <input type="file" id="profile-upload" accept="image/*" style="display:none" onchange="uploadProfilePic(this)">
            <button class="btn btn-outline" style="margin-bottom:15px; font-size:0.8rem; padding:5px 10px; width:auto;" onclick="document.getElementById('profile-upload').click()">Change Photo</button>
            <h2>${currentUser.name}</h2>
            <p>@${currentUser.username}</p>
            <span class="instructor-badge">${currentUser.role.toUpperCase()}</span>
            <hr style="margin:15px 0; border:0; border-top:1px solid #eee;">
            <p style="text-align:left;"><b>Email:</b> ${currentUser.email || 'N/A'}</p>
            <p style="text-align:left;"><b>Bio:</b> ${currentUser.bio}</p>
        </div>
        ${currentUser.role === 'student' ? `
        <div class="card">
            <h3>Stats</h3>
            <p>Courses Enrolled: ${db.enrollments.filter(e => e.userId === currentUser.id).length}</p>
            <p>Certificates Earned: ${completed.length}</p>
        </div>` : ''}
        ${certsHTML}
    `;
}

function uploadProfilePic(input) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            currentUser.profilePic = e.target.result;
            // Update DB
            const userIdx = db.users.findIndex(u => u.id === currentUser.id);
            if(userIdx !== -1) {
                db.users[userIdx] = currentUser;
                saveDB();
                localStorage.setItem('lmsUser', JSON.stringify(currentUser));
                navTo('profile'); // Re-render
            }
        };
        reader.readAsDataURL(input.files[0]);
    }
}

function viewCertificate(courseId) {
    const course = db.courses.find(c => c.id === courseId);
    const content = document.getElementById('main-content');
    
    content.innerHTML = `
        <div style="text-align:center; margin-bottom: 20px;">
            <button class="btn btn-outline" onclick="navTo('my-courses')">Back to Courses</button>
            <button class="btn btn-primary" onclick="window.print()">Print / Download PDF</button>
        </div>
        <div id="certificate" style="
            border: 10px solid #00d2ff; 
            padding: 40px; 
            background: #f8f9fa; 
            color: #333; 
            text-align: center; 
            max-width: 800px; 
            margin: 0 auto;
            font-family: serif;
            position: relative;
        ">
            <div style="position: absolute; top:0; left:0; width:100%; height:100%; background: url('logo.png') no-repeat center; opacity: 0.05; background-size: contain;"></div>
            <div style="position: relative; z-index: 1;">
                <img src="logo.png" style="height: 80px; margin-bottom: 20px;">
                <h1 style="color: #0f172a !important; font-size: 2.5rem; margin-bottom: 10px;">Certificate of Completion</h1>
                <p style="font-size: 1.2rem; color: #555;">This is to certify that</p>
                <h2 style="font-size: 2rem; color: #00d2ff !important; margin: 15px 0; text-decoration: underline;">${currentUser.name}</h2>
                <p style="font-size: 1.2rem; color: #555;">has successfully completed the course</p>
                <h3 style="font-size: 1.8rem; color: #333 !important; margin: 15px 0;">${course.title}</h3>
                <p style="color: #555;">Instructor: ${course.instructorName}</p>
                <p style="color: #555;">Date: ${new Date().toLocaleDateString()}</p>
                
                <div style="margin-top: 40px; display: flex; justify-content: space-around; color: #333;">
                    <div style="text-align: center;">
                        <div style="border-bottom: 1px solid #333; width: 150px; margin: 0 auto 5px;"></div>
                        <small>Alok Tech Skills</small>
                    </div>
                    <div style="text-align: center;">
                        <div style="border-bottom: 1px solid #333; width: 150px; margin: 0 auto 5px;"></div>
                        <small>Instructor Signature</small>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// --- DASHBOARD (Admin / Instructor) ---

function renderDashboard(container) {
    // Platform Stats (Admin only)
    if (currentUser.role === 'admin') {
        container.innerHTML += `
            <div class="card" style="background: #2f3640; color: white;">
                <h3>Platform Stats</h3>
                <div style="display:flex; justify-content:space-between; margin-top:10px;">
                    <div style="text-align:center;">
                        <h2>${db.users.length}</h2>
                        <small>Users</small>
                    </div>
                    <div style="text-align:center;">
                        <h2>${db.courses.length}</h2>
                        <small>Courses</small>
                    </div>
                    <div style="text-align:center;">
                        <h2>${db.enrollments.length}</h2>
                        <small>Enrollments</small>
                    </div>
                </div>
            </div>
            <div class="card">
                <h3>Actions</h3>
                <button class="btn btn-danger" onclick="alert('Feature simulated: Deleted old logs')">Clean Logs</button>
            </div>
        `;
    }

    // Create Course Form
    container.innerHTML += `
        <div class="card">
            <h3>Create New Course</h3>
            <div class="form-group">
                <label>Title</label>
                <input type="text" id="new-course-title">
            </div>
            <div class="form-group">
                <label>Description</label>
                <textarea id="new-course-desc"></textarea>
            </div>
            <div class="form-group">
                <label>First Lesson (Video URL)</label>
                <input type="text" id="new-course-video" placeholder="MP4 Link">
            </div>
            <button class="btn btn-primary" onclick="createCourse()">Upload Course</button>
        </div>
    `;

    // List of Managed Courses (Delete option)
    const managedCourses = currentUser.role === 'admin' 
        ? db.courses 
        : db.courses.filter(c => c.instructorId === currentUser.id);

    managedCourses.forEach(c => {
        const div = document.createElement('div');
        div.className = 'card';
        div.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <h4>${c.title}</h4>
                <i class="fas fa-trash" style="color:red; cursor:pointer;" onclick="deleteCourse(${c.id})"></i>
            </div>
            <small>${c.students.length} Students enrolled</small>
        `;
        container.appendChild(div);
    });
}

// --- COURSE LOGIC ---

function enroll(courseId) {
    if(currentUser.role === 'admin') return alert("Admins cannot enroll.");
    
    // Add to enrollments
    db.enrollments.push({
        userId: currentUser.id,
        courseId: courseId,
        completedLessons: [],
        progress: 0,
        lastAccessed: new Date().toISOString()
    });

    // Add to course student list
    const course = db.courses.find(c => c.id === courseId);
    course.students.push(currentUser.id);

    saveDB();
    alert("Enrolled successfully!");
    navTo('my-courses');
}

function createCourse() {
    const title = document.getElementById('new-course-title').value;
    const desc = document.getElementById('new-course-desc').value;
    const vid = document.getElementById('new-course-video').value;

    if(!title || !desc) return alert("Please fill details");

    const newCourse = {
        id: Date.now(),
        title: title,
        description: desc,
        instructorId: currentUser.id,
        instructorName: currentUser.name,
        lessons: [
            { id: 'l-'+Date.now(), title: "Introduction", type: "video", content: vid || "https://youtu.be/tVzUXW6siu0?si=hl_VI5CE2AXyRlNM" }
        ],
        students: []
    };

    db.courses.push(newCourse);
    
    // Notify students
    db.users.filter(u => u.role === 'student').forEach(u => {
        addNotification(u.id, `New Course Available: ${title}`);
    });

    saveDB();
    alert("Course Created!");
    navTo('dashboard');
}

function deleteCourse(id) {
    if(!confirm("Delete this course?")) return;
    db.courses = db.courses.filter(c => c.id !== id);
    // Cleanup enrollments
    db.enrollments = db.enrollments.filter(e => e.courseId !== id);
    saveDB();
    navTo('dashboard');
}

// --- PLAYER LOGIC ---

let currentPlayingCourse = null;
let currentLessonId = null;
let playerInstance = null;

function openCourseView(courseId) {
    const course = db.courses.find(c => c.id === courseId);
    currentPlayingCourse = course;
    
    const enrollment = db.enrollments.find(e => e.userId === currentUser.id && e.courseId === courseId) || { completedLessons: [] };
    
    const reviews = db.reviews.filter(r => r.courseId === course.id);
    const avg = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : "N/A";
    
    const content = document.getElementById('main-content');
    content.innerHTML = `
        <button class="btn btn-outline" style="width:auto; margin-bottom:10px;" onclick="navTo('home')">Back</button>
        <div class="card">
            <h2>${course.title}</h2>
            <p>${course.description}</p>
        </div>
        <div class="card">
            <h3>Course Content</h3>
            <div id="lesson-list"></div>
        </div>
        <div class="card">
            <h3>Reviews (${avg} <i class="fas fa-star" style="color:#f1c40f"></i>)</h3>
            ${enrollment.userId ? `
                <div style="margin-bottom:20px; padding-bottom:20px; border-bottom:1px solid #334155;">
                    <h4>Write a Review</h4>
                    <select id="review-rating" style="width:100px; display:inline-block; padding: 5px;">
                        <option value="5">5 Stars</option>
                        <option value="4">4 Stars</option>
                        <option value="3">3 Stars</option>
                        <option value="2">2 Stars</option>
                        <option value="1">1 Star</option>
                    </select>
                    <textarea id="review-text" placeholder="Share your experience..." style="width:100%; margin-top:10px; padding:10px;"></textarea>
                    <button class="btn btn-primary" onclick="submitReview(${course.id})">Post Review</button>
                </div>
            ` : ''}
            <div id="course-reviews">
                ${reviews.length === 0 ? '<p>No reviews yet.</p>' : reviews.map(r => {
                    const u = db.users.find(user => user.id === r.userId);
                    return `
                    <div style="margin-bottom:15px; border-bottom:1px solid #334155; padding-bottom:10px;">
                        <div style="display:flex; justify-content:space-between;">
                            <strong>${u ? u.name : 'Unknown User'}</strong>
                            <span style="color:#f1c40f">${'★'.repeat(r.rating)}</span>
                        </div>
                        <p>${r.comment}</p>
                        <small style="opacity:0.7">${new Date(r.date).toLocaleDateString()}</small>
                    </div>`;
                }).join('')}
            </div>
        </div>
    `;

    const list = document.getElementById('lesson-list');
    course.lessons.forEach(lesson => {
        const isCompleted = enrollment.completedLessons.includes(lesson.id);
        const item = document.createElement('div');
        item.className = `lesson-item ${isCompleted ? 'completed' : ''}`;
        item.innerHTML = `
            <span>
                <i class="fas ${lesson.type === 'video' ? 'fa-play-circle' : 'fa-file-alt'}"></i> 
                ${lesson.title}
            </span>
            ${isCompleted ? '<i class="fas fa-check-circle"></i>' : ''}
        `;
        item.onclick = () => playLesson(lesson);
        list.appendChild(item);
    });
}

function submitReview(courseId) {
    const rating = parseInt(document.getElementById('review-rating').value);
    const comment = document.getElementById('review-text').value;
    
    if(!comment) return alert("Please write a comment");

    db.reviews.push({
        id: Date.now(),
        courseId: courseId,
        userId: currentUser.id,
        rating: rating,
        comment: comment,
        date: new Date().toISOString()
    });
    
    saveDB();
    alert("Review submitted!");
    openCourseView(courseId);
}

function playLesson(lesson) {
    currentLessonId = lesson.id;
    const player = document.getElementById('lesson-player');
    const title = document.getElementById('player-title');
    const body = document.getElementById('player-content');
    
    // Show modal first to ensure dimensions are calculated correctly by players
    player.classList.remove('hidden');

    if (playerInstance) {
        playerInstance.destroy();
        playerInstance = null;
    }

    title.innerText = lesson.title;
    
    if(lesson.type === 'video') {
        let ytId = null;
        
        try {
            const url = new URL(lesson.content);
            if (url.hostname.includes('youtube.com')) {
                ytId = url.searchParams.get('v');
            } else if (url.hostname === 'youtu.be') {
                ytId = url.pathname.slice(1);
            }
            if (ytId) ytId = ytId.replace(/\/$/, '');
        } catch (e) {
            const match = lesson.content.match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/);
            ytId = (match && match[2].length === 11) ? match[2] : null;
        }

        if (ytId && ytId.length === 11) {
            body.innerHTML = `
                <div class="lesson-content-video" style="height: 50vh; width: 100%; background: #000;">
                    <iframe 
                        src="https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1&playsinline=1&controls=1" 
                        title="YouTube video player"
                        frameborder="0" 
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
                        allowfullscreen
                        style="width: 100%; height: 100%; border: none;"
                    ></iframe>
                </div>
                <p>Watch the video to complete this lesson.</p>
            `;
        } else {
            body.innerHTML = `
                <video id="player" class="lesson-content-video" playsinline controls style="height: 50vh; width: 100%;">
                    <source src="${lesson.content}" type="video/mp4">
                    Your browser does not support the video tag.
                </video>
                <p>Watch the video to complete this lesson.</p>
            `;
            // Initialize Plyr only for native video files to avoid YouTube API errors
            playerInstance = new Plyr('#player');
        }
    } else {
        body.innerHTML = `<div class="card"><p>${lesson.content}</p></div>`;
    }

    // Quiz Integration
    if (lesson.quiz && lesson.quiz.length > 0) {
        const quizSection = document.createElement('div');
        quizSection.innerHTML = `
            <div style="margin-top: 30px; border-top: 1px solid #334155; padding-top: 20px;">
                <h3 style="color: var(--primary);">Quiz: Test Your Knowledge</h3>
                <div id="quiz-start-view">
                    <p>Answer ${lesson.quiz.length} questions to check your understanding.</p>
                    <button class="btn btn-primary" onclick="renderQuiz()">Start Quiz</button>
                </div>
                <div id="quiz-container" class="hidden" style="margin-top: 20px; background: #f1f5f9; padding: 20px; border-radius: 8px; color: #333;"></div>
            </div>
        `;
        body.appendChild(quizSection);
    }

}

function renderQuiz() {
    const lesson = currentPlayingCourse.lessons.find(l => l.id === currentLessonId);
    const container = document.getElementById('quiz-container');
    document.getElementById('quiz-start-view').classList.add('hidden');
    container.classList.remove('hidden');
    
    let html = '';
    lesson.quiz.forEach((q, idx) => {
        html += `
            <div class="quiz-question" style="margin-bottom: 20px;">
                <p style="font-weight: bold; margin-bottom: 10px;">${idx + 1}. ${q.question}</p>
                ${q.options.map((opt, i) => `
                    <div style="margin-bottom: 5px;">
                        <label style="cursor: pointer; display: flex; align-items: center;">
                            <input type="radio" name="q-${idx}" value="${i}" style="margin-right: 10px; width: auto;"> 
                            ${opt}
                        </label>
                    </div>
                `).join('')}
            </div>
        `;
    });
    html += `<button class="btn btn-success" onclick="submitQuiz()">Submit Answers</button>`;
    container.innerHTML = html;
}

function submitQuiz() {
    const lesson = currentPlayingCourse.lessons.find(l => l.id === currentLessonId);
    let score = 0;
    const container = document.getElementById('quiz-container');
    
    lesson.quiz.forEach((q, idx) => {
        const selected = document.querySelector(`input[name="q-${idx}"]:checked`);
        if (selected && parseInt(selected.value) === q.correct) {
            score++;
        }
    });
    
    const percentage = Math.round((score / lesson.quiz.length) * 100);
    let msgColor = percentage >= 70 ? 'green' : 'red';
    let msgText = percentage >= 70 ? 'Great job! You passed.' : 'Keep learning and try again.';
    
    container.innerHTML = `
        <div style="text-align: center;">
            <h3 style="color: ${msgColor};">${score} / ${lesson.quiz.length} Correct</h3>
            <p>${msgText}</p>
            <button class="btn btn-outline" onclick="renderQuiz()">Retake Quiz</button>
        </div>
    `;
}

function closePlayer() {
    const player = document.getElementById('lesson-player');
    if (playerInstance) {
        playerInstance.destroy();
        playerInstance = null;
    }
    document.getElementById('player-content').innerHTML = ''; // Stop video/iframe
    player.classList.add('hidden');
    // Refresh course view to update checks
    openCourseView(currentPlayingCourse.id);
}

function markLessonComplete() {
    const enrollment = db.enrollments.find(e => e.userId === currentUser.id && e.courseId === currentPlayingCourse.id);
    
    if(!enrollment.completedLessons.includes(currentLessonId)) {
        enrollment.completedLessons.push(currentLessonId);
        
        // Recalculate progress
        const total = currentPlayingCourse.lessons.length;
        const done = enrollment.completedLessons.length;
        enrollment.progress = Math.round((done / total) * 100);
        
        saveDB();
        
        if (enrollment.progress === 100) {
            alert("Congratulations! You have completed the course. View your certificate in 'My Learning'.");
            closePlayer();
            navTo('my-courses');
        } else {
            alert("Lesson Completed!");
            closePlayer();
        }
    } else {
        alert("Already completed!");
        closePlayer();
    }
}

function getRandomColor() {
    // Updated colors to match the Alok Tech Skills logo (Cyan/Blue theme)
    const colors = ['#00d2ff', '#0097e6', '#00a8ff', '#487eb0', '#00cec9'];
    return colors[Math.floor(Math.random() * colors.length)];
}

// --- NOTIFICATIONS ---

function addNotification(userId, message) {
    if (!db.notifications) db.notifications = [];
    db.notifications.push({
        id: Date.now() + Math.random(),
        userId: userId,
        message: message,
        date: new Date().toISOString(),
        read: false
    });
    saveDB();
    updateNotificationBadge();
}

function toggleNotifications() {
    const container = document.getElementById('notification-dropdown');
    if (container.classList.contains('hidden')) {
        renderNotificationList();
        container.classList.remove('hidden');
    } else {
        container.classList.add('hidden');
    }
}

function renderNotificationList() {
    const list = document.getElementById('notification-list');
    const myNotifs = (db.notifications || []).filter(n => n.userId === currentUser.id).sort((a,b) => new Date(b.date) - new Date(a.date));
    
    if (myNotifs.length === 0) {
        list.innerHTML = '<p style="padding:15px; text-align:center; color:#888;">No notifications</p>';
    } else {
        list.innerHTML = myNotifs.map(n => `
            <div style="padding:10px; border-bottom:1px solid #eee; ${n.read ? '' : 'background:rgba(0, 210, 255, 0.1);'}">
                <small style="opacity:0.7;">${new Date(n.date).toLocaleDateString()}</small>
                <p style="margin:5px 0; font-size:0.9rem;">${n.message}</p>
            </div>
        `).join('');
    }

    // Mark displayed as read
    if(myNotifs.length > 0) {
        myNotifs.forEach(n => n.read = true);
        saveDB();
        updateNotificationBadge();
    }
}

function updateNotificationBadge() {
    if (!currentUser) return;
    const count = (db.notifications || []).filter(n => n.userId === currentUser.id && !n.read).length;
    const badge = document.getElementById('notif-badge');
    if(badge) {
        badge.innerText = count;
        badge.style.display = count > 0 ? 'block' : 'none';
    }
}

// --- THEME & BRANDING ---

function customizeUI() {
    // 1. Inject CSS for Dark/Cyan Theme matching the logo
    const style = document.createElement('style');
    style.innerHTML = `
        :root { --primary: #00d2ff; --dark-bg: #020617; --card-bg: #1e293b; --text: #f1f5f9; }
        
        /* Dark Theme Scoped Styles */
        body.dark-theme { background-color: var(--dark-bg) !important; color: var(--text) !important; font-family: sans-serif; }
        body.dark-theme .card { background-color: var(--card-bg) !important; color: var(--text) !important; border: 1px solid #334155; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.5); }
        body.dark-theme .btn-primary { background-color: var(--primary) !important; color: #000 !important; font-weight: bold; border: none; }
        body.dark-theme .btn-outline { border: 1px solid var(--primary) !important; color: var(--primary) !important; background: transparent; }
        body.dark-theme input, body.dark-theme textarea, body.dark-theme select { background: #334155 !important; color: white !important; border: 1px solid #475569 !important; }
        body.dark-theme nav, body.dark-theme header, body.dark-theme .navbar, body.dark-theme .app-header { background: var(--dark-bg) !important; border-bottom: 1px solid #1e293b; }
        body.dark-theme h1, body.dark-theme h2, body.dark-theme h3, body.dark-theme h4 { color: white !important; }
        body.dark-theme .instructor-badge { background: #334155 !important; color: var(--primary) !important; border: 1px solid var(--primary); }
        body.dark-theme a { color: var(--primary); }
        
        body.dark-theme #notification-dropdown { background: #1e293b !important; border-color: #334155 !important; color: #f1f5f9 !important; }
        body.dark-theme #notification-dropdown div { border-bottom-color: #334155 !important; }
        
        /* Global / Structural */
        .auth-container input { background: white !important; color: black !important; }
        .app-header { height: auto !important; padding: 10px 20px !important; }
        @media print {
            body * { visibility: hidden; }
            #certificate, #certificate * { visibility: visible; }
            #certificate { position: absolute; left: 0; top: 0; width: 100%; border: 5px solid #00d2ff !important; }
        }
    `;
    document.head.appendChild(style);

    // 2. Set Default Theme (Dark)
    document.body.classList.add('dark-theme');

    // 2. Replace "Learnhub" text with Logo Image
    document.title = "Alok Tech Skills";
    // Searches for common header elements containing the text
    const elements = document.querySelectorAll('h1, .logo, .brand, a.navbar-brand, div');
    elements.forEach(el => {
        if (el.innerText && el.innerText.trim().toLowerCase() === 'learnhub') {
            el.innerHTML = '<img src="logo.png" alt="Alok Tech Skills" style="width: 20vw; min-width: 150px; max-width: 300px; height: auto; vertical-align: middle;">';
        }
    });

    // 3. Add "Forgot Password" link to Login Form
    const loginPass = document.getElementById('login-password');
    if (loginPass && !document.getElementById('forgot-pw-link')) {
        const linkDiv = document.createElement('div');
        linkDiv.id = 'forgot-pw-link';
        linkDiv.style.cssText = 'text-align: right; margin-bottom: 15px; margin-top: -10px;';
        linkDiv.innerHTML = '<a href="#" onclick="alert(\'Reset password feature is currently disabled in this demo.\'); return false;" style="color: var(--primary); text-decoration: none; font-size: 0.9rem;">Forgot Password?</a>';
        loginPass.parentNode.insertBefore(linkDiv, loginPass.nextSibling);
    }

    // 4. Add Dark Mode Toggle & Notifications to Navbar
    const header = document.querySelector('.app-header');
    if (header) {
        const controls = document.createElement('div');
        controls.style.display = 'flex';
        controls.style.alignItems = 'center';

        // Notification Bell
        const notifBtn = document.createElement('div');
        notifBtn.style.cssText = 'position: relative; margin-right: 20px; cursor: pointer; color: var(--primary); font-size: 1.5rem;';
        notifBtn.innerHTML = `
            <i class="fas fa-bell" onclick="toggleNotifications()"></i>
            <span id="notif-badge" style="position: absolute; top: -5px; right: -5px; background: red; color: white; font-size: 0.7rem; padding: 2px 5px; border-radius: 50%; display: none;">0</span>
            <div id="notification-dropdown" class="hidden" style="position: absolute; top: 40px; right: -10px; width: 300px; background: white; border: 1px solid #ddd; box-shadow: 0 4px 10px rgba(0,0,0,0.1); border-radius: 8px; z-index: 1000; max-height: 400px; overflow-y: auto; cursor: default; text-align: left;">
                <div id="notification-list" style="color: var(--text);"></div>
            </div>
        `;
        controls.appendChild(notifBtn);

        const toggleBtn = document.createElement('button');
        toggleBtn.innerHTML = '<i class="fas fa-sun"></i>';
        toggleBtn.style.cssText = 'background:transparent; border:none; color:var(--primary); font-size:1.5rem; cursor:pointer;';
        toggleBtn.onclick = () => {
            document.body.classList.toggle('dark-theme');
            const isDark = document.body.classList.contains('dark-theme');
            toggleBtn.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
        };
        controls.appendChild(toggleBtn);
        
        header.appendChild(controls);
    }
}

// Start
init();