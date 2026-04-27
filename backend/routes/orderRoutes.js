const express = require('express')
const router = express.Router()
const orderController = require('../controllers/orderController')
const adminController = require('../controllers/adminController')
const { authMiddleware } = require('../middleware/auth')

router.use(authMiddleware)

router.get('/check-time-slot', adminController.checkTimeSlotAvailability)

router.post('/', orderController.createOrder)
router.get('/', orderController.getOrderList)
router.get('/:id', orderController.getOrderById)
router.get('/:id/photos', orderController.getOrderPhotos)
router.post('/:id/photos', orderController.uploadOrderPhoto)
router.put('/:id/status', orderController.updateOrderStatus)
router.post('/:id/cancel', orderController.cancelOrder)

module.exports = router
