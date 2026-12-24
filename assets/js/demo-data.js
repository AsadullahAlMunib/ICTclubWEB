/* Demo data for the ICT Club design preview.
   Everything here is sample data, clearly labelled in the UI.
   Replace with API calls when the backend is connected. */
window.DEMO = {
  club: { name: "ICT Club", tagline: "Learn, build, and grow together",
          institution: "Demo Institution", timezone: "Asia/Dhaka" },
  users: {
    admin:     { name: "Arif Chowdhury", role: "Admin",     initials: "AC" },
    moderator: { name: "Nusrat Jahan",   role: "Moderator", initials: "NJ" },
    teacher:   { name: "Dr. Kamrul Hasan", role: "Teacher", initials: "KH" },
    member:    { name: "Tanvir Ahmed",   role: "Member",    initials: "TA" },
    alumni:    { name: "Sharmin Akter",  role: "Alumni",    initials: "SA" },
    guest:     { name: "Rafiul Islam",   role: "Guest",     initials: "RI" }
  },
  stats: { members: 148, alumni: 62, eventsThisMonth: 6, attendance: 86,
           pendingJoins: 9, pendingApprovals: 14, projects: 23, courses: 8 },
  events: [
    { title: "Robotics Workshop: Line Follower", date: "28 Dec, 3:00 PM", venue: "ICT Lab", seats: "42/60", status: "published", tag: "Workshop" },
    { title: "Inter-Class Programming Contest", date: "4 Jan, 10:00 AM", venue: "Main Hall", seats: "78/100", status: "published", tag: "Contest" },
    { title: "AI & Machine Learning Seminar", date: "11 Jan, 4:00 PM", venue: "Seminar Room", seats: "31/80", status: "pending", tag: "Seminar" },
    { title: "Annual Project Showcase", date: "25 Jan, 9:00 AM", venue: "Auditorium", seats: "—", status: "draft", tag: "Showcase" }
  ],
  notices: [
    { title: "January session schedule published", when: "Today, 9:30 AM", audience: "All members", pinned: true },
    { title: "Programming contest registration is open", when: "Yesterday", audience: "Public", pinned: false },
    { title: "New ICT Lab usage rules", when: "2 days ago", audience: "All members", pinned: false }
  ],
  members: [
    { name: "Tanvir Ahmed", cls: "Class 10 · A", roll: "12", pos: "Member", att: 92, status: "active" },
    { name: "Nusrat Jahan", cls: "Class 10 · B", roll: "05", pos: "Moderator", att: 97, status: "active" },
    { name: "Mehedi Hasan", cls: "Class 9 · A", roll: "21", pos: "Member", att: 78, status: "active" },
    { name: "Farhana Rahman", cls: "Class 10 · A", roll: "03", pos: "President", att: 99, status: "active" },
    { name: "Sakibul Islam", cls: "Class 8 · C", roll: "17", pos: "Member", att: 64, status: "suspended" }
  ],
  projects: [
    { title: "Smart Attendance with QR", team: "Team Alpha · 4 members", progress: 80, status: "In progress" },
    { title: "Bangla Voice Assistant", team: "Team Nova · 3 members", progress: 55, status: "In progress" },
    { title: "Solar Weather Station", team: "Team Orbit · 5 members", progress: 100, status: "Completed" }
  ],
  courses: [
    { title: "Python Programming Basics", teacher: "Dr. Kamrul Hasan", students: 46, progress: 68 },
    { title: "Web Development with HTML/CSS/JS", teacher: "Ms. Farhana Rahman", students: 38, progress: 42 },
    { title: "Robotics with Arduino", teacher: "Mr. Tanvir Ahmed", students: 29, progress: 85 }
  ],
  exams: [
    { title: "ICT Olympiad Mock Test 3", when: "30 Dec", questions: 30, status: "published" },
    { title: "Python Quiz: Functions", when: "2 Jan", questions: 15, status: "draft" }
  ],
  blog: [
    { title: "How to build your first website", author: "Nusrat Jahan", when: "2 days ago", tag: "Tutorial" },
    { title: "Inside the Robotics Workshop", author: "Tanvir Ahmed", when: "5 days ago", tag: "Event Report" },
    { title: "A gentle path into learning AI", author: "Dr. Kamrul Hasan", when: "1 week ago", tag: "AI" }
  ],
  activity: [
    { text: "9 new join applications awaiting approval", when: "1 hour ago", color: "var(--warning)" },
    { text: "42 registrations for the Robotics Workshop", when: "3 hours ago", color: "var(--success)" },
    { text: "New blog post awaiting approval", when: "Yesterday", color: "var(--info)" },
    { text: "Weekly attendance rate is 86%", when: "Yesterday", color: "var(--accent)" }
  ],
  chart: { labels: ["Jul","Aug","Sep","Oct","Nov","Dec"],
           members: [96,104,112,121,134,148],
           attendance: [72,75,74,80,83,86] }
};
