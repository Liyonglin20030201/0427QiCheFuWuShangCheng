const express = require('express')
const router = express.Router()
const pointController = require('../controllers/pointController')
const { authMiddleware, adminMiddleware } = require('../middleware/auth')

router.use(authMiddleware)

router.get('/', pointController.getUserPoints)
router.get('/transactions', pointController.getPointTransactions)

router.use(adminMiddleware)

router.get('/admin/all', pointController.getAllPoints)

module.exports = router
