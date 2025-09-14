<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Dashboard - Admin & Users</title>
  <style>
    /* 🌐 Base */
    body { 
      font-family: "Segoe UI", Tahoma, sans-serif; 
      margin: 0; 
      padding: 0; 
      background: linear-gradient(135deg, #667eea, #764ba2); 
      color: #333; 
    }

    .container { 
      width: 90%; 
      max-width: 1200px; 
      margin: 40px auto; 
      background: #fff; 
      padding: 30px; 
      border-radius: 15px; 
      box-shadow: 0 8px 20px rgba(0,0,0,0.15); 
      animation: fadeIn 0.6s ease-in-out;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* 🔗 Links */
    a { 
      display: inline-block; 
      margin: 10px 20px 20px 0; 
      padding: 10px 18px; 
      background: #667eea; 
      color: white; 
      text-decoration: none; 
      font-weight: bold; 
      border-radius: 8px; 
      transition: 0.3s ease; 
    }
    a:hover { background: #5563c1; transform: scale(1.05); }

    /* 📊 Headings */
    h2 { 
      margin: 30px 0 15px; 
      color: #444; 
      border-left: 5px solid #667eea; 
      padding-left: 10px; 
    }

    /* 📋 Tables */
    table { 
      border-collapse: collapse; 
      width: 100%; 
      margin-bottom: 30px; 
      background: #fafafa; 
      border-radius: 10px; 
      overflow: hidden; 
      box-shadow: 0 4px 12px rgba(0,0,0,0.1); 
    }
    th, td { 
      padding: 12px 15px; 
      text-align: left; 
      font-size: 15px;
    }
    th { 
      background: #667eea; 
      color: white; 
      text-transform: uppercase; 
      font-size: 14px; 
      letter-spacing: 0.5px; 
    }
    tr:nth-child(even) { background: #f9f9f9; }
    tr:hover { background: #f1f5ff; transition: 0.2s; }

    /* 📱 Responsive */
    @media (max-width: 768px) {
      .container { padding: 15px; }
      table, thead, tbody, th, td, tr { display: block; width: 100%; }
      thead tr { display: none; }
      tr { 
        margin-bottom: 15px; 
        background: #fff; 
        border: 1px solid #ccc; 
        border-radius: 8px; 
        padding: 10px; 
        box-shadow: 0 2px 6px rgba(0,0,0,0.05);
      }
      td { 
        text-align: right; 
        padding-left: 50%; 
        position: relative; 
      }
      td::before { 
        content: attr(data-label); 
        position: absolute; 
        left: 15px; 
        width: 45%; 
        text-align: left; 
        font-weight: bold; 
        color: #667eea; 
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- 🔗 Navigation -->
    <a href="/adminLogin">Go to Admin Login</a>
    <a href="/userLogin">Go to User Login</a>

    <!-- 👨‍💼 Admin Table -->
    <h2>Admins</h2>
    <table id="adminsTable">
      <thead>
        <tr>
          <th>ID</th>
          <th>Name</th>
          <th>Department</th>
          <th>Department ID</th>
        </tr>
      </thead>
      <tbody></tbody>
    </table>

    <!-- 👥 User Table -->
    <h2>Users</h2>
    <table id="usersTable">
      <thead>
        <tr>
          <th>ID</th>
          <th>First Name</th>
          <th>Last Name</th>
          <th>Gender</th>
          <th>Age</th>
          <th>Address</th>
          <th>Email</th>
        </tr>
      </thead>
      <tbody></tbody>
    </table>
  </div>

  <script>
    // 👨‍💼 Fetch and display admins
    async function fetchAdmins() {
      try {
        const res = await fetch("/api/admins");
        const data = await res.json();
        if (data.success) {
          const tbody = document.querySelector("#adminsTable tbody");
          tbody.innerHTML = "";
          data.data.forEach(admin => {
            const row = `<tr>
              <td data-label="ID">${admin.id}</td>
              <td data-label="Name">${admin.name}</td>
              <td data-label="Department">${admin.department_name}</td>
              <td data-label="Department ID">${admin.department_id}</td>
            </tr>`;
            tbody.innerHTML += row;
          });
        } else {
          console.error("Failed to fetch admins:", data.message);
        }
      } catch (err) {
        console.error("Error fetching admins:", err);
      }
    }

    // 👥 Fetch and display users
    async function fetchUsers() {
      try {
        const res = await fetch("/api/users");
        const data = await res.json();
        if (data.success) {
          const tbody = document.querySelector("#usersTable tbody");
          tbody.innerHTML = "";
          data.data.forEach(user => {
            const row = `<tr>
              <td data-label="ID">${user.id}</td>
              <td data-label="First Name">${user.first_name}</td>
              <td data-label="Last Name">${user.last_name}</td>
              <td data-label="Gender">${user.gender}</td>
              <td data-label="Age">${user.age}</td>
              <td data-label="Address">${user.address}</td>
              <td data-label="Email">${user.email_id}</td>
            </tr>`;
            tbody.innerHTML += row;
          });
        } else {
          console.error("Failed to fetch users:", data.message);
        }
      } catch (err) {
        console.error("Error fetching users:", err);
      }
    }

    // 🚀 Load tables on page load
    fetchAdmins();
    fetchUsers();
  </script>
</body>
</html>
