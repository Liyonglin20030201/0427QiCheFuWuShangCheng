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

router.get('/banners', adminController.getAllBanners)
router.post('/banners', adminController.createBanner)
router.put('/banners/:id', adminController.updateBanner)
router.delete('/banners/:id', adminController.deleteBanner)
router.put('/banners/:id/status', adminController.updateBannerStatus)

module.exports = router
