const jwt = require('jsonwebtoken');

// Use the same JWT secret as in .env
const JWT_SECRET = "44e8791a1c305e312f01da6d5e3b404652d4fea37a48d998d82fd9d22bc82815";

// Create a test user payload
const testUser = {
  userId: "cmf4t2rua0000d7w8lutcri05",
  email: "test@example.com", 
  role: "STUDENT",
  iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60) // 7 days
};

// Generate token
const token = jwt.sign(testUser, JWT_SECRET);

console.log("Generated test token:");
console.log(token);
console.log("\nToken length:", token.length);
console.log("User data:", JSON.stringify({
  "id": "cmf4t2rua0000d7w8lutcri05",
  "email": "test@example.com",
  "username": "testuser", 
  "name": "测试用户",
  "role": "STUDENT"
}, null, 2));