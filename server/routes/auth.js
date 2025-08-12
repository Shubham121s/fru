const express = require("express")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const router = express.Router()

// Simple in-memory user for demo (in production, use a User model)
const users = [
  {
    id: 1,
    username: "admin@greencart.com", // Updated to match frontend email format
    email: "admin@greencart.com",
    password: "$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi", // password: admin123
    role: "admin",
    name: "Admin User",
  },
]

// POST login
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body

    const user = users.find((u) => u.username === username || u.email === username)
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" })
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" })
    }

    // Create token
    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        email: user.email, // Added email to token
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRE,
      },
    )

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email, // Added email to response
        name: user.name, // Added name to response
        role: user.role,
      },
    })
  } catch (error) {
    console.error("Login error:", error) // Added error logging
    res.status(500).json({ message: error.message })
  }
})

module.exports = router
