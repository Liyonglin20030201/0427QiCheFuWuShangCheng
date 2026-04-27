const express = require('express')
const router = express.Router()
const userController = require('../controllers/userController')
const { authMiddleware } = require('../middleware/auth')

router.post('/register', userController.register)
router.post('/login', userController.login)
router.get('/info', authMiddleware, userController.getUserInfo)
router.put('/info', authMiddleware, userController.updateUserInfo)
router.put('/password', authMiddleware, userController.changePassword)

router.get('/addresses', authMiddleware, userController.getAddressList)
router.post('/addresses', authMiddleware, userController.addAddress)
router.put('/addresses/:id', authMiddleware, userController.updateAddress)
router.delete('/addresses/:id', authMiddleware, userController.deleteAddress)

module.exports = router
