const express = require('express')
const router = express.Router()
const couponController = require('../controllers/couponController')
const { authMiddleware, adminMiddleware } = require('../middleware/auth')

router.use(authMiddleware)

router.post('/claim', couponController.claimCoupon)
router.get('/my', couponController.getUserCoupons)
router.get('/available', couponController.getAvailableCoupons)

router.use(adminMiddleware)

router.get('/admin/all', couponController.getAllCoupons)
router.post('/admin', couponController.createCoupon)
router.put('/admin/:id', couponController.updateCoupon)
router.delete('/admin/:id', couponController.deleteCoupon)

module.exports = router
