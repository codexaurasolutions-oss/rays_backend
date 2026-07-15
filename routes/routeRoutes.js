const express = require('express');
const router = express.Router();
const { getRoutes, createRoute, updateRoute, deleteRoute } = require('../controllers/routeController');
const auth = require('../middleware/auth');
const { authorize } = require('../middleware/roleMiddleware');

// Public or Agent accessible (to get routes)
router.get('/', getRoutes);

// Admin only routes
router.use(auth);
router.use(authorize('admin', 'operations'));

router.post('/', createRoute);
router.put('/:id', updateRoute);
router.delete('/:id', deleteRoute);

module.exports = router;
