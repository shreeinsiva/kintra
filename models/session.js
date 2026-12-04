
import mongoose from 'mongoose';

// Blueprint for storing login sessions
const sessionSchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    loginAt: {
        type: Date,
        default: Date.now
    },

    lastActiveAt: {
        type: Date,
        default: Date.now
    },

    endedAt: {
        type: Date,
        default: null
    }

});

// Create and export the Session model
export default mongoose.model('Session', sessionSchema);
