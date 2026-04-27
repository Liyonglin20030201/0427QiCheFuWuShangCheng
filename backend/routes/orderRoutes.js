const express = require('express')
const router = express.Router()
const orderController = require('../controllers/orderController')
const { authMiddleware } = require('../middleware/auth')

router.use(authMiddleware)

router.post('/', orderController.createOrder)
router.get('/', orderController.getOrderList)
router.get('/:id', orderController.getOrderById)
router.put('/:id/status', orderController.updateOrderStatus)
router.post('/:id/cancel', orderController.cancelOrder)

module.exports = router
