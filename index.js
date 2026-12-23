const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();
const app = express();

const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'https://e-commerce-review-frontend-rho.vercel.app'
];

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  next();
});

app.use(express.json());




const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }
}, { timestamps: true });

const User = mongoose.model('user', UserSchema);

const AdminSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true }
}, { timestamps: true });

const Admin = mongoose.model('admin', AdminSchema);

const ProductSchema = new mongoose.Schema({
  name: String,
  category: String,
  price: String,
  discountedPrice: String,
  offerPercentage: String,
  ratings: Number,
  ratingUsers: Number,
  image: String,
  description: String,
  stock: String
}, { timestamps: true });

const Product = mongoose.model('product', ProductSchema);

const OrderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  productName: { type: String, required: true },
  price: { type: String, required: true },
  address: { type: String, required: true },
  status: { type: String, default: 'Ordered' },
  estimatedDelivery: { type: String }
}, { timestamps: true });

const Order = mongoose.model('order', OrderSchema);

// =====================================
// 3. MONGODB CONNECTION
// =====================================

let connectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGO_URI)
      .then(() => {
        console.log('MongoDB is connected successfully');
      })
      .catch((error) => {
        connectionPromise = null;
        console.error('MongoDB Error:', error.message);
        throw error;
      });
  }

  await connectionPromise;
};



const initializeAdmin = async () => {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;

  if (!username || !password) {
    console.log('Admin environment variables not configured');
    return;
  }

  await Admin.updateOne(
    { username },
    {
      $setOnInsert: {
        username,
        password
      }
    },
    { upsert: true }
  );

  console.log('Default Admin checked successfully');
};



app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'MongoDB connection failed'
    });
  }
});



app.get('/', (req, res) => {
  res.send('Frontend + Backend + MongoDB Connected!');
});

app.get('/health', (req, res) => {
  res.json({
    success: true,
    server: 'Running',
    database: mongoose.connection.readyState === 1
      ? 'Connected'
      : 'Disconnected'
  });
});

// =====================================
// 7. USER REGISTER
// =====================================

