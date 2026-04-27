const express = require('express')
const router = express.Router()
const appointmentController = require('../controllers/appointmentController')
const { authMiddleware, adminMiddleware } = require('../middleware/auth')

router.use(authMiddleware)

router.get('/technicians', appointmentController.getTechnicians)
router.get('/technicians/:id', appointmentController.getTechnicianById)

router.get('/items', appointmentController.getAppointmentItems)
router.get('/items/:id', appointmentController.getAppointmentItemById)

router.get('/time-slots', appointmentController.getAvailableTimeSlots)

router.post('/', appointmentController.createAppointment)
router.get('/', appointmentController.getAppointmentList)
router.get('/:id', appointmentController.getAppointmentById)
router.post('/:id/cancel', appointmentController.cancelAppointment)

router.use(adminMiddleware)

router.get('/admin/all', appointmentController.getAllAppointments)
router.put('/admin/:id/status', appointmentController.updateAppointmentStatus)

router.post('/admin/technicians', appointmentController.createTechnician)
router.put('/admin/technicians/:id', appointmentController.updateTechnician)
router.delete('/admin/technicians/:id', appointmentController.deleteTechnician)

router.post('/admin/items', appointmentController.createAppointmentItem)
router.put('/admin/items/:id', appointmentController.updateAppointmentItem)
router.delete('/admin/items/:id', appointmentController.deleteAppointmentItem)

module.exports = router
