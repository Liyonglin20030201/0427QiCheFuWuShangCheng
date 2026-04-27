const express = require('express')
const router = express.Router()
const adminController = require('../controllers/adminController')
const { authMiddleware, adminMiddleware } = require('../middleware/auth')

router.use(authMiddleware, adminMiddleware)

router.get('/dashboard', adminController.getDashboardStats)

router.get('/products', adminController.getAllProducts)
router.post('/products', adminController.createProduct)
router.put('/products/:id', adminController.updateProduct)
router.delete('/products/:id', adminController.deleteProduct)
router.put('/products/:id/status', adminController.updateProductStatus)

router.get('/orders', adminController.getAllOrders)
router.put('/orders/:id', adminController.updateOrder)

router.get('/users', adminController.getAllUsers)
router.put('/users/:id', adminController.updateUser)
router.delete('/users/:id', adminController.deleteUser)

module.exports = router
