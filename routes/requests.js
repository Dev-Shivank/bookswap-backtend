const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Request = require('../models/Request');
const Book = require('../models/Book');


// Create a request
router.post('/', auth, async (req, res) => {
const { bookId } = req.body;
try {
const book = await Book.findById(bookId);
if (!book) return res.status(404).json({ message: 'Book not found' });
if (book.owner.toString() === req.user.id) return res.status(400).json({ message: "You can't request your own book" });
const existing = await Request.findOne({ book: bookId, fromUser: req.user.id, status: 'pending' });
if (existing) return res.status(400).json({ message: 'You already have a pending request for this book' });
const request = new Request({ book: bookId, fromUser: req.user.id, toUser: book.owner });
await request.save();
res.json(request);
} catch (err) {
console.error(err.message);
res.status(500).send('Server error');
}
});


// Get requests for the logged-in user (incoming and outgoing)
router.get('/', auth, async (req, res) => {
try {
const incoming = await Request.find({ toUser: req.user.id }).populate('book fromUser toUser');
const outgoing = await Request.find({ fromUser: req.user.id }).populate('book fromUser toUser');
res.json({ incoming, outgoing });
} catch (err) {
console.error(err.message);
res.status(500).send('Server error');
}
});


// Update request status (only toUser can accept/decline)
router.put('/:id', auth, async (req, res) => {
const { status } = req.body; // 'accepted' or 'declined'
try {
const request = await Request.findById(req.params.id);
if (!request) return res.status(404).json({ message: 'Request not found' });
if (request.toUser.toString() !== req.user.id) return res.status(401).json({ message: 'Not authorized' });
request.status = status;
await request.save();
res.json(request);
} catch (err) {
console.error(err.message);
res.status(500).send('Server error');
}
});


module.exports = router;