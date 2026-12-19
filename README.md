# Airbnb Clone 🏡

A full-stack Airbnb-inspired web application where users can explore property listings, view property details, create new listings, and manage their accommodations.

## 🚀 Features

- User authentication and authorization
- Create, edit, and delete property listings
- View detailed information about properties
- Upload property images
- Review and rating functionality
- MongoDB database integration
- Responsive user interface
- Server-side validation and error handling

## 🛠️ Technologies Used

- **Frontend:** HTML, CSS, JavaScript, EJS, Bootstrap
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas
- **Authentication:** Passport.js
- **Other tools:** Mongoose, Git, GitHub

## 📁 Project Structure

```text
MAJORPROJECT/
│
├── init/
│   └── index.js
├── models/
├── public/
│   ├── css/
│   ├── js/
│   └── images/
├── routes/
├── views/
│   ├── listings/
│   └── includes/
├── app.js
├── middleware.js
├── package.json
├── package-lock.json
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Keerthayargol/Airbnb_clone.git
```

### 2. Open the project folder

```bash
cd Airbnb_clone
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the root directory and add your own configuration:

```env
ATLASDB_URL=your_mongodb_connection_string
SECRET=your_session_secret
```

Add any other environment variables required by your application.

**Important:** Never upload your `.env` file or expose your database credentials.

### 5. Run the application

```bash
node app.js
```

Open your browser and visit:

```text
http://localhost:7070
```

## 🌐 GitHub Repository

[Airbnb Clone – GitHub](https://github.com/Keerthayargol/Airbnb_clone)

## 👨‍💻 Author

Developed as a full-stack web development project.

---

⭐ If you like this project, feel free to star the repository!