app.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.json({
        success: false,
        message: 'All fields are required'
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.json({
        success: false,
        message: 'This email is already registered! Please Login.'
      });
    }

    const newUser = await User.create({
      name,
      email: normalizedEmail,
      password
    });

    res.json({
      success: true,
      user: newUser,
      message: 'Registration successful! Now please Login.'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});


app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (!user) {
      return res.json({
        success: false,
        message: 'Account not found! Please Register / Sign Up first.'
      });
    }

    if (user.password !== password) {
      return res.json({
        success: false,
        message: 'Incorrect password! Please try again.'
      });
    }

    res.json({
      success: true,
      user: {
        name: user.name,
        email: user.email
      },
      message: 'Login successful'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});



app.get('/users', async (req, res) => {
  try {
    const users = await User.find()
      .sort({ createdAt: -1 })
      .select('-password');

    res.json({
      success: true,
      users
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});



app.post('/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    const admin = await Admin.findOne({
      username: username,
      password: password
    });

    if (admin) {
      return res.json({
        success: true,
        message: 'Admin login successful'
      });
    }

    res.json({
      success: false,
      message: 'Invalid Admin Username or Password'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});



app.post('/addProducts', async (req, res) => {
  try {
    const product = await Product.create(req.body);

    res.json({
      success: true,
      product
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});



app.get('/products', async (req, res) => {
  try {
    const products = await Product.find()
      .sort({ createdAt: -1 });

    res.json(products);

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});



app.get('/products/category/:category', async (req, res) => {
  try {
    const products = await Product.find({
      category: {
        $regex: new RegExp(req.params.category.trim(), 'i')
      }
    });

    res.json(products);

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});


app.delete('/products/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Product deleted successfully'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});



app.post('/addOrders', async (req, res) => {
  try {
    const orderData = {
      ...req.body,
      orderId: req.body.orderId
        ? req.body.orderId.toUpperCase()
        : `ORD${Math.floor(100 + Math.random() * 900)}`
    };

    const newOrder = await Order.create(orderData);

    res.json({
      success: true,
      order: newOrder,
      message: 'Order placed successfully'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});



app.get('/orders', async (req, res) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      orders
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});



app.get('/orders/:orderId', async (req, res) => {
  try {
    const order = await Order.findOne({
      orderId: req.params.orderId.toUpperCase()
    });

    if (order) {
      return res.json({
        success: true,
        order
      });
    }

    res.json({
      success: false,
      message: 'Order ID not found'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});



app.put('/orders/:orderId', async (req, res) => {
  try {
    const updatedOrder = await Order.findOneAndUpdate(
      { orderId: req.params.orderId.toUpperCase() },
      { status: req.body.status },
      { returnDocument: 'after' }
    );

    res.json({
      success: true,
      order: updatedOrder,
      message: 'Order status updated'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});



const PORT = process.env.PORT || 5000;

connectDB()
  .then(async () => {
    await initializeAdmin();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
  });








// const express = require('express');
// const mongoose = require('mongoose');
// const cors = require('cors');
// const dotenv = require('dotenv');
// const dns = require('dns');
// dotenv.config();
// dns.setServers(['8.8.8.8', '1.1.1.1']);
// const app = express();
// app.use(cors({
//   origin: [
//     'http://localhost:3000',
//         'http://localhost:5173',
//     'https://e-commerce-review-frontend-rho.vercel.app' 
//   ],
//   credentials: true
// }));

// app.use(express.json());
// mongoose.connect(process.env.MONGO_URI)
//   .then(() => {
//     console.log("MongoDB is connected");
//     Admin.findOne({ username: 'Neshiga' }).then((existingAdmin) => {
//       if (!existingAdmin) {
//         Admin.create({ username: 'Neshiga', password: 'Nesi123' })
//           .then(() => console.log("Default Admin created in MongoDB"));
//       }
//     });
//   })
//   .catch((error) => console.log("MongoDB Error:", error));
// const UserSchema = new mongoose.Schema({
//   name: { type: String, required: true },
//   email: { type: String, required: true, unique: true },
//   password: { type: String, required: true }
// }, { timestamps: true });

// const User = mongoose.model('user', UserSchema);
// app.post("/register", (req, res) => {
//   const { name, email, password } = req.body;
//   User.findOne({ email: email.toLowerCase() })
//     .then((existingUser) => {
//       if (existingUser) {
//         return res.json({ success: false, message: "This email is already registered! Please Login." });
//       }
//       User.create({ name, email: email.toLowerCase(), password })
//         .then((newUser) => res.json({ success: true, user: newUser, message: "Registration successful! Now please Login." }))
//         .catch((error) => res.json({ success: false, message: error.message }));
//     })
//     .catch((error) => res.json({ success: false, message: error.message }));
// });
// app.post("/login", (req, res) => {
//   const { email, password } = req.body;
//   User.findOne({ email: email.toLowerCase() })
//     .then((user) => {
//       if (!user) {
//         return res.json({ success: false, message: "Account not found! Please Register / Sign Up first." });
//       }
//       if (user.password !== password) {
//         return res.json({ success: false, message: "Incorrect password! Please try again." });
//       }
//       res.json({ success: true, user: { name: user.name, email: user.email }, message: "Login successful" });
//     })
//     .catch((error) => res.json({ success: false, message: error.message }));
// });
// app.get("/users", (req, res) => {
//   User.find().sort({ createdAt: -1 })
//     .then((users) => res.json({ success: true, users: users }))
//     .catch((error) => res.json({ success: false, message: error.message }));
// });
// const AdminSchema = new mongoose.Schema({
//   username: { type: String, required: true, unique: true },
//   password: { type: String, required: true }
// }, { timestamps: true });

// const Admin = mongoose.model('admin', AdminSchema);
// app.post("/admin/login", (req, res) => {
//   const { username, password } = req.body;
//   Admin.findOne({ username: username, password: password })
//     .then((admin) => {
//       if (admin) {
//         res.json({ success: true, message: "Admin login successful" });
//       } else {
//         res.json({ success: false, message: "Invalid Admin Username or Password" });
//       }
//     })
//     .catch((error) => res.json({ success: false, message: error.message }));
// });
// const ProductSchema = new mongoose.Schema({
//   name: String,
//   category: String,
//   price: String,
//   discountedPrice: String,
//   offerPercentage: String,
//   ratings: Number,
//   ratingUsers: Number,
//   image: String,
//   description: String,
//   stock: String
// }, { timestamps: true });
// const Product = mongoose.model('product', ProductSchema);
// app.post("/addProducts", (req, res) => {
//   Product.create(req.body)
//     .then((prod) => res.json({ success: true, product: prod }))
//     .catch((error) => res.json({ success: false, message: error.message }));
// });
// app.get("/products", (req, res) => {
//   Product.find().sort({ createdAt: -1 })
//     .then((products) => res.json(products))
//     .catch((error) => res.json({ success: false, message: error.message }));
// });
// app.get("/products/category/:category", (req, res) => {
//   Product.find({
//     category: { $regex: new RegExp(req.params.category.trim(), 'i') }
//   })
//     .then((products) => res.json(products))
//     .catch((error) => res.json({ success: false, message: error.message }));
// });

// app.delete("/products/:id", (req, res) => {
//   Product.findByIdAndDelete(req.params.id)
//     .then(() => res.json({ success: true, message: "Product deleted successfully" }))
//     .catch((error) => res.json({ success: false, message: error.message }));
// });
// const OrderSchema = new mongoose.Schema({
//   orderId: { type: String, required: true, unique: true },
//   productName: { type: String, required: true },
//   price: { type: String, required: true },
//   address: { type: String, required: true },
//   status: { type: String, default: 'Ordered' },
//   estimatedDelivery: { type: String }
// }, { timestamps: true });
// const Order = mongoose.model('order', OrderSchema);
// app.post("/addOrders", (req, res) => {
//   const orderData = {
//     ...req.body,
//     orderId: req.body.orderId ? req.body.orderId.toUpperCase() : `ORD${Math.floor(100 + Math.random() * 900)}`
//   };
//   Order.create(orderData)
//     .then((newOrder) => res.json({ success: true, order: newOrder, message: "Order placed successfully" }))
//     .catch((error) => res.json({ success: false, message: error.message }));
// });
// app.get("/orders", (req, res) => {
//   Order.find().sort({ createdAt: -1 })
//     .then((orders) => res.json({ success: true, orders: orders }))
//     .catch((error) => res.json({ success: false, message: error.message }));
// });
// app.get("/orders/:orderId", (req, res) => {
//   Order.findOne({ orderId: req.params.orderId.toUpperCase() })
//     .then((order) => {
//       if (order) {
//         res.json({ success: true, order: order });
//       } else {
//         res.json({ success: false, message: "Order ID not found" });
//       }
//     })
//     .catch((error) => res.json({ success: false, message: error.message }));
// });
// app.put("/orders/:orderId", (req, res) => {
//   Order.findOneAndUpdate(
//     { orderId: req.params.orderId.toUpperCase() },
//     { status: req.body.status },
//     {  returnDocument: 'after'  }
//   )
//     .then((updatedOrder) => res.json({ success: true, order: updatedOrder, message: "Order status updated" }))
//     .catch((error) => res.json({ success: false, message: error.message }));
// });
// app.get('/', (req, res) => {
//   res.send('Frontend + Backend + MongoDB Connected!');
// });
// const PORT = process.env.PORT || 5000;
// app.listen(PORT, '0.0.0.0', () => {
//   console.log(`Server running on port ${PORT}`);
// });
// module.exports = app;