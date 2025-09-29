import express from 'express';
import { cacheMiddleware } from '../middleware/cache.js';
import * as examController from '../controllers/examController.js';

const router = express.Router();

// Get all exams with caching (30 minutes)
router.get('/', cacheMiddleware(1800), examController.getAllExams);

// Get exam by ID with caching (30 minutes)
router.get('/:id', cacheMiddleware(1800), examController.getExamById);

// Get exams with open applications with caching (15 minutes)
router.get('/status/open', cacheMiddleware(900), examController.getOpenExams);

// Get exam results with caching (1 hour)
router.get('/:id/results', cacheMiddleware(3600), examController.getExamResults);

// Submit exam application (no caching for POST requests)
router.post('/:id/apply', examController.submitApplication);

// Admin routes (no caching for write operations)
router.post('/', examController.createExam);
router.put('/:id', examController.updateExam);
router.delete('/:id', examController.deleteExam);

export default router;